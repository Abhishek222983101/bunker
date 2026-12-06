// Server-side verification of the phone's response: secp256k1 over the body, then both PQ signatures via the shared envelope verifier.
import { verifyHederaEcdsa, verifyEnvelope, fromB64, fromHex, toHex, toB64, keyIdOf, sha384Bytes, type Envelope } from "@bunker/core";
import { sha384 } from "@noble/hashes/sha2.js";
import type { CeremonyAttestation, CeremonyResponse } from "./payload";

export type Pairing = { evm_reviewer?: string; secp256k1_pub: string; mldsa_pk: string; slh_pk: string; key_id: string };

export type Verified = {
  ok: boolean;
  ecdsa: boolean;
  mldsa: boolean;
  slh: boolean;
  keyId: boolean;
  sizes: { ecdsa: number; mldsa: number; slh: number };
  reasons: string[];
  envelope?: Envelope;
};

export function verifyResponse(
  r: CeremonyResponse,
  ctx: { requestHash: string; bodyBytes: Uint8Array; pairing: Pairing; /** replaces the Hedera ECDSA check (EVM reviews recover an address instead) */ ecdsa?: (sig: Uint8Array) => boolean },
): Verified {
  const reasons: string[] = [];
  const sizes = { ecdsa: r.secpSig.length, mldsa: r.mldsaSig.length, slh: r.slhSig.length };
  if (r.requestHash !== ctx.requestHash) reasons.push("response is for a different request");
  if (r.decision !== "approve") reasons.push("the phone denied the request");
  let ecdsa = false;
  try { ecdsa = ctx.ecdsa ? ctx.ecdsa(r.secpSig) : r.secpSig.length === 64 && verifyHederaEcdsa(r.secpSig, ctx.bodyBytes, fromHex(ctx.pairing.secp256k1_pub)); } catch { ecdsa = false; }
  if (!ecdsa) reasons.push("secp256k1 signature does not verify against the paired phone key");

  const mldsaPk = fromB64(ctx.pairing.mldsa_pk);
  const slhPk = fromB64(ctx.pairing.slh_pk);
  const keyId = keyIdOf(mldsaPk, slhPk) === ctx.pairing.key_id;
  const att: CeremonyAttestation = { request_hash: r.requestHash, decision: r.decision, body_sha384: toHex(sha384(ctx.bodyBytes)) };
  const envelope: Envelope = {
    v: 1, kind: "ceremony", signer: "bunker-key", key_id: ctx.pairing.key_id, created_at: new Date(r.createdAt).toISOString(),
    payload_sha384: toHex(sha384Bytes(att)),
    sigs: { ml_dsa_65: toB64(r.mldsaSig), slh_dsa_sha2_128s: toB64(r.slhSig), secp256k1: toB64(r.secpSig) },
  };
  const v = verifyEnvelope(envelope, att, { mldsa: mldsaPk, slh: slhPk }, { requireSlh: true });
  reasons.push(...v.reasons);
  const slh = v.slh === true;
  const ok = ecdsa && v.ok && slh && keyId && r.decision === "approve" && r.requestHash === ctx.requestHash;
  return { ok, ecdsa, mldsa: v.mldsa, slh, keyId, sizes, reasons: [...new Set(reasons)], envelope };
}
