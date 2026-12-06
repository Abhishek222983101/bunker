import { describe, expect, it } from "vitest";
import { Client } from "@hiero-ledger/sdk";
import { buildTransferSchedule } from "../../../../packages/hedera/src/schedule/build.ts";
import { derivePqKeys, deriveSecp256k1, toB64, toHex, fromHex } from "@bunker/core";
import { decodeRequest, decodeResponse, encodeRequest, encodeResponse, requestHashOf, type CeremonyRequest } from "./payload";
import { describeSchedule } from "./decode";
import { judge } from "./policy";
import { signDigestEvm, signHederaRequest } from "./sign";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { keccak_256 } from "@noble/hashes/sha3.js";
import { verifyResponse } from "./verify";

const seed = new Uint8Array(32).fill(7); // a test seed, never the owner's
const approver = deriveSecp256k1(seed, "approver");
const sealed1 = deriveSecp256k1(seed, "sealed-1");
const pq = derivePqKeys(seed, 0);
const pairing = { secp256k1_pub: toHex(approver.publicKey), mldsa_pk: toB64(pq.mldsa.publicKey), slh_pk: toB64(pq.slh.publicKey), key_id: pq.keyId };

function makeReq(to: { evm: string } | { id: string }, kind: CeremonyRequest["kind"] = "exit.commit"): { req: CeremonyRequest; bodyBytes: Uint8Array } {
  const f = buildTransferSchedule({ payer: "0.0.11757048", from: "0.0.11758134", to, hbarTinybar: 100_000_000n, memo: "EXIT-1" }, Client.forTestnet());
  const base = { v: 1 as const, id: "01TEST", kind, chain: "hedera-testnet" as const, body_hex: toHex(f.bytes), exp: f.validUntil.getTime() };
  return { req: { ...base, summary: "Move 1 HBAR to sealed-1", request_hash: requestHashOf(base) }, bodyBytes: f.bodyBytes };
}

describe("ceremony payloads", () => {
  it("request fits one QR and round-trips; tampering is refused", () => {
    const { req } = makeReq({ evm: sealed1.evmAddress });
    const s = encodeRequest(req);
    expect(s.length).toBeLessThanOrEqual(1024);
    expect(decodeRequest(s)).toEqual(req);
    expect(() => decodeRequest(s.replace("EXIT", "EXIT").replace(req.body_hex.slice(0, 4), "ffff"))).toThrow();
  });
  it("response frame round-trips", () => {
    const r = { decision: "approve" as const, createdAt: 1_700_000_000_000, requestHash: "ab".repeat(32), secpSig: new Uint8Array(64).fill(1), mldsaSig: new Uint8Array(3309).fill(2), slhSig: new Uint8Array(7856).fill(3) };
    const b = encodeResponse(r);
    expect(b.length).toBeLessThan(11_400);
    expect(decodeResponse(b)).toEqual(r);
  });
});

describe("policy", () => {
  it("exit to own sealed account is ok; elsewhere refused; proposals need typing", () => {
    const own = makeReq({ evm: sealed1.evmAddress });
    expect(judge(own.req, describeSchedule(fromHex(own.req.body_hex)), [sealed1.evmAddress]).t).toBe("ok");
    const other = makeReq({ id: "0.0.11757051" });
    expect(judge(other.req, describeSchedule(fromHex(other.req.body_hex)), [sealed1.evmAddress]).t).toBe("refuse");
    const prop = makeReq({ id: "0.0.11757051" }, "proposal");
    const v = judge(prop.req, describeSchedule(fromHex(prop.req.body_hex)), [sealed1.evmAddress]);
    expect(v).toMatchObject({ t: "confirm", expect: "7051" });
    expect(judge(own.req, describeSchedule(fromHex(own.req.body_hex)), [sealed1.evmAddress], own.req.exp + 1000).t).toBe("refuse");
  });
});

describe("sign + verify", () => {
  it("verifies all three signature families; a wrong body or wrong pairing fails", () => {
    const { req, bodyBytes } = makeReq({ evm: sealed1.evmAddress });
    const resp = decodeResponse(signHederaRequest(seed, req, "approve"));
    const ok = verifyResponse(resp, { requestHash: req.request_hash, bodyBytes, pairing });
    expect(ok).toMatchObject({ ok: true, ecdsa: true, mldsa: true, slh: true, keyId: true });
    expect(ok.sizes).toEqual({ ecdsa: 64, mldsa: 3309, slh: 7856 });
    const other = makeReq({ id: "0.0.11757051" });
    expect(verifyResponse(resp, { requestHash: req.request_hash, bodyBytes: other.bodyBytes, pairing }).ok).toBe(false);
    const stranger = deriveSecp256k1(new Uint8Array(32).fill(9), "approver");
    expect(verifyResponse(resp, { requestHash: req.request_hash, bodyBytes, pairing: { ...pairing, secp256k1_pub: toHex(stranger.publicKey) } }).ecdsa).toBe(false);
  }, 30_000);
});

describe("evm review signature", () => {
  it("is 65 bytes r||s||v and recovers to the phone's reviewer address", () => {
    const digest = new Uint8Array(32).fill(5);
    const sig = signDigestEvm(approver.privateKey, digest);
    expect(sig.length).toBe(65);
    expect([27, 28]).toContain(sig[64]);
    const s = secp256k1.Signature.fromBytes(sig.subarray(0, 64), "compact").addRecoveryBit(sig[64]! - 27);
    const pub = s.recoverPublicKey(digest).toBytes(false);
    expect("0x" + toHex(keccak_256(pub.subarray(1)).subarray(12))).toBe(approver.evmAddress);
  });
});
