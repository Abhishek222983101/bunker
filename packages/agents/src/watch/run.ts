// The watch agent's run (P3.3 + P3.4): feeds → classify → store → score → level (hysteresis) → PQ-signed envelope
// → HCS `threat` topic → ENS write queued. Framework-free: the tick route, the cron watchdog and the worker share it.
import { and, desc, eq, gte, isNull, gt, sql } from "drizzle-orm";
import { buildEnvelope, score as scoreItems, levelFor, LEVEL_LABELS, type ScoredItem } from "@bunker/core";
import { db as makeDb, kv, threatItems, threatLevels, ticks, type Db } from "@bunker/db";
import { asAgent, currentPqKeys, publishEnvelope, readRegistry } from "@bunker/hedera";
import { pollFeeds, pollMarket, urlHash, type FeedItem } from "./feeds.ts";
import { classify, PROMPT_VERSION, type Classified } from "./classify.ts";

export type WatchResult = {
  tick: number | null; skipped?: string; feeds: unknown; fresh: number; classified: { llm: number; rules: number }; llm: string;
  score?: number; level?: number; prevLevel?: number | null; published?: { seq: number; topic: string } | null; ms: number;
};
const LEASE_MS = 90_000;
const MAX_LLM_ITEMS = 10;     // per tick (cost cap); the rest are rules-only and can be re-scored later
const REPUBLISH_MS = 6 * 3600_000;
const OFFICIAL = new Set(["cisa", "cisa-advisories", "nsa", "nist"]);

/** Lease: one watch run at a time across Vercel, cron and the worker. Returns the tick id, or null when another run holds it. */
export async function beginTick(db: Db, trigger: string, force = false): Promise<number | null> {
  const live = await db.select({ id: ticks.id }).from(ticks).where(and(isNull(ticks.finishedAt), gt(ticks.leaseUntil, new Date()))).limit(1);
  if (live.length && !force) return null;
  const [tick] = await db.insert(ticks).values({ leaseUntil: new Date(Date.now() + LEASE_MS), steps: { trigger } }).returning({ id: ticks.id });
  return tick!.id;
}
export async function endTick(db: Db, id: number, steps: Record<string, unknown>, error?: string) {
  await db.update(ticks).set({ finishedAt: new Date(), steps, ...(error ? { error: error.slice(0, 500) } : {}) }).where(eq(ticks.id, id));
}

export type ClassifiedBatch = { llmPart: Awaited<ReturnType<typeof classify>>; rulesPart: Awaited<ReturnType<typeof classify>>; all: Classified[]; upgraded: number };

/** Classify the newest items with the LLM (capped; the rest by rules), store them, then spend spare budget upgrading stored rules-only items. */
export async function classifyAndStore(db: Db, fresh: FeedItem[], opts: { llm?: boolean; commit?: () => Promise<void> } = {}): Promise<ClassifiedBatch> {
  fresh.sort((a, b) => (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0));
  const llmPart = await classify(fresh.slice(0, MAX_LLM_ITEMS), { llm: opts.llm !== false });
  const rulesPart = await classify(fresh.slice(MAX_LLM_ITEMS), { llm: false });
  const all = [...llmPart.out, ...rulesPart.out];
  if (all.length) {
    await db.insert(threatItems).values(all.map((c) => ({
      source: c.source, url: c.url, urlHash: urlHash(c.url), title: c.title, publishedAt: c.publishedAt, family: c.family,
      relevance: c.relevance, severity: c.severity, summary: c.why, llmPaymentTx: c.paymentTx ?? null,
    }))).onConflictDoNothing();
  }
  await opts.commit?.();
  let upgraded = 0;
  const spare = opts.llm === false ? 0 : MAX_LLM_ITEMS - Math.min(fresh.length, MAX_LLM_ITEMS);
  if (spare > 0) {
    const pending = await db.select().from(threatItems).where(and(isNull(threatItems.llmPaymentTx), gt(threatItems.severity, 0), eq(threatItems.drill, false))).orderBy(desc(sql`coalesce(${threatItems.publishedAt}, ${threatItems.createdAt})`)).limit(spare);
    if (pending.length) {
      const up = await classify(pending.map((r) => ({ source: r.source, title: r.title, url: r.url, summary: r.summary === "rules: keyword match" ? "" : (r.summary ?? ""), publishedAt: r.publishedAt, official: OFFICIAL.has(r.source) })), { llm: true });
      for (const [k, c] of up.out.entries()) if (c.by === "llm") await db.update(threatItems).set({ severity: c.severity, relevance: c.relevance, family: c.family, summary: c.why, llmPaymentTx: c.paymentTx ?? "llm" }).where(eq(threatItems.id, pending[k]!.id));
      llmPart.payments.push(...up.payments);
      upgraded = up.out.filter((c) => c.by === "llm").length;
    }
  }
  return { llmPart, rulesPart, all, upgraded };
}

export type ScoreOut = { score: number; level: number; prevLevel: number | null; terms: unknown; published: WatchResult["published"] };

/** Score the last 30 days, apply hysteresis, publish (PQ-signed envelope → HCS threat topic) when it moved. */
export async function scoreAndPublish(db: Db, market: Awaited<ReturnType<typeof pollMarket>>, force = false): Promise<ScoreOut> {
  const since = new Date(Date.now() - 30 * 864e5);
  const recent = await db.select().from(threatItems).where(and(gte(sql`coalesce(${threatItems.publishedAt}, ${threatItems.createdAt})`, since), eq(threatItems.drill, false), gt(threatItems.severity, 0)));
  const scored: ScoredItem[] = recent.map((r) => ({ id: r.id, source: r.source, title: r.title, url: r.url, severity: r.severity ?? 0, relevance: r.relevance ?? 0, publishedAt: r.publishedAt ?? r.createdAt, official: OFFICIAL.has(r.source) }));
  const s = scoreItems(scored, market);
  const [prev] = await db.select().from(threatLevels).where(eq(threatLevels.drill, false)).orderBy(desc(threatLevels.createdAt)).limit(1);
  const prevLevel = prev && !(prev.terms as { bootstrap?: boolean })?.bootstrap ? prev.level : null;
  const level = levelFor(s.score, prevLevel);
  // Publish when the level changes, the score moves ≥ 0.05, or every 6 h (a heartbeat others can rely on).
  const moved = !prev || prevLevel === null || level !== prevLevel || Math.abs(s.score - prev.score) >= 0.05 || Date.now() - prev.createdAt.getTime() > REPUBLISH_MS;
  let published: WatchResult["published"] = null;
  if (moved || force) {
    const payload = {
      level, label: LEVEL_LABELS[level], score: s.score, terms: s.terms, reasons: s.reasons,
      sources: s.top.map((i) => ({ source: i.source, title: i.title.slice(0, 140), url: i.url, severity: i.severity })),
      market: market ? { slug: market.slug, probability: market.probability, url: market.url } : null,
      model: { scorer: "core/threat/score v1", classifier: PROMPT_VERSION }, as_of: new Date().toISOString(),
    };
    const keys = await currentPqKeys(db, "watch");
    const env = buildEnvelope("threat", payload, keys, { signer: "watch", slh: "sync" });
    const reg = await readRegistry(db);
    const watch = await asAgent("watch", db);
    try {
      const pub = await publishEnvelope(watch.client, reg.topics.threat!.id, env, { level, url: `${process.env.APP_URL ?? ""}/api/data/threat` });
      const anchored = { ...env, anchors: { hcs: { topic: pub.topicId, seq: pub.seq, ts: new Date().toISOString() } } };
      await db.insert(threatLevels).values({ level, score: s.score, terms: s.terms, reasons: s.reasons, envelope: { payload, envelope: anchored }, hcsSeq: pub.seq });
      published = { seq: pub.seq, topic: pub.topicId };
    } finally {
      watch.client.close();
    }
    // ENS `threat.level` write is queued until lane B's records.setText exists (P4/P5).
    await db.insert(kv).values({ key: "ens_pending.threat.level", value: { level, seq: published.seq, at: Date.now() } })
      .onConflictDoUpdate({ target: kv.key, set: { value: { level, seq: published.seq, at: Date.now() } } });
  }
  return { score: s.score, level, prevLevel, terms: s.terms, published };
}

/** The whole P3 run in one call (Vercel tick route, cron watchdog). The worker runs the same steps as graph nodes. */
export async function runWatch(opts: { db?: Db; llm?: boolean; force?: boolean; trigger?: string } = {}): Promise<WatchResult> {
  const t0 = Date.now();
  const db = opts.db ?? makeDb();
  const trigger = opts.trigger ?? "manual";
  const tick = await beginTick(db, trigger, opts.force);
  if (tick === null) return { tick: null, skipped: "another run holds the lease", feeds: [], fresh: 0, classified: { llm: 0, rules: 0 }, llm: "off", ms: Date.now() - t0 };
  const steps: Record<string, unknown> = { trigger };
  try {
    const [{ fresh, runs, commit }, market] = await Promise.all([pollFeeds(db), pollMarket()]);
    steps.feeds = runs; steps.market = market ? { p: market.probability, q: market.question } : null;
    const b = await classifyAndStore(db, fresh, { llm: opts.llm, commit });
    if (b.upgraded) steps.upgraded = b.upgraded;
    steps.classified = { llm: b.llmPart.out.filter((c) => c.by === "llm").length, rules: b.all.filter((c) => c.by === "rules").length, prompt: PROMPT_VERSION, payments: b.llmPart.payments };
    const sc = await scoreAndPublish(db, market, opts.force);
    steps.score = { score: sc.score, terms: sc.terms, level: sc.level, prevLevel: sc.prevLevel };
    steps.published = sc.published;
    await endTick(db, tick, steps);
    return { tick, feeds: runs, fresh: fresh.length, classified: steps.classified as WatchResult["classified"], llm: b.llmPart.llm, score: sc.score, level: sc.level, prevLevel: sc.prevLevel, published: sc.published, ms: Date.now() - t0 };
  } catch (e) {
    await endTick(db, tick, steps, (e as Error).message);
    throw e;
  }
}
