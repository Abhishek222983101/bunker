// Read models for /api/data/decisions and /api/data/cfo (the UI contract). Existing runtime decision rows are included, marked by `kind`.
import { desc, eq } from "drizzle-orm";
import { decisionScores, decisions, kv, type Db } from "@bunker/db";
import { hashscan, readRegistry } from "@bunker/hedera";
import { DEFAULT_CAPS, mergeCaps } from "@bunker/core/policy";
import { cfoLlmSpent, LLM_TOTAL_CAP_MICRO } from "./decide.ts";
import { takeSnapshot } from "./snapshot.ts";

type Row = typeof decisions.$inferSelect;
const S = (v: unknown) => JSON.stringify(v, (_k, x) => (typeof x === "bigint" ? x.toString() : x));

export async function decisionsData(db: Db, opts: { id?: string; limit?: number } = {}) {
  const reg = await readRegistry(db);
  const topic = reg.topics.decisions?.id ?? process.env.TOPIC_DECISIONS ?? "";
  const rows = opts.id ? await db.select().from(decisions).where(eq(decisions.id, opts.id)) : await db.select().from(decisions).orderBy(desc(decisions.createdAt)).limit(opts.limit ?? 60);
  const scores = await db.select().from(decisionScores);
  const out = rows.map((r: Row) => {
    const o = (r.options ?? {}) as { options?: unknown[]; rejected?: unknown[]; naive_rule?: unknown; trigger?: string; kind?: string; reasons?: string[]; expected_effect?: string };
    const isCfo = r.agent === "cfo" && Array.isArray(o.options);
    const sc = scores.find((x) => x.decisionId === r.id);
    const pol = (r.policy ?? {}) as { rule_version?: string; checks?: unknown[] };
    return {
      id: r.id, at: r.createdAt.toISOString(), agent: r.agent, kind: o.kind ?? r.ruleVersion.split(" ")[0],
      trigger: o.trigger ?? r.ruleVersion, inputs: Array.isArray(r.inputs) ? r.inputs : Object.entries((r.inputs ?? {}) as object).map(([name, value]) => ({ name, value, source: "runtime", at: r.createdAt.toISOString() })),
      options: isCfo ? o.options : Array.isArray(r.options) ? (r.options as unknown[]) : [], rejected: o.rejected ?? [], choice: r.choice,
      reasons: o.reasons ?? (typeof (r.choice as { reason?: string })?.reason === "string" ? [(r.choice as { reason: string }).reason] : []),
      policy: { rule_version: pol.rule_version ?? r.ruleVersion, checks: pol.checks ?? [] },
      ...(o.naive_rule ? { naive_rule: o.naive_rule } : {}), expected_effect: o.expected_effect, prompt_sha256: r.promptSha256 ?? "", txs: (r.txs as unknown[] | null) ?? [],
      hcs: r.hcsSeq ? { topic, seq: r.hcsSeq, url: hashscan.message(topic, r.hcsSeq) } : null,
      ...(sc ? { score: { expected: sc.expected, realised: sc.realised, score: sc.score, note: sc.note, at: sc.createdAt.toISOString(), url: ((sc.realised as { tx?: string } | null)?.tx) } } : {}),
      drill: r.drill, rule_version: r.ruleVersion,
    };
  });
  return { as_of: new Date().toISOString(), decisions: out };
}

export async function cfoData(db: Db) {
  const snap = await takeSnapshot(db);
  const [capsRow] = await db.select().from(kv).where(eq(kv.key, "cfo.caps"));
  const caps = mergeCaps(DEFAULT_CAPS, capsRow?.value);
  const [last] = await db.select({ id: decisions.id }).from(decisions).where(eq(decisions.agent, "cfo")).orderBy(desc(decisions.createdAt)).limit(1);
  const spent = await cfoLlmSpent(db);
  const px = snap.pool?.usdPerHbar ?? 0;
  return JSON.parse(S({
    as_of: new Date().toISOString(),
    balances: [
      { asset: "HBAR", amount: Number(snap.balances.hbar) / 1e8, usd: Number(snap.balances.hbar) / 1e8 * px },
      { asset: "USDC 0.0.5449 (DeFi)", amount: Number(snap.balances.usdcDefi) / 1e6, usd: Number(snap.balances.usdcDefi) / 1e6 },
      { asset: "USDC 0.0.429274 (x402 revenue)", amount: Number(snap.balances.usdcRevenue) / 1e6, usd: Number(snap.balances.usdcRevenue) / 1e6 },
      { asset: "Bonzo USDC deposited", amount: Number(snap.bonzo.usdcDeposited) / 1e6, usd: Number(snap.bonzo.usdcDeposited) / 1e6 },
    ],
    prices: {
      chainlink: snap.chainlink ? { value: snap.chainlink.value, at: snap.chainlink.updatedAt, url: `https://hashscan.io/testnet/contract/${snap.chainlink.source.split(":")[1]}` } : { value: null, at: null, url: null, note: snap.chainlinkNote },
      saucerswap: snap.pool ? { quote: snap.pool.usdPerHbar, at: snap.pool.at, unit: "USDC per HBAR (pool's own QuoterV2 quote, 1 HBAR)" } : { quote: null, at: null },
    },
    bonzo: { health_factor: snap.bonzo.hf, deposits: Number(snap.bonzo.usdcDeposited) / 1e6, borrows: Number(snap.bonzo.usdcDebt) / 1e6, reserves_count: snap.bonzo.reserves, deposit_simulation: snap.bonzo.depositSim },
    threat: snap.level ? { level: snap.level.level, seq: snap.level.seq, url: snap.level.url, at: snap.level.at, source: "HCS" } : { level: null, seq: null, url: null },
    caps: { ...caps, llm_budget_micro: LLM_TOTAL_CAP_MICRO, llm_spent_micro: spent, overridden: !!capsRow },
    last_decision_id: last?.id ?? null,
  }));
}
