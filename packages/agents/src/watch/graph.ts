// The watch agent as a graph (P3 as nodes). The P3 functions are the nodes' bodies: pollFeeds/pollMarket (observe),
// classify + score + publish (act), plus continuous Watchlist monitoring (PE.6). Heavy per-run objects (feed items,
// the cursor commit) live in a module map keyed by run id: the checkpointed state carries only counts.
import { inArray } from "drizzle-orm";
import { paymentsOut } from "@bunker/db";
import { inferenceBudget } from "../runtime/inference.ts";
import type { AgentSpec } from "../runtime/types.ts";
import { marketSpec } from "../market/run.ts";
import { monitorWatchlist } from "../market/watchlist.ts";
import { pollFeeds, pollMarket, type FeedItem } from "./feeds.ts";
import { PROMPT_VERSION } from "./classify.ts";
import { beginTick, classifyAndStore, endTick, scoreAndPublish } from "./run.ts";

type Pending = { tick: number; fresh: FeedItem[]; commit: () => Promise<void>; market: Awaited<ReturnType<typeof pollMarket>> };
const pending = new Map<string, Pending>();

const feedSpec: AgentSpec = {
  agent: "watch",
  async observe(ctx, s) {
    const tick = await beginTick(ctx.db, `graph:${s.trigger}`);
    if (tick === null) return { observation: { skipped: "another run holds the lease" }, log: ["observe: lease held elsewhere"] };
    const [{ fresh, runs, commit }, market] = await Promise.all([pollFeeds(ctx.db), pollMarket()]);
    pending.set(ctx.runId, { tick, fresh, commit, market });
    return { observation: { tick, fresh: fresh.length, feeds: runs.map((r) => `${r.feed}:${r.status}`), market: market ? market.probability : null }, log: [`observe: ${fresh.length} new items`] };
  },
  async reason(ctx, s) {
    if (s.observation.skipped) return { proposal: null, log: ["reason: skipped"] };
    const fresh = Number(s.observation.fresh ?? 0);
    const b = await inferenceBudget("watch", ctx.db);
    const llm = fresh > 0 && !b.capped; // classify only new items; at the cap, rules only (`llm: capped`)
    const lastLevel = (s.memory.lastRuns[0]?.status) ?? "none";
    return { proposal: { action: "classify_score_publish", reason: fresh ? `${fresh} new items; inference ${b.used}/${b.cap}${b.capped ? " (capped, rules only)" : ""}` : `no new items; re-score (last run ${lastLevel})`, params: { llm, capped: b.capped } }, log: [`reason: llm=${llm}`] };
  },
  async act(ctx, s) {
    const p = pending.get(ctx.runId);
    if (!p) return { result: { skipped: true } };
    const steps: Record<string, unknown> = { trigger: `graph:${s.trigger}`, runId: ctx.runId };
    try {
      const b = await classifyAndStore(ctx.db, p.fresh, { llm: Boolean(s.proposal?.params?.llm), commit: p.commit });
      const sc = await scoreAndPublish(ctx.db, p.market);
      const watchlist = await monitorWatchlist(ctx.db, sc.level);
      const payments = b.llmPart.payments;
      const rows = payments.length ? await ctx.db.select({ a: paymentsOut.amount }).from(paymentsOut).where(inArray(paymentsOut.txId, payments)) : [];
      const spend = rows.reduce((t, r) => t + BigInt(r.a), 0n);
      Object.assign(steps, { classified: { llm: b.llmPart.out.filter((c) => c.by === "llm").length, rules: b.all.filter((c) => c.by === "rules").length, prompt: PROMPT_VERSION, payments }, score: { score: sc.score, level: sc.level, prevLevel: sc.prevLevel }, published: sc.published, watchlist });
      await endTick(ctx.db, p.tick, steps);
      return { result: { level: sc.level, score: sc.score, published: sc.published, classified: b.all.length, llm: s.proposal?.params?.llm ? b.llmPart.llm : "off", payments, watchlist }, spend: spend.toString(), log: [`act: level ${sc.level}`] };
    } catch (e) {
      await endTick(ctx.db, p.tick, steps, (e as Error).message);
      throw e;
    } finally { pending.delete(ctx.runId); }
  },
};

/** The watch graph: feeds → classify → score → publish, or (trigger `market:*`) bazaar → grade → purchase. */
export const watchSpec: AgentSpec = {
  agent: "watch",
  observe: (ctx, s) => (s.trigger.startsWith("market") ? marketSpec : feedSpec).observe(ctx, s),
  reason: (ctx, s) => (s.trigger.startsWith("market") ? marketSpec : feedSpec).reason(ctx, s),
  act: (ctx, s) => (s.trigger.startsWith("market") ? marketSpec : feedSpec).act(ctx, s),
};
