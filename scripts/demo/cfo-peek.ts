import "../lib/env.ts";
import { db, decisions, decisionScores } from "@bunker/db";
import { desc, eq } from "drizzle-orm";
const d = db();
const rs = await d.select().from(decisions).where(eq(decisions.agent, "cfo")).orderBy(desc(decisions.createdAt)).limit(6);
for (const r of rs) console.log(r.id, r.createdAt.toISOString(), JSON.stringify(r.choice), r.hcsSeq, r.drill, (r.txs as { url: string }[]).map((t) => t.url.slice(-30)).join(","), (r.options as { naive_rule?: { choice: string; differs: boolean } }).naive_rule?.choice);
console.log((await d.select().from(decisionScores)).length, "scores");
process.exit(0);
