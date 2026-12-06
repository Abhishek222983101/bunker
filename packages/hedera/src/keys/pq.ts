// Server-side post-quantum keys per agent (ARCH §9.1): generation g is "current" once revealed; g+1 is the committed successor.
// Secret keys live only AES-GCM-encrypted in `pq_keys`; public keys are served by /api/r/keys/[agent].
import { randomBytes } from "node:crypto";
import { asc, eq } from "drizzle-orm";
import { pqKeys, type Db } from "@bunker/db";
import { derivePqKeys, keyIdOf, pqCommitment, toB64, fromB64, type PqKeySet } from "@bunker/core";
import { encryptSecret, decryptSecret } from "./crypto.ts";

const aad = (agent: string, gen: number, alg: "mldsa" | "slh") => `bunker/pq_keys/${agent}/${gen}/${alg}`;
export type PqPublic = { agent: string; generation: number; key_id: string; ml_dsa_65: string; slh_dsa_sha2_128s: string; commitment: string; status: "current" | "next" | "retired" };

/** Creates generations 0 (revealed = current) and 1 (committed successor) if missing. Idempotent. */
export async function ensurePqKeys(db: Db, agent: string): Promise<{ created: number }> {
  const have = await db.select({ g: pqKeys.generation }).from(pqKeys).where(eq(pqKeys.agent, agent));
  const missing = [0, 1].filter((g) => !have.some((h) => h.g === g));
  if (!missing.length) return { created: 0 };
  const seed = new Uint8Array(randomBytes(32));
  for (const g of missing) {
    const k = derivePqKeys(seed, g);
    await db.insert(pqKeys).values({
      agent, generation: g, keyId: k.keyId,
      pkMldsa: toB64(k.mldsa.publicKey), pkSlh: toB64(k.slh.publicKey),
      encSkMldsa: encryptSecret(k.mldsa.secretKey, aad(agent, g, "mldsa")),
      encSkSlh: encryptSecret(k.slh.secretKey, aad(agent, g, "slh")),
      revealedAt: g === 0 ? new Date() : null,
      committedAsNextAt: g === 1 ? new Date() : null,
    }).onConflictDoNothing();
  }
  seed.fill(0);
  return { created: missing.length };
}

const rows = (db: Db, agent: string) => db.select().from(pqKeys).where(eq(pqKeys.agent, agent)).orderBy(asc(pqKeys.generation));

export async function pqPublic(db: Db, agent: string): Promise<PqPublic[]> {
  const rs = await rows(db, agent);
  const current = Math.max(-1, ...rs.filter((r) => r.revealedAt).map((r) => r.generation));
  return rs.map((r) => ({
    agent, generation: r.generation, key_id: r.keyId, ml_dsa_65: r.pkMldsa, slh_dsa_sha2_128s: r.pkSlh,
    commitment: pqCommitment(fromB64(r.pkMldsa), fromB64(r.pkSlh)),
    status: r.generation === current ? "current" : r.generation === current + 1 ? "next" : "retired",
  }));
}

const cache = new Map<string, { at: number; keys: PqKeySet }>();
/** Unseals the agent's current generation (60 s cache). */
export async function currentPqKeys(db: Db, agent: string): Promise<PqKeySet> {
  const hit = cache.get(agent);
  if (hit && Date.now() - hit.at < 60_000) return hit.keys;
  const rs = await rows(db, agent);
  const r = rs.filter((x) => x.revealedAt).at(-1);
  if (!r) throw new Error(`no revealed PQ key for ${agent}; run scripts/setup/pq-keys.ts`);
  const keys: PqKeySet = {
    generation: r.generation, keyId: r.keyId,
    mldsa: { publicKey: fromB64(r.pkMldsa), secretKey: decryptSecret(r.encSkMldsa, aad(agent, r.generation, "mldsa")) },
    slh: { publicKey: fromB64(r.pkSlh), secretKey: decryptSecret(r.encSkSlh, aad(agent, r.generation, "slh")) },
  };
  if (keyIdOf(keys.mldsa.publicKey, keys.slh.publicKey) !== r.keyId) throw new Error("pq key_id mismatch");
  cache.set(agent, { at: Date.now(), keys });
  return keys;
}
