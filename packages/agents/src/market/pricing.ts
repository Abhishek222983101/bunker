// Adaptive economics (PE.8): price follows measured cost. Live prices sit in kv `price.<id>` ({amount}); the constants in
// packages/hedera are the defaults. A change is bounded (0.5x–3x of the default), logged with its reason in kv `adaptations`
// and announced on the HCS books topic (desk key). Measured from payments_out / payments; assumptions are labelled.
import { and, eq, gte, sql } from "drizzle-orm";
import { kv, payments, paymentsOut, type Db } from "@bunker/db";
import { recordDecision, RULE } from "./scoring.ts";
import { PRICES, asAgent, publish, readRegistry } from "@bunker/hedera";

export type PriceId = "check" | "threat" | "notary" | "watch";
export const BASE_PRICES: Record<PriceId, bigint> = { check: PRICES.check, threat: PRICES.threat, notary: PRICES.notary, watch: PRICES.watch };
export const HCS_ANCHOR_COST = 800n;      // µUSDC-equivalent per anchor (ARCH §17) [VERIFY the live fee schedule]
export const HOSTING_PER_DAY = 5_000_000n / 30n; // Railway $5 trial credit over 30 days, shown as a hosting cost [ASSUMED]
export const TARGET_MARGIN = 0.62;        // human-set; the price rule never goes below this margin on a measured cost
const STEP = 500n;                        // price granularity: $0.0005
const EXPECTED_READS_PER_DAY = 100n;      // floor for amortising the watch's inference over Threat reads [ASSUMED]
const cache = new Map<string, { at: number; v: bigint }>();

/** The price to charge now: kv override, else the constant. Cached 15 s. */
export async function livePrice(id: PriceId, db: Db): Promise<bigint> {
  const hit = cache.get(id);
  if (hit && Date.now() - hit.at < 15_000) return hit.v;
  const [row] = await db.select().from(kv).where(eq(kv.key, `price.${id}`));
  const amt = (row?.value as { amount?: string } | undefined)?.amount;
  const v = amt && /^\d+$/.test(amt) ? BigInt(amt) : BASE_PRICES[id];
  cache.set(id, { at: Date.now(), v });
  return v;
}

const sumOut = async (db: Db, since: Date, where?: ReturnType<typeof eq>) => {
  const [r] = await db.select({ n: sql<string>`coalesce(sum(${paymentsOut.amount}),0)`, c: sql<number>`count(*)::int` }).from(paymentsOut).where(where ? and(gte(paymentsOut.createdAt, since), where) : gte(paymentsOut.createdAt, since));
  return { sum: BigInt(r?.n ?? 0), count: r?.c ?? 0 };
};

export type UnitLine = { id: PriceId; price: bigint; cost: bigint; margin: number; basis: string };

export async function unitEconomics(db: Db): Promise<{ lines: UnitLine[]; inferencePerCall: bigint; watchInferencePerDay: bigint }> {
  const week = new Date(Date.now() - 7 * 864e5), day = new Date(Date.now() - 864e5);
  const inf = await sumOut(db, week, eq(paymentsOut.purpose, "inference"));
  const inferencePerCall = inf.count >= 5 ? inf.sum / BigInt(inf.count) : 3_000n;
  const watchDay = await sumOut(db, day, and(eq(paymentsOut.agent, "watch"), eq(paymentsOut.purpose, "inference")) as never);
  const [reads] = await db.select({ c: sql<number>`count(*)::int` }).from(payments).where(and(eq(payments.route, "threat"), gte(payments.createdAt, week)));
  const readsPerDay = BigInt(Math.max(Number(EXPECTED_READS_PER_DAY), Math.round((reads?.c ?? 0) / 7)));
  const cost: Record<PriceId, { c: bigint; basis: string }> = {
    check: { c: inferencePerCall + HCS_ANCHOR_COST, basis: "1 Rhizo call (measured avg) + 1 HCS anchor" },
    threat: { c: watchDay.sum / readsPerDay, basis: `watch inference last 24 h ÷ ${readsPerDay} reads/day (floor ${EXPECTED_READS_PER_DAY})` },
    notary: { c: HCS_ANCHOR_COST, basis: "1 HCS anchor" },
    watch: { c: 2n * HCS_ANCHOR_COST, basis: "mirror reads are free; ~2 HCS alerts per account per day" },
  };
  const lines: UnitLine[] = [];
  for (const id of ["check", "threat", "notary", "watch"] as PriceId[]) {
    const price = await livePrice(id, db);
    lines.push({ id, price, cost: cost[id].c, margin: price === 0n ? 0 : Number(price - cost[id].c) / Number(price), basis: cost[id].basis });
  }
  return { lines, inferencePerCall, watchInferencePerDay: watchDay.sum };
}

/** "N paid Checks per day" to cover the fixed daily spend (hosting + the agents' own non-sale inference). */
export async function breakEven(db: Db) {
  const { lines, watchInferencePerDay } = await unitEconomics(db);
  const check = lines.find((l) => l.id === "check")!;
  const marginPerCheck = check.price - check.cost;
  const fixedPerDay = HOSTING_PER_DAY + watchInferencePerDay;
  const checksPerDay = marginPerCheck > 0n ? Math.ceil(Number(fixedPerDay) / Number(marginPerCheck)) : null;
  const top = Math.max(10, (checksPerDay ?? 50) * 2);
  const chart = Array.from({ length: 11 }, (_, i) => { const n = Math.round((top * i) / 10); return { checks_per_day: n, daily_profit_usd: Math.round((n * Number(marginPerCheck) - Number(fixedPerDay)) / 1e4) / 100 }; });
  return {
    chart, checks_per_day: checksPerDay, fixed_per_day_usd: Number(fixedPerDay) / 1e6, margin_per_check_usd: Number(marginPerCheck) / 1e6, check_price_usd: Number(check.price) / 1e6,
    components: { hosting_usd: Number(HOSTING_PER_DAY) / 1e6, watch_inference_24h_usd: Number(watchInferencePerDay) / 1e6 },
    assumptions: ["hosting = $5 Railway trial credit over 30 days [ASSUMED]", "HCS anchor ≈ $0.0008 [VERIFY]", "watch inference = measured last 24 h from payments_out"],
  };
}

export type Adaptation = { at: string; service: PriceId; from: string; to: string; cost: string; margin_before: number; margin_after: number; reason: string; hcs?: { topic: string; seq: number } };

/** Pure rule: the price a service should have given its measured cost (never below the target margin; bounded 0.5x–3x). */
export function targetPrice(id: PriceId, cost: bigint, current: bigint): bigint {
  const base = BASE_PRICES[id];
  const raw = Number(cost) / (1 - TARGET_MARGIN);
  let want = BigInt(Math.ceil(raw / Number(STEP))) * STEP;
  if (want < base / 2n) want = base / 2n;
  if (want > base * 3n) want = base * 3n;
  // never lower the price below the default just because cost dipped; and only raise when margin is actually below target
  if (want <= current) return current > base && want >= base ? want : current;
  return want;
}

export async function adaptPricing(db: Db, opts: { dryRun?: boolean } = {}): Promise<Adaptation | null> {
  const { lines } = await unitEconomics(db);
  const [log] = await db.select().from(kv).where(eq(kv.key, "adaptations"));
  const past = ((log?.value as { items?: Adaptation[] } | undefined)?.items) ?? [];
  // worst margin first; at most one change per run and one per service per 6 h
  for (const l of [...lines].sort((a, b) => a.margin - b.margin)) {
    if (l.margin >= TARGET_MARGIN) continue;
    if (past.some((a) => a.service === l.id && Date.now() - Date.parse(a.at) < 6 * 3600_000)) continue;
    const to = targetPrice(l.id, l.cost, l.price);
    if (to === l.price) continue;
    const a: Adaptation = { at: new Date().toISOString(), service: l.id, from: l.price.toString(), to: to.toString(), cost: l.cost.toString(), margin_before: round(l.margin), margin_after: round(Number(to - l.cost) / Number(to)), reason: `${l.id}: measured cost ${l.cost} µUSDC (${l.basis}) gives ${(l.margin * 100).toFixed(0)}% margin, below the ${(TARGET_MARGIN * 100).toFixed(0)}% target; price ${l.price} → ${to}` };
    if (opts.dryRun) return a;
    await db.insert(kv).values({ key: `price.${l.id}`, value: { amount: to.toString(), from: l.price.toString(), at: a.at, reason: a.reason } }).onConflictDoUpdate({ target: kv.key, set: { value: { amount: to.toString(), from: l.price.toString(), at: a.at, reason: a.reason } } });
    cache.delete(l.id);
    const reg = await readRegistry(db);
    const topic = reg.topics.books?.id;
    if (topic) {
      const desk = await asAgent("desk", db);
      try {
        const pub = await publish(desk.client, topic, new TextEncoder().encode(JSON.stringify({ v: 1, t: "price", x: { s: l.id, f: Number(l.price), to: Number(to), c: Number(l.cost), m: a.margin_after } })));
        a.hcs = { topic: pub.topicId, seq: pub.seq };
      } finally { desk.client.close(); }
    }
    await recordDecision(db, { agent: "desk", ruleVersion: RULE.price, inputs: { service: l.id, price: l.price.toString(), cost: l.cost.toString(), basis: l.basis, target_margin: TARGET_MARGIN }, options: { keep: l.price.toString(), raise: to.toString() }, choice: { service: l.id, from: a.from, to: a.to, margin_after: a.margin_after }, policy: { rule: "bounded 0.5x-3x of default, >= target margin, one change per service per 6 h", reason: a.reason }, hcsSeq: a.hcs?.seq });
    const items = [a, ...past].slice(0, 30);
    await db.insert(kv).values({ key: "adaptations", value: { items } }).onConflictDoUpdate({ target: kv.key, set: { value: { items } } });
    return a;
  }
  return null;
}
const round = (x: number) => Math.round(x * 1000) / 1000;
