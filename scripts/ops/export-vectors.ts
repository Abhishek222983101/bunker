// Writes fixtures/vectors/*.json: real Bunker envelopes (built by packages/core, the production code path) that
// the Rust verifier (crates/pqverify) must accept or reject. Keys come from a fixed PUBLIC test seed, never an agent seed.
// Run: pnpm tsx scripts/ops/export-vectors.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { derivePqKeys, buildEnvelope, countersignSlh, toB64, canonical, type Envelope } from "@bunker/core";

const out = resolve(import.meta.dirname, "../../fixtures/vectors");
mkdirSync(out, { recursive: true });
const seed = new Uint8Array(32).map((_, i) => i + 1); // public test seed
const keys = derivePqKeys(seed, 0);
const key = {
  agent: "test", generation: 0, key_id: keys.keyId,
  ml_dsa_65: toB64(keys.mldsa.publicKey), slh_dsa_sha2_128s: toB64(keys.slh.publicKey),
};
const now = new Date("2026-12-06T09:00:00.000Z");

// Exercises JCS: unsorted keys, nested arrays, unicode, escapes, ints and floats.
const reportBody = {
  target: "example.org", grade: "C", score: 61.5, drill: true,
  findings: [{ id: "tls.rsa-2048", severity: "high", note: "RSA-2048 key exchange\n\"quantum-exposed\"" }, { id: "é-unicode", severity: "low", note: "ok" }],
  summary: { exposed: 3, safe: 11, ratio: 0.2142857142857143 },
};
const ceremonyBody = { exit: "vault-1", approvals: 2, window_s: 900, tx: "0xabc" };

const write = (name: string, v: unknown) => writeFileSync(resolve(out, name + ".json"), JSON.stringify(v, null, 2) + "\n");
const rec = (env: Envelope, payload: unknown, expect: object) => ({ expect, keys: { agent: "test", keys: [key] }, envelope: env, payload });

const rEnv = countersignSlh(buildEnvelope("report", reportBody, keys, { signer: "test", now, drill: true, slh: "defer" }), keys);
write("report-valid", rec(rEnv, reportBody, { ok: true, ml_dsa_65: true, slh_dsa_sha2_128s: true }));

const cEnv = buildEnvelope("ceremony", ceremonyBody, keys, { signer: "test", now, drill: true, slh: "defer" });
write("ceremony-slh-pending", rec(cEnv, ceremonyBody, { ok: true, ml_dsa_65: true, slh_dsa_sha2_128s: "pending" }));

// Tampered: one payload field changed after signing, so the recomputed hash (and with it both signatures) no longer matches.
const tampered = { ...reportBody, grade: "A" };
write("report-tampered-payload", rec(rEnv, tampered, { ok: false, payload_matches: false }));

// Tampered signature: flip a byte inside the SLH-DSA signature only.
const bad = Uint8Array.from(Buffer.from(rEnv.sigs.slh_dsa_sha2_128s as string, "base64")); bad[100] ^= 1;
const sigBad: Envelope = { ...rEnv, sigs: { ...rEnv.sigs, slh_dsa_sha2_128s: toB64(bad) } };
write("report-tampered-slh", rec(sigBad, reportBody, { ok: false, ml_dsa_65: true, slh_dsa_sha2_128s: false }));

// Canonical-form vector: the exact JCS string the TS code signs, for byte-for-byte comparison in Rust.
write("jcs", { input: reportBody, canonical: canonical(reportBody) });
console.log("wrote", out);
