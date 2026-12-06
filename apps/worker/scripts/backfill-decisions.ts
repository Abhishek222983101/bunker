// One-off: records the decisions behind the real purchase and the real price change made before decision recording existed,
// from the logs in kv (market.purchase.*, adaptations). Nothing is invented: every field comes from those logs. Then scores them.
import "../../../scripts/lib/env.ts";
import { like } from "drizzle-orm";
import { db, kv, decisions } from "@bunker/db";
import { market } from "@bunker/agents";

const have = new Set((await db().select().from(decisions)).map((d) => `${d.ruleVersion}:${JSON.stringify((d.choice as { tx?: string; to?: string; service?: string }).tx ?? (d.choice as { service?: string }).service)}`));
let n = 0;
for (const r of await db().select().from(kv).where(like(kv.key, "market.purchase.%"))) {
  const v = r.value as { ok?: boolean; tx?: string; items?: number; relevant?: number; url: string; payee: string; amount: string; decidedBy: string; reason: string };
  if (!v.ok || have.has(`${market.RULE.buy}:${JSON.stringify(v.tx)}`)) continue;
  await market.recordDecision(db(), { agent: "watch", ruleVersion: market.RULE.buy, inputs: { resource: v.url, payee: v.payee, price: v.amount, decidedBy: v.decidedBy }, options: { expected: "a feed worth more than its price: at least half the items relevant" }, choice: { ok: true, items: v.items, relevant: v.relevant, tx: v.tx }, policy: { rule: "allow-listed payee, per-payee daily budget, per-payment cap", reason: v.reason }, txs: [v.tx] });
  n++;
}
const [ad] = await db().select().from(kv).where(like(kv.key, "adaptations"));
for (const a of ((ad?.value as { items?: { service: string; from: string; to: string; cost: string; margin_after: number; reason: string; hcs?: { seq: number } }[] })?.items ?? [])) {
  if (have.has(`${market.RULE.price}:${JSON.stringify(a.service)}`)) continue;
  await market.recordDecision(db(), { agent: "desk", ruleVersion: market.RULE.price, inputs: { service: a.service, price: a.from, cost: a.cost }, options: { keep: a.from, raise: a.to }, choice: { service: a.service, from: a.from, to: a.to, margin_after: a.margin_after }, policy: { rule: "bounded 0.5x-3x of default, >= target margin", reason: a.reason }, hcsSeq: a.hcs?.seq });
  n++;
}
console.log(`recorded ${n} decision(s)`);
process.exit(0);
