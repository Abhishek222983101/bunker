// Threat score (ARCH §9.1, P3.3). Pure. Three terms, each 0..1, with weights that sum to 1:
//   news     — strongest recent classified item: severity/3 × relevance × recency decay (half-life 7 d)
//   market   — prediction-market probability that a quantum computer breaks Bitcoin by end-2027, scaled (0.30 → 1)
//   official — an official source (CISA, NSA, NIST) at severity ≥ 2 within 30 d
export type ScoredItem = { id?: number; source: string; title: string; url: string; severity: number; relevance: number; publishedAt: Date | null; official: boolean };
export type MarketSignal = { slug: string; question: string; probability: number; url: string; asOf: Date } | null;
export type Terms = { news: number; market: number; official: number };
export type Score = { score: number; terms: Terms; reasons: string[]; top: ScoredItem[] };

export const WEIGHTS = { news: 0.55, market: 0.3, official: 0.15 } as const;
export const MARKET_FULL = 0.3;
export const HALF_LIFE_DAYS = 7;
export const THRESHOLDS = [0.25, 0.5, 0.75] as const; // L1, L2, L3 entry
export const LEVEL_LABELS = ["calm", "watch", "prepare", "move now"] as const;

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ageDays = (d: Date | null, now: Date) => (d ? Math.max(0, (now.getTime() - d.getTime()) / 864e5) : 3);
export const decay = (days: number) => Math.pow(0.5, days / HALF_LIFE_DAYS);
export const itemWeight = (i: ScoredItem, now: Date) => clamp(i.severity / 3) * clamp(i.relevance) * decay(ageDays(i.publishedAt, now));

export function score(items: ScoredItem[], market: MarketSignal, now = new Date()): Score {
  const ranked = items.map((i) => ({ i, w: itemWeight(i, now) })).filter((x) => x.w > 0).sort((a, b) => b.w - a.w);
  const news = ranked[0]?.w ?? 0;
  const mkt = market ? clamp(market.probability / MARKET_FULL) : 0;
  const off = items.some((i) => i.official && i.severity >= 2 && ageDays(i.publishedAt, now) <= 30) ? 1 : 0;
  const terms: Terms = { news: r3(news), market: r3(mkt), official: off };
  const s = r3(WEIGHTS.news * news + WEIGHTS.market * mkt + WEIGHTS.official * off);
  const reasons = [
    ...ranked.slice(0, 3).map(({ i }) => `${i.source}: ${i.title.slice(0, 120)} (severity ${i.severity})`),
    ...(market ? [`Polymarket: ${(market.probability * 100).toFixed(1)}% that a quantum computer breaks Bitcoin by end-2027`] : []),
  ];
  return { score: s, terms, reasons, top: ranked.slice(0, 5).map((x) => x.i) };
}

/** Level with hysteresis: rise as soon as the entry threshold is crossed, fall only 0.08 below it (no flapping). */
export function levelFor(s: number, prev: number | null, band = 0.08): number {
  const raw = THRESHOLDS.filter((t) => s >= t).length;
  if (prev === null || raw >= prev) return raw;
  let lvl = prev;
  while (lvl > raw && s < THRESHOLDS[lvl - 1]! - band) lvl--;
  return lvl;
}
const r3 = (x: number) => Math.round(x * 1000) / 1000;
