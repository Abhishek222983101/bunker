// P2.1: generations 0 (current) and 1 (committed successor) of ML-DSA-65 + SLH-DSA-128s for each agent. Idempotent.
import "../lib/env.ts";
import { db as makeDb } from "@bunker/db";
import { AGENTS, ensurePqKeys, pqPublic } from "@bunker/hedera";
const db = makeDb();
for (const a of AGENTS) {
  const { created } = await ensurePqKeys(db, a);
  const pub = await pqPublic(db, a);
  console.log(`${a}: ${created ? `created ${created}` : "exists"} · ${pub.map((p) => `g${p.generation} ${p.status} ${p.key_id.slice(0, 12)}`).join(" · ")}`);
}
