import { describe, expect, it } from "vitest";
import { deriveSecp256k1, derivePqKeys, pqCommitment, toB64, toHex } from "@bunker/core";
import { bytesToJson, jsonToBytes, makePartSource, makeScanDecoder } from "./index";
import { pairingSchema } from "./pairing-schema";
import type { Pairing } from "./pairing";

function realisticPairing(): Pairing {
  const seed = new Uint8Array(32).map((_, i) => i * 7 + 1);
  const a = deriveSecp256k1(seed, "approver");
  const s1 = deriveSecp256k1(seed, "sealed-1");
  const s2 = deriveSecp256k1(seed, "sealed-2");
  const r = deriveSecp256k1(seed, "recovery");
  const g0 = derivePqKeys(seed, 0);
  const g1 = derivePqKeys(seed, 1);
  return {
    v: 1,
    secp256k1_pub: toHex(a.publicKey),
    evm_reviewer: a.evmAddress,
    recovery_addr: r.evmAddress,
    sealed: [s1.evmAddress, s2.evmAddress],
    sealed_pubs: [toHex(s1.publicKey), toHex(s2.publicKey)],
    mldsa_pk: toB64(g0.mldsa.publicKey),
    slh_pk: toB64(g0.slh.publicKey),
    key_id: g0.keyId,
    pq_next: pqCommitment(g1.mldsa.publicKey, g1.slh.publicKey),
  };
}

function roundTrip(payload: Uint8Array, frag: number, dropEvery: number) {
  const src = makePartSource(payload, frag);
  const dec = makeScanDecoder();
  let n = 0;
  while (n < 400) {
    const part = src.next();
    n++;
    if (dropEvery && n % dropEvery === 0) continue; // simulate missed frames
    const st = dec.receive(part.toUpperCase()); // QR carries uppercase
    if (st.complete) return { parts: n, fragments: src.fragments, out: dec.result()! };
  }
  throw new Error("did not complete");
}

describe("bc-ur pairing loop", () => {
  const pairing = realisticPairing();
  const bytes = jsonToBytes(pairing);

  it("real pairing validates", () => {
    expect(pairingSchema.safeParse(pairing).success).toBe(true);
    console.log("real pairing payload bytes:", bytes.length);
  });

  for (const frag of [400, 250]) {
    it(`real pairing round-trips byte-identically at ${frag} B fragments (with drops)`, () => {
      const r = roundTrip(bytes, frag, 3);
      expect(Buffer.from(r.out).equals(Buffer.from(bytes))).toBe(true);
      expect(bytesToJson(r.out)).toEqual(pairing);
      console.log(`${frag} B: ${r.fragments} fragments, completed after ${r.parts} parts (~${(r.parts / 8).toFixed(1)} s at 8 fps)`);
    });

    it(`2.1 KB random payload round-trips at ${frag} B`, () => {
      const p = new Uint8Array(2150).map((_, i) => (i * 131 + 17) & 255);
      const r = roundTrip(p, frag, 0);
      expect(Buffer.from(r.out).equals(Buffer.from(p))).toBe(true);
    });
  }
});
