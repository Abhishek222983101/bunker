// Memory and learning (PE.7, MPA-H6): every market purchase and price change is recorded as a decision with what we
// expected; the scoring job later compares it with what was realised, and the recent scores go into the next prompt.
// Scores are computed from real runs only (never seeded by hand). Alarm scoring ("what followed") is not built.
import { and, inArray, notInArray, sql } from "drizzle-orm";
import { ulid } from "ulid";
import { decisions, decisionScores, kv, type Db } from "@bunker/db";
import type { AgentName } from "@bunker/hedera";

export const RULE = { buy: "market-buy v1", price: "price-follows-cost v1" } as const;
const clamp = (x: number) => Math.max(-1, Math.min(1, x));

export async function recordDecision(db: Db, d: { agent: AgentName; ruleVersion: string; inputs: unknown; options: unknown; choice: unknown; policy: unknown; txs?: unknown; hcsSeq?: number; llmRaw?: unknown }) {
  const id = ulid();
  await db.insert(decisions).values({ id, agent: d.agent, inputs: d.inputs as object, options: d.options as object, choice: d.choice as object, policy: d.policy as object, ruleVersion: d.ruleVersion, txs: (d.txs ?? null) as object | null, hcsSeq: d.hcsSeq ?? null, llmRaw: (d.llmRaw ?? null) as object | null });
  return id;
}

/** Scores every unscored market/price decision. Purchase: share of items relevant to us (−1..1). Price: how close the realised margin is to the expected one. */
export async function scoreDecisions(db: Db, realisedMargin: (service: string) => Promise<number | null>): Promise<number> {
  const done = (await db.select({ id: decisionScores.decisionId }).from(decisionScores)).map((r) => r.id);
  const rows = await db.select().from(decisions).where(and(inArray(decisions.ruleVersion, [RULE.buy, RULE.price]), done.length ? notInArray(decisions.id, done) : sql`true`));
  let n = 0;
  for (const d of rows) {
    if (d.ruleVersion === RULE.buy) {
      const c = d.choice as { ok?: boolean; items?: number; relevant?: number };
      if (!c.ok || !c.items) continue;
      const share = (c.relevant ?? 0) / c.items;
      await db.insert(decisionScores).values({ decisionId: d.id, agent: d.agent, expected: d.options as object, realised: { items: c.items, relevant: c.relevant }, score: clamp(share * 2 - 1), note: `${c.relevant}/${c.items} purchased items were relevant to Bunker` });
      n++;
    } else {
      if (Date.now() - d.createdAt.getTime() < 3600_000) continue; // let a price run for an hour first
      const c = d.choice as { service: string; margin_after: number };
      const m = await realisedMargin(c.service);
      if (m === null) continue;
      await db.insert(decisionScores).values({ decisionId: d.id, agent: d.agent, expected: { margin: c.margin_after }, realised: { margin: m }, score: clamp(1 - Math.abs(c.margin_after - m) * 5), note: `${c.service}: expected margin ${c.margin_after}, realised ${Math.round(m * 1000) / 1000}` });
      n++;
    }
  }
  if (n) await db.insert(kv).values({ key: "scoring.last", value: { at: new Date().toISOString(), n } }).onConflictDoUpdate({ target: kv.key, set: { value: { at: new Date().toISOString(), n } } });
  return n;
}
