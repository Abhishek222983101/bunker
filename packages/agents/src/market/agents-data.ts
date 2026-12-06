// Read model for /api/data/agents (PE.7): graph shape, current node, runs, refusals, purchases, scores, spend vs earn.
import { and, desc, eq, gte, like, sql } from "drizzle-orm";
import { agentRuns, counterparties, decisionScores, kv, payments, paymentsOut, workerHeartbeats, type Db } from "@bunker/db";
import { AGENTS, type AgentName } from "@bunker/hedera";
import { breakEven, livePrice, unitEconomics, type PriceId } from "./pricing.ts";
import { LEADERBOARD_KEY } from "./leaderboard.ts";
import { INFERENCE_DAILY_CALLS } from "../runtime/inference.ts";
import { NODES } from "../runtime/types.ts";

const EDGES = [["observe", "reason"], ["reason", "policy_gate"], ["policy_gate", "act"], ["policy_gate", "record"], ["act", "record"]];
const ROLE: Record<AgentName, string> = {
  desk: "Sells Check, Threat, Notary and Watchlist; books every payment; adapts prices to measured cost",
  watch: "Reads feeds, scores the threat level, publishes it; grades the bazaar; buys data under a budget; monitors the Watchlist",
  cfo: "Treasury: reads prices and the HCS threat level, swaps on SaucerSwap under strict rules, logs every decision on HCS, and moves funds only through exits humans committed in advance",
  guard: "Deterministic, no LLM: pauses on a vault release until the owner's phone signs",
};
const kvLike = async (db: Db, pat: string, n: number) => (await db.select().from(kv).where(like(kv.key, pat)).orderBy(desc(kv.createdAt)).limit(n)).map((r) => r.value);

export async function agentsData(db: Db) {
  const day = new Date(Date.now() - 864e5);
  const [runs, out, hb, scores, lastKv, refusals, purchases, adaptations, board] = await Promise.all([
    db.select().from(agentRuns).orderBy(desc(agentRuns.startedAt)).limit(300),
    db.select({ agent: paymentsOut.agent, purpose: paymentsOut.purpose, n: sql<string>`sum(${paymentsOut.amount})`, c: sql<number>`count(*)::int` }).from(paymentsOut).where(gte(paymentsOut.createdAt, day)).groupBy(paymentsOut.agent, paymentsOut.purpose),
    db.select().from(workerHeartbeats).orderBy(desc(workerHeartbeats.at)).limit(1),
    db.select().from(decisionScores).orderBy(desc(decisionScores.createdAt)).limit(10),
    db.select().from(kv).where(like(kv.key, "agent.last.%")),
    kvLike(db, "refusal.%", 10),
    kvLike(db, "market.purchase.%", 10),
    db.select().from(kv).where(eq(kv.key, "adaptations")),
    db.select().from(kv).where(eq(kv.key, LEADERBOARD_KEY)),
  ]);
  const [rev] = await Promise.all([
    db.select({ cls: counterparties.class, n: sql<string>`coalesce(sum(${payments.amount}),0)`, c: sql<number>`count(*)::int` }).from(payments).leftJoin(counterparties, eq(payments.payer, counterparties.account)).where(and(gte(payments.createdAt, day), eq(payments.status, "settled"))).groupBy(counterparties.class),
  ]);
  const last = Object.fromEntries(lastKv.map((r) => [r.key.replace("agent.last.", ""), r.value]));
  const graphs = AGENTS.map((agent) => {
    const mine = runs.filter((r) => r.agent === agent);
    const latest = mine[0];
    const mine24 = mine.filter((r) => r.startedAt >= day);
    const spend = out.filter((o) => o.agent === agent);
    return {
      agent, role: ROLE[agent], llm: agent !== "guard", nodes: NODES, edges: EDGES,
      current: latest ? { run_id: latest.id, node: latest.node, status: latest.status, trigger: latest.trigger, started_at: latest.startedAt, finished_at: latest.finishedAt } : null,
      runs_total: mine.length, runs_24h: mine24.length, failed_24h: mine24.filter((r) => r.status === "failed").length, interrupted: mine.filter((r) => r.status === "interrupted").length,
      spend_24h_micro_usdc: spend.reduce((t, o) => t + BigInt(o.n ?? 0), 0n), paid_calls_24h: spend.reduce((t, o) => t + o.c, 0),
      inference_cap: { calls_24h: spend.filter((o) => o.purpose === "inference").reduce((t, o) => t + o.c, 0), cap: INFERENCE_DAILY_CALLS[agent] },
      last: last[agent] ?? null,
    };
  });
  const prices = Object.fromEntries(await Promise.all((["check", "threat", "notary", "watch"] as PriceId[]).map(async (id) => [id, await livePrice(id, db)])));
  const [unit, be] = await Promise.all([unitEconomics(db), breakEven(db)]);
  const age = (d?: Date | null) => (d ? Math.round((Date.now() - d.getTime()) / 1000) : null);
  const earn = Object.fromEntries(rev.map((r) => [r.cls ?? "unknown", { micro_usdc: r.n, jobs: r.c }]));
  return {
    as_of: new Date().toISOString(),
    worker: hb[0] ? { name: hb[0].worker, commit: hb[0].commit, age_s: age(hb[0].at), cursors: hb[0].cursors } : null,
    graphs,
    recent_runs: runs.slice(0, 25).map((r) => ({ id: r.id, agent: r.agent, trigger: r.trigger, status: r.status, node: r.node, spend_micro_usdc: r.spendMicroUsd, error: r.error, started_at: r.startedAt, finished_at: r.finishedAt })),
    interrupts: runs.filter((r) => r.status === "interrupted").map((r) => ({ thread_id: r.id, agent: r.agent, since: r.startedAt })),
    refusals, purchases,
    scores: scores.map((s) => ({ decision_id: s.decisionId, agent: s.agent, score: s.score, note: s.note, at: s.createdAt })),
    economics: {
      window: "last 24 h", spend_by_agent: Object.fromEntries(graphs.map((g) => [g.agent, g.spend_24h_micro_usdc])), earn_by_payer_class: earn,
      prices, unit: unit.lines.map((l) => ({ service: l.id, price: l.price, cost: l.cost, margin: Math.round(l.margin * 1000) / 1000, basis: l.basis })),
      break_even: be, adaptations: ((adaptations[0]?.value as { items?: unknown[] } | undefined)?.items) ?? [],
    },
    leaderboard: board[0] ? { at: (board[0].value as { at: string }).at, rows: (board[0].value as { rows: unknown[] }).rows.length, f_count: (board[0].value as { fCount: number }).fCount, url: "/api/data/agents/leaderboard" } : null,
  };
}
