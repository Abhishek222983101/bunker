// Phone-side signing, shared by the /key worker and the Node test phone (the laptop never sees the seed).
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { slh_dsa_sha2_128s } from "@noble/post-quantum/slh-dsa.js";
import { sha384 } from "@noble/hashes/sha2.js";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { derivePqKeys, deriveSecp256k1, signHederaEcdsa, sha384Bytes, signingMessage, toHex, fromHex } from "@bunker/core";
import { describeSchedule } from "./decode";
import { encodeResponse, type CeremonyAttestation, type CeremonyRequest, type Decision } from "./payload";

export type Stage = "ecdsa" | "mldsa" | "slh" | "done";

/** Signs the exact body bytes it decodes. ML-DSA then SLH-DSA (the slow one, ~4-6 s on a phone), reporting each stage. */
export function signHederaRequest(seed: Uint8Array, req: CeremonyRequest, decision: Decision, onStage: (s: Stage) => void = () => {}, now = Date.now()): Uint8Array {
  return signBody(seed, req, describeSchedule(fromHex(req.body_hex)).bodyBytes, decision, onStage, now);
}

/** Same, with the body bytes already decoded (the phone worker uses this so it does not bundle the Hedera SDK). */
export function signBody(seed: Uint8Array, req: Pick<CeremonyRequest, "request_hash">, bodyBytes: Uint8Array, decision: Decision, onStage: (s: Stage) => void = () => {}, now = Date.now()): Uint8Array {
  const approver = deriveSecp256k1(seed, "approver");
  onStage("ecdsa");
  const secpSig = signHederaEcdsa(bodyBytes, approver.privateKey);
  const pq = derivePqKeys(seed, 0);
  const att: CeremonyAttestation = { request_hash: req.request_hash, decision, body_sha384: bodySha384(bodyBytes) };
  const msg = signingMessage("ceremony", sha384Bytes(att));
  onStage("mldsa");
  const mldsaSig = ml_dsa65.sign(msg, pq.mldsa.secretKey);
  onStage("slh");
  const slhSig = slh_dsa_sha2_128s.sign(msg, pq.slh.secretKey);
  onStage("done");
  return encodeResponse({ decision, createdAt: now, requestHash: req.request_hash, secpSig, mldsaSig, slhSig });
}

export const bodySha384 = (bodyBytes: Uint8Array): string => toHex(sha384(bodyBytes));

/** EVM review: 65-byte r||s||v over the RAW 32-byte digest (what Bloxchain's vault ecrecovers), low-S, v = 27 or 28. */
export function signDigestEvm(privateKey: Uint8Array, digest: Uint8Array): Uint8Array {
  if (digest.length !== 32) throw new Error("digest must be 32 bytes");
  const rec = secp256k1.sign(digest, privateKey, { prehash: false, lowS: true, format: "recovered" });
  if (!(rec instanceof Uint8Array) || rec.length !== 65) throw new Error("expected a 65-byte recovered signature");
  const out = new Uint8Array(65); // noble returns recovery || r || s
  out.set(rec.subarray(1), 0);
  out[64] = 27 + rec[0]!;
  return out;
}

/** Same attestation flow as signBody, but the secp256k1 part signs the EVM digest. */
export function signReview(seed: Uint8Array, req: Pick<CeremonyRequest, "request_hash" | "body_hex">, decision: Decision, onStage: (s: Stage) => void = () => {}, now = Date.now()): Uint8Array {
  const digest = fromHex(req.body_hex);
  const approver = deriveSecp256k1(seed, "approver");
  onStage("ecdsa");
  const secpSig = signDigestEvm(approver.privateKey, digest);
  const pq = derivePqKeys(seed, 0);
  const att: CeremonyAttestation = { request_hash: req.request_hash, decision, body_sha384: bodySha384(digest) };
  const msg = signingMessage("ceremony", sha384Bytes(att));
  onStage("mldsa");
  const mldsaSig = ml_dsa65.sign(msg, pq.mldsa.secretKey);
  onStage("slh");
  const slhSig = slh_dsa_sha2_128s.sign(msg, pq.slh.secretKey);
  onStage("done");
  return encodeResponse({ decision, createdAt: now, requestHash: req.request_hash, secpSig, mldsaSig, slhSig });
}
