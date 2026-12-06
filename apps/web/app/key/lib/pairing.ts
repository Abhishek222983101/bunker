// Pure derivations, shared by the Web Worker and the main-thread fallback.
import { derivePqKeys, deriveSecp256k1, pqCommitment, toB64, toHex } from "@bunker/core";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { slh_dsa_sha2_128s } from "@noble/post-quantum/slh-dsa.js";
import type { Pairing } from "@/lib/ur/pairing";

export function buildPairing(seed: Uint8Array): Pairing {
  const approver = deriveSecp256k1(seed, "approver");
  const s1 = deriveSecp256k1(seed, "sealed-1");
  const s2 = deriveSecp256k1(seed, "sealed-2");
  const recovery = deriveSecp256k1(seed, "recovery");
  const g0 = derivePqKeys(seed, 0);
  const g1 = derivePqKeys(seed, 1);
  return {
    v: 1,
    secp256k1_pub: toHex(approver.publicKey),
    evm_reviewer: approver.evmAddress,
    recovery_addr: recovery.evmAddress,
    sealed: [s1.evmAddress, s2.evmAddress],
    sealed_pubs: [toHex(s1.publicKey), toHex(s2.publicKey)],
    mldsa_pk: toB64(g0.mldsa.publicKey),
    slh_pk: toB64(g0.slh.publicKey),
    key_id: g0.keyId,
    pq_next: pqCommitment(g1.mldsa.publicKey, g1.slh.publicKey),
  };
}

export type BenchResult = { mldsa_sign_ms: number; slh_sign_ms: number; mldsa_keygen_ms: number; slh_keygen_ms: number };

const t = () => performance.now();

/** One sign of each PQ algorithm on this device (the phone must be measured: laptop SLH sign is ~1.3 s). */
export function benchSigning(seed: Uint8Array): BenchResult {
  const msg = new TextEncoder().encode("bunker-key benchmark: not a real request");
  const m0 = t();
  const ml = ml_dsa65.keygen(seed);
  const m1 = t();
  const s0 = t();
  const slh = slh_dsa_sha2_128s.keygen(new Uint8Array(48).fill(seed[0]));
  const s1 = t();
  const a0 = t();
  ml_dsa65.sign(msg, ml.secretKey);
  const a1 = t();
  const b0 = t();
  slh_dsa_sha2_128s.sign(msg, slh.secretKey);
  const b1 = t();
  return {
    mldsa_keygen_ms: Math.round(m1 - m0),
    slh_keygen_ms: Math.round(s1 - s0),
    mldsa_sign_ms: Math.round(a1 - a0),
    slh_sign_ms: Math.round(b1 - b0),
  };
}
