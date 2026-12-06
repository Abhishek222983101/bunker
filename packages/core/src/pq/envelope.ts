// The one signed format (ARCH §9.1). Message = utf8("bunker/v1/"+kind) ‖ 0x00 ‖ sha384(canonical(payload)).
// Domain separation: a report signature can never verify as a ceremony approval.
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { slh_dsa_sha2_128s } from "@noble/post-quantum/slh-dsa.js";
import { utf8, toB64, fromB64, fromHex, toHex, concat } from "../bytes.ts";
import { sha384Bytes } from "./canonical.ts";
import { keyIdOf, type PqKeySet } from "./derive.ts";

export const ENVELOPE_KINDS = ["threat", "report", "notary", "decision", "ceremony", "commit", "ledger"] as const;
export type EnvelopeKind = (typeof ENVELOPE_KINDS)[number];

export type Envelope = {
  v: 1;
  kind: EnvelopeKind;
  signer: string;
  key_id: string;
  created_at: string;
  payload_sha384: string;
  sigs: {
    ml_dsa_65: string;
    slh_dsa_sha2_128s: string | { pending: true };
    secp256k1?: string;
  };
  anchors?: { hcs?: { topic: string; seq: number; ts: string }; ens?: { name: string; tx: string } };
  drill?: true;
};

export type PublicKeys = { mldsa: Uint8Array; slh: Uint8Array };

export function signingMessage(kind: EnvelopeKind, payloadSha384: Uint8Array): Uint8Array {
  return concat(utf8(`bunker/v1/${kind}`), new Uint8Array([0]), payloadSha384);
}

export type BuildOpts = { signer: string; now?: Date; drill?: boolean; slh?: "sync" | "defer" };

/** ML-DSA-65 always signs now (~6 ms). SLH-DSA-128s (~1.3 s) can be deferred and added by countersignSlh. */
export function buildEnvelope(kind: EnvelopeKind, payload: unknown, keys: PqKeySet, opts: BuildOpts): Envelope {
  const digest = sha384Bytes(payload);
  const msg = signingMessage(kind, digest);
  const env: Envelope = {
    v: 1,
    kind,
    signer: opts.signer,
    key_id: keys.keyId,
    created_at: (opts.now ?? new Date()).toISOString(),
    payload_sha384: toHex(digest),
    sigs: {
      ml_dsa_65: toB64(ml_dsa65.sign(msg, keys.mldsa.secretKey)),
      slh_dsa_sha2_128s: opts.slh === "defer" ? { pending: true } : toB64(slh_dsa_sha2_128s.sign(msg, keys.slh.secretKey)),
    },
  };
  if (opts.drill) env.drill = true;
  return env;
}

export function countersignSlh(env: Envelope, keys: PqKeySet): Envelope {
  const msg = signingMessage(env.kind, fromHex(env.payload_sha384));
  return { ...env, sigs: { ...env.sigs, slh_dsa_sha2_128s: toB64(slh_dsa_sha2_128s.sign(msg, keys.slh.secretKey)) } };
}

export type VerifyResult = {
  ok: boolean;
  payloadMatches: boolean;
  keyIdMatches: boolean;
  mldsa: boolean;
  slh: boolean | "pending";
  reasons: string[];
};

/** Verifies the payload hash, key id, and both PQ signatures. `ok` requires ML-DSA; SLH may be pending. */
export function verifyEnvelope(env: Envelope, payload: unknown, pub: PublicKeys, opts: { requireSlh?: boolean } = {}): VerifyResult {
  const reasons: string[] = [];
  const digest = sha384Bytes(payload);
  const payloadMatches = toHex(digest) === env.payload_sha384;
  if (!payloadMatches) reasons.push("payload hash mismatch");
  const keyIdMatches = keyIdOf(pub.mldsa, pub.slh) === env.key_id;
  if (!keyIdMatches) reasons.push("key_id does not match the public keys");
  const msg = signingMessage(env.kind, digest);
  let mldsa = false;
  try { mldsa = ml_dsa65.verify(fromB64(env.sigs.ml_dsa_65), msg, pub.mldsa); } catch { mldsa = false; }
  if (!mldsa) reasons.push("ML-DSA-65 signature invalid");
  let slh: boolean | "pending" = "pending";
  if (typeof env.sigs.slh_dsa_sha2_128s === "string") {
    try { slh = slh_dsa_sha2_128s.verify(fromB64(env.sigs.slh_dsa_sha2_128s), msg, pub.slh); } catch { slh = false; }
    if (!slh) reasons.push("SLH-DSA-128s signature invalid");
  } else if (opts.requireSlh) reasons.push("SLH-DSA-128s signature pending");
  const ok = payloadMatches && keyIdMatches && mldsa && slh !== false && !(opts.requireSlh && slh === "pending");
  return { ok, payloadMatches, keyIdMatches, mldsa, slh, reasons };
}
