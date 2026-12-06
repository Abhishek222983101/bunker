// Hedera/EVM-style secp256k1 signing shared by the phone (/key) and the server: keccak256(body) → 64-byte r‖s (low-S).
// Always import from here: other @noble/curves copies in the tree (v1) return a Signature object, not bytes.
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { keccak_256 } from "@noble/hashes/sha3.js";

export function signHederaEcdsa(bodyBytes: Uint8Array, privateKey: Uint8Array): Uint8Array {
  const sig = secp256k1.sign(keccak_256(bodyBytes), privateKey, { prehash: false, lowS: true });
  if (!(sig instanceof Uint8Array) || sig.length !== 64) throw new Error("expected a 64-byte compact signature");
  return sig;
}

export function verifyHederaEcdsa(sig: Uint8Array, bodyBytes: Uint8Array, publicKey: Uint8Array): boolean {
  return secp256k1.verify(sig, keccak_256(bodyBytes), publicKey, { prehash: false, lowS: true });
}
