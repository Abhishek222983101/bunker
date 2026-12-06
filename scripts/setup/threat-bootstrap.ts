// One labelled bootstrap row so /api/x402/threat answers before the watch agent's first scored tick (P3 replaces it).
import "../lib/env.ts";
import { db as makeDb, threatLevels } from "@bunker/db";
const db = makeDb();
const have = await db.select({ id: threatLevels.id }).from(threatLevels).limit(1);
if (have.length) console.log("threat_levels already has rows; nothing to do");
else {
  await db.insert(threatLevels).values({ level: 1, score: 0.3, terms: { bootstrap: true }, reasons: ["bootstrap: set by hand before the watch agent's first scored tick; NIST IR 8547 schedules RSA/ECC deprecation by 2030 and disallowance by 2035"] });
  console.log("bootstrap level 1 inserted (labelled)");
}
