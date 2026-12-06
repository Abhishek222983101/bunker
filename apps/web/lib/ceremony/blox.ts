// P6.7: the phone as the Bloxchain REVIEWER. The laptop builds the EIP-712 meta-approve/cancel digest for a PENDING withdrawal,
// the phone signs the raw digest, the server checks the recovered address, then broadcasts. [V10] The phone cannot verify that the
// digest binds the displayed request (it only receives the digest), so the phone says so and approving needs typed confirmation.
import { ulid } from "ulid";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { keccak_256 } from "@noble/hashes/sha3.js";
import { ceremonies, db as makeDb, type Db } from "@bunker/db";
import { toHex } from "@bunker/core";
import {
  decodeMeta, digestMatchesTypedData, encodeMeta, phoneRequest, requestWithdrawal, reviewMeta, submitPhoneSignature, tx as baseTx, usdc, USDC, type FleetKey,
} from "../../../../packages/bloxchain/src/index.ts";
import { actorWallet, vaultCtx as bloxCtx } from "./blox-env";
import { encodeRequest, requestHashOf, type CeremonyRequest } from "./payload";
import { loadCtx, type Profile } from "./profile";

const TTL_MS = 5 * 60_000;

/** Address that signed `digest` (65-byte r||s||v), or null. */
export function recoverEvm(digest: Uint8Array, sig: Uint8Array): string | null {
  try {
    if (sig.length !== 65) return null;
    const s = secp256k1.Signature.fromBytes(sig.subarray(0, 64), "compact").addRecoveryBit(sig[64]! - 27);
    return `0x${toHex(keccak_256(s.recoverPublicKey(digest).toBytes(false).subarray(1)).subarray(12))}`;
  } catch { return null; }
}

export async function createBloxRequest(spec: { op: "approve" | "cancel"; vault?: FleetKey; amountUsdc?: string; profile?: Profile }, database: Db = makeDb()) {
  const profile = spec.profile ?? "real";
  const reviewer = (await loadCtx(database, profile).catch(async () => null))?.pairing.evm_reviewer;
  if (!reviewer) throw new Error("no phone evm_reviewer in the pairing");
  const { c } = await bloxCtx(spec.vault ?? "client");
  const requester = await actorWallet("requester");
  const w = await requestWithdrawal(c, { requester, usdc: USDC, to: requester.address, amount: usdc(spec.amountUsdc ?? "0.1") });
  const unsigned = await reviewMeta(c, w.txId!, reviewer as `0x${string}`, spec.op);
  const pr = phoneRequest(c, unsigned);
  const bound = digestMatchesTypedData(c, unsigned);
  const id = ulid();
  const base = { v: 1 as const, id, kind: "blox.review" as const, chain: "base-sepolia" as const, body_hex: pr.digest.slice(2), exp: Date.now() + TTL_MS };
  const request: CeremonyRequest = {
    ...base,
    summary: `${spec.op === "cancel" ? "Cancel" : "Approve"} pending withdrawal #${pr.txId} of ${spec.amountUsdc ?? "0.1"} USDC from ${c.vault.slice(0, 8)}`,
    request_hash: requestHashOf(base),
    review: { op: spec.op, vault: c.vault, tx_id: pr.txId, to: pr.recipient, amount: pr.amountMicro ? `${Number(pr.amountMicro) / 1e6} USDC` : undefined, bound },
  };
  const qr = encodeRequest(request);
  await database.insert(ceremonies).values({
    id, kind: "blox.review", request: { ...request, meta: encodeMeta(unsigned), vaultKey: spec.vault ?? "client", op: spec.op, reviewer, profile, pendingTx: w.hash },
    requestHash: request.request_hash, status: "shown", expiresAt: new Date(base.exp),
  });
  return { id, qr, request, bytes: qr.length, pendingTx: baseTx(w.hash) };
}

export async function broadcastReview(row: { id: string; request: unknown }, signature: Uint8Array, database: Db = makeDb()) {
  const req = row.request as { meta: string; vaultKey: FleetKey; op: "approve" | "cancel" };
  const { c } = await bloxCtx(req.vaultKey);
  const broadcaster = await actorWallet("broadcaster");
  const out = await submitPhoneSignature(c, { kind: req.op, unsigned: decodeMeta(req.meta), signature: `0x${toHex(signature)}`, broadcaster });
  return { hash: out.hash as string, status: out.status as string, link: baseTx(out.hash) };
}
