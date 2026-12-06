// Deterministic key derivation (ARCH §9.1). Shared by agents (server) and the Bunker Key (phone).
// seed (32 B) → HKDF-SHA256(seed, info) → per-algorithm seeds.
import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { slh_dsa_sha2_128s } from "@noble/post-quantum/slh-dsa.js";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { keccak_256 } from "@noble/hashes/sha3.js";
import { utf8, toHex, concat } from "../bytes.ts";

export const LABELS = {
  mldsa65: (gen: number) => `bunker/mldsa65/${gen}`,
  slh128s: (gen: number) => `bunker/slh128s/${gen}`,
  secp256k1: (label: string) => `bunker/secp256k1/${label}`,
} as const;

const expand = (seed: Uint8Array, info: string, len: number) => hkdf(sha256, seed, undefined, utf8(info), len);

export type PqKeyPair = { publicKey: Uint8Array; secretKey: Uint8Array };
export type PqKeySet = { generation: number; mldsa: PqKeyPair; slh: PqKeyPair; keyId: string };

export function assertSeed(seed: Uint8Array) {
  if (seed.length !== 32) throw new Error("seed must be 32 bytes");
}

/** ML-DSA-65 (32-byte seed) + SLH-DSA-SHA2-128s (48-byte seed) for generation n. SLH keygen ~170 ms. */
export function derivePqKeys(seed: Uint8Array, generation: number): PqKeySet {
  assertSeed(seed);
  const mldsa = ml_dsa65.keygen(expand(seed, LABELS.mldsa65(generation), 32));
  const slh = slh_dsa_sha2_128s.keygen(expand(seed, LABELS.slh128s(generation), 48));
  return { generation, mldsa, slh, keyId: keyIdOf(mldsa.publicKey, slh.publicKey) };
}

/** key_id = hex(sha256(pk_mldsa65 || pk_slh128s))[0:32] */
export const keyIdOf = (pkMldsa: Uint8Array, pkSlh: Uint8Array): string =>
  toHex(sha256(concat(pkMldsa, pkSlh))).slice(0, 32);

/** Commitment published as ENS pq.next / pq.key: sha256 over both public keys (full hex). */
export const pqCommitment = (pkMldsa: Uint8Array, pkSlh: Uint8Array): string => toHex(sha256(concat(pkMldsa, pkSlh)));

export type Secp256k1Key = { privateKey: Uint8Array; publicKey: Uint8Array; evmAddress: `0x${string}` };

/** secp256k1 key for a label (e.g. "approver", "sealed-1", "recovery"); retries if the scalar is invalid. */
export function deriveSecp256k1(seed: Uint8Array, label: string): Secp256k1Key {
  assertSeed(seed);
  for (let i = 0; i < 16; i++) {
    const sk = expand(seed, i === 0 ? LABELS.secp256k1(label) : `${LABELS.secp256k1(label)}/${i}`, 32);
    if (secp256k1.utils.isValidSecretKey(sk)) {
      const publicKey = secp256k1.getPublicKey(sk, true);
      return { privateKey: sk, publicKey, evmAddress: evmAddressOf(publicKey) };
    }
  }
  throw new Error("could not derive a valid secp256k1 key");
}

export function evmAddressOf(publicKey: Uint8Array): `0x${string}` {
  const uncompressed = publicKey.length === 65 ? publicKey : secp256k1.Point.fromBytes(publicKey).toBytes(false);
  return `0x${toHex(keccak_256(uncompressed.subarray(1)).subarray(12))}`;
}
