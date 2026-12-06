import { describe, it, expect, beforeAll } from "vitest";
import { canonical, sha384Hex } from "../src/pq/canonical.ts";
import { derivePqKeys, deriveSecp256k1, keyIdOf, type PqKeySet } from "../src/pq/derive.ts";
import { buildEnvelope, verifyEnvelope, countersignSlh } from "../src/pq/envelope.ts";

const seed = new Uint8Array(32).map((_, i) => i + 1);
let keys: PqKeySet;
beforeAll(() => { keys = derivePqKeys(seed, 0); });
const pub = () => ({ mldsa: keys.mldsa.publicKey, slh: keys.slh.publicKey });

describe("canonical JSON (RFC 8785)", () => {
  it("sorts keys and is stable", () => {
    expect(canonical({ b: 1, a: [true, null, "x"] })).toBe('{"a":[true,null,"x"],"b":1}');
    expect(sha384Hex({ a: 1, b: 2 })).toBe(sha384Hex({ b: 2, a: 1 }));
  });
  it("serialises bigint as string", () => expect(canonical({ n: 10n })).toBe('{"n":"10"}'));
});

describe("derivation", () => {
  it("is deterministic and generation-separated", () => {
    const again = derivePqKeys(seed, 0);
    expect(again.keyId).toBe(keys.keyId);
    expect(derivePqKeys(seed, 1).keyId).not.toBe(keys.keyId);
    expect(keys.keyId).toBe(keyIdOf(keys.mldsa.publicKey, keys.slh.publicKey));
    expect(keys.keyId).toHaveLength(32);
  });
  it("derives distinct secp256k1 keys per label with EVM addresses", () => {
    const a = deriveSecp256k1(seed, "approver"), b = deriveSecp256k1(seed, "sealed-1");
    expect(a.evmAddress).toMatch(/^0x[0-9a-f]{40}$/);
    expect(a.evmAddress).not.toBe(b.evmAddress);
    expect(deriveSecp256k1(seed, "approver").evmAddress).toBe(a.evmAddress);
  });
});

describe("envelope", () => {
  const payload = { target: "0.0.429274", grade: "F" };
  it("signs and verifies with both families", () => {
    const env = buildEnvelope("report", payload, keys, { signer: "check.bunkerdesk.eth" });
    const r = verifyEnvelope(env, payload, pub(), { requireSlh: true });
    expect(r).toMatchObject({ ok: true, mldsa: true, slh: true });
  });
  it("rejects a tampered payload", () => {
    const env = buildEnvelope("report", payload, keys, { signer: "x", slh: "defer" });
    const r = verifyEnvelope(env, { ...payload, grade: "A" }, pub());
    expect(r.ok).toBe(false);
    expect(r.payloadMatches).toBe(false);
  });
  it("domain-separates kinds: a report signature does not pass as a ceremony", () => {
    const env = buildEnvelope("report", payload, keys, { signer: "x", slh: "defer" });
    expect(verifyEnvelope({ ...env, kind: "ceremony" }, payload, pub()).mldsa).toBe(false);
  });
  it("defers SLH-DSA and countersigns later", () => {
    const env = buildEnvelope("threat", payload, keys, { signer: "x", slh: "defer", drill: true });
    expect(verifyEnvelope(env, payload, pub())).toMatchObject({ ok: true, slh: "pending" });
    expect(verifyEnvelope(env, payload, pub(), { requireSlh: true }).ok).toBe(false);
    const full = countersignSlh(env, keys);
    expect(verifyEnvelope(full, payload, pub(), { requireSlh: true }).ok).toBe(true);
    expect(full.drill).toBe(true);
  });
});

import { signHederaEcdsa, verifyHederaEcdsa } from "../src/pq/ecdsa.ts";
describe("hedera ecdsa", () => {
  it("signs keccak256(body) as 64-byte r||s and verifies", () => {
    const k = deriveSecp256k1(seed, "approver");
    const body = new Uint8Array([1, 2, 3, 4]);
    const sig = signHederaEcdsa(body, k.privateKey);
    expect(sig).toHaveLength(64);
    expect(verifyHederaEcdsa(sig, body, k.publicKey)).toBe(true);
    expect(verifyHederaEcdsa(sig, new Uint8Array([9]), k.publicKey)).toBe(false);
  });
});
