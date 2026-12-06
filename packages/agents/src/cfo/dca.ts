// SDA-H3 Smart DCA: a policy-capped recurring swap whose size follows the threat level and the pool/oracle spread.
//   L0 accumulate (USDC -> HBAR, full size), L1 accumulate at half size, L2 de-risk (HBAR -> USDC), L3 nothing (exits only).
//   Size = base x level factor x volatility factor. Volatility = the larger of the pool price move and the pool-vs-Chainlink
//   spread drift since the previous tranche (QuoterV2 vs Chainlink). A dislocation above 25% pauses an accumulate tranche.
// Deterministic (no paid LLM call). Every tranche is a `decisions` row + a PQ-signed envelope on HCS, kind `cfo.dca`.
// Execution reuses executeAction (core/policy re-check, fresh QuoterV2 quote, 0.5% min-out, rule limit 1%).
import { eq } from "drizzle-orm";
import { kv, type Db } from "@bunker/db";
import type { AgentHandle } from "@bunker/hedera";
import { DEFAULT_CAPS, mergeCaps, RULE_VERSION, type Caps } from "@bunker/core/policy";
import { takeSnapshot } from "./snapshot.ts";
import { DRAWDOWN, FEE_USD, RISK_PRIOR, SLIPPAGE_EXPECTED } from "./options.ts";
import { executeAction } from "./execute.ts";
import { newId, recordDecision, type DecisionRecord } from "./record.ts";

export const DCA_DEFAULTS = { baseHbar: 50_000_000n, baseUsdc: 3_000_000n, minIntervalSec: 12 * 3600, perDay: 2, pauseDislocation: 0.25, feeHbarEst: { sell: 0.34, buy: 2.85 }, maxFeeShare: 0.05 } as const; // [OBSERVED 6 Dec] HBAR to USDC swap 0.34 HBAR; USDC to HBAR = approve 1.26 + swap 1.58. Skip a tranche whose fee is over 5% of its value
export type DcaState = { lastAt?: string; lastPx?: number; lastSpread?: number | null; day?: string; count?: number };
export type DcaPlan = {
  skip: string | null; mode: "de-risk" | "accumulate" | null; action: "SWAP_HBAR_TO_USDC" | "SWAP_USDC_TO_HBAR" | null; amountPct: number; desired: bigint;
  levelFactor: number; volFactor: number; vol: number; spreadX: number | null; priceMove: number; spreadDrift: number;
};

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** Pure sizing rule (unit-tested). `usableHbar`/`usdc` are the balances the swap may draw on after the HBAR fee reserve. */
export function planDca(i: {
  level: number; px: number | null; chainlink: number | null; prev: DcaState | null; usableHbar: bigint; usdc: bigint; caps: Caps;
  state: DcaState | null; now: number; minIntervalSec?: number; perDay?: number;
}): DcaPlan {
  const spreadX = i.px && i.chainlink ? i.px / i.chainlink : null;
  const priceMove = i.px && i.prev?.lastPx ? Math.abs(i.px / i.prev.lastPx - 1) : 0;
  const spreadDrift = spreadX && i.prev?.lastSpread ? Math.abs(spreadX / i.prev.lastSpread - 1) : 0;
  const vol = Math.max(priceMove, spreadDrift);
  const base: DcaPlan = { skip: null, mode: null, action: null, amountPct: 0, desired: 0n, levelFactor: 0, volFactor: 1, vol, spreadX, priceMove, spreadDrift };
  const st = i.state ?? {};
  const perDay = Math.min(i.perDay ?? DCA_DEFAULTS.perDay, DCA_DEFAULTS.perDay);
  const minInt = Math.max(i.minIntervalSec ?? DCA_DEFAULTS.minIntervalSec, 0);
  const today = new Date(i.now).toISOString().slice(0, 10);
  if (!i.px) return { ...base, skip: "no pool quote" };
  if (st.lastAt && (i.now - Date.parse(st.lastAt)) / 1000 < minInt) return { ...base, skip: `last tranche ${Math.round((i.now - Date.parse(st.lastAt)) / 60000)} min ago (< ${Math.round(minInt / 60)} min)` };
  if (st.day === today && (st.count ?? 0) >= perDay) return { ...base, skip: `daily tranche cap ${perDay} reached` };
  if (i.level >= 3) return { ...base, skip: "L3: exits only, no DCA" };
  const feeUsd = (hbar: number) => (i.chainlink ? hbar * i.chainlink : null); // fee valued at Chainlink (context price)
  const feeTooHigh = (notionalUsd: number, hbarFee: number) => { const f = feeUsd(hbarFee); return f !== null && notionalUsd > 0 && f / notionalUsd > DCA_DEFAULTS.maxFeeShare; };
  if (i.level === 2) {
    const volFactor = 1 + Math.min(1, vol * 20); // de-risk faster when the market moves
    const desired = BigInt(Math.round(Number(DCA_DEFAULTS.baseHbar) * volFactor));
    const cap = i.caps.swapHbarMax;
    const d = desired < cap ? desired : cap;
    const pct = i.usableHbar > 0n ? Math.ceil(Number((d * 10_000n) / i.usableHbar) ) / 100 : 0;
    const fee = feeTooHigh((Number(d) / 1e8) * (i.px ?? 0), DCA_DEFAULTS.feeHbarEst.sell);
    return { ...base, mode: "de-risk", action: "SWAP_HBAR_TO_USDC", levelFactor: 1, volFactor, desired: d, amountPct: Math.min(pct, i.caps.clipPct), skip: i.usableHbar <= 0n ? "no usable HBAR above the fee reserve" : fee ? "network fee over 5% of the tranche value; skipped to save the fee" : null };
  }
  if (vol > DCA_DEFAULTS.pauseDislocation) return { ...base, skip: `pool/oracle dislocation moving ${(vol * 100).toFixed(0)}% since the last tranche; accumulate paused` };
  const levelFactor = i.level === 0 ? 1 : 0.5;
  const volFactor = 1 / (1 + Math.min(3, vol * 20)); // buy less when the market moves
  const desired = BigInt(Math.round(Number(DCA_DEFAULTS.baseUsdc) * levelFactor * volFactor));
  const d = desired < i.caps.swapUsdcMax ? desired : i.caps.swapUsdcMax;
  const pct = i.usdc > 0n ? Math.ceil(Number((d * 10_000n) / i.usdc)) / 100 : 0;
  return { ...base, mode: "accumulate", action: "SWAP_USDC_TO_HBAR", levelFactor, volFactor, desired: d, amountPct: Math.min(pct, i.caps.clipPct), skip: i.usdc <= 0n ? "no USDC (5449) to deploy" : feeTooHigh(Number(d) / 1e6, DCA_DEFAULTS.feeHbarEst.buy) ? "network fee over 5% of the tranche value; skipped to save the fee" : null };
}

/** kv `cfo.caps` merged tighten-only, plus the DCA pacing keys (`dcaPerDay` lower wins, `dcaMinIntervalSec` higher wins). */
export async function loadDcaConfig(db: Db): Promise<{ caps: Caps; perDay: number; minIntervalSec: number; overridden: boolean }> {
  const [row] = await db.select().from(kv).where(eq(kv.key, "cfo.caps"));
  const o = (row?.value ?? {}) as { dcaPerDay?: number; dcaMinIntervalSec?: number };
  const perDay = Number.isFinite(Number(o.dcaPerDay)) && o.dcaPerDay !== undefined ? Math.min(Number(o.dcaPerDay), DCA_DEFAULTS.perDay) : DCA_DEFAULTS.perDay;
  const minIntervalSec = Number.isFinite(Number(o.dcaMinIntervalSec)) && o.dcaMinIntervalSec !== undefined ? Math.max(Number(o.dcaMinIntervalSec), DCA_DEFAULTS.minIntervalSec) : DCA_DEFAULTS.minIntervalSec;
  return { caps: mergeCaps(DEFAULT_CAPS, row?.value), perDay, minIntervalSec, overridden: !!row };
}

export type DcaResult = { skipped: string | null; decisionId?: string; plan: DcaPlan; hcs?: { topic: string; seq: number; url: string }; txs?: { label: string; url: string }[]; error?: string | null };

/** One tranche. `o.minIntervalSec` is honoured only for a human-run trigger (`manual:`), so the timer can never loosen pacing. */
export async function runDcaTranche(db: Db, cfo: AgentHandle, o: { trigger: string; drill?: boolean; levelOverride?: number; minIntervalSec?: number; runId?: string }): Promise<DcaResult> {
  const cfg = await loadDcaConfig(db);
  const snap = await takeSnapshot(db, { drillLevel: !!o.drill });
  const level = typeof o.levelOverride === "number" ? o.levelOverride : snap.level?.level ?? 3;
  const levelSource = typeof o.levelOverride === "number" ? "drill:override (no drill message on HCS)" : snap.level ? `HCS ${snap.level.topic} seq ${snap.level.seq}` : "unreadable; failing safe to L3";
  const key = o.drill ? "dca.state.drill" : "dca.state"; // drill tranches keep their own pacing and price memory
  const [row] = await db.select().from(kv).where(eq(kv.key, key));
  const state = (row?.value ?? null) as DcaState | null;
  const now = Date.now();
  const usable = snap.balances.hbar > cfg.caps.hbarReserve ? snap.balances.hbar - cfg.caps.hbarReserve : 0n;
  const minIntervalSec = o.trigger.startsWith("manual:") && typeof o.minIntervalSec === "number" ? o.minIntervalSec : cfg.minIntervalSec;
  const plan = planDca({ level, px: snap.pool?.usdPerHbar ?? null, chainlink: snap.chainlink?.value ?? null, prev: state, usableHbar: usable, usdc: snap.balances.usdcDefi, caps: cfg.caps, state, now, minIntervalSec, perDay: cfg.perDay });
  if (plan.skip || !plan.action) return { skipped: plan.skip ?? "no action", plan };

  const out = await executeAction(db, cfo, { action: plan.action, asset: plan.action === "SWAP_HBAR_TO_USDC" ? "HBAR" : "USDC", amountPct: plan.amountPct, level, caps: cfg.caps, drillLevel: !!o.drill });
  const pol = out.policy;
  const px = snap.pool?.usdPerHbar ?? 0;
  const p = RISK_PRIOR[Math.min(3, Math.max(0, level))]!;
  const amountUsd = plan.action === "SWAP_HBAR_TO_USDC" ? (Number(pol.amount) / 1e8) * px : Number(pol.amount) / 1e6;
  const ev = plan.action === "SWAP_HBAR_TO_USDC" ? amountUsd * p * DRAWDOWN - FEE_USD - amountUsd * SLIPPAGE_EXPECTED : -amountUsd * p * DRAWDOWN * 0.1 - FEE_USD - amountUsd * SLIPPAGE_EXPECTED;
  const other = plan.action === "SWAP_HBAR_TO_USDC" ? "SWAP_USDC_TO_HBAR" : "SWAP_HBAR_TO_USDC";
  const size = plan.action === "SWAP_HBAR_TO_USDC" ? `${Number(pol.amount) / 1e8} HBAR` : `${Number(pol.amount) / 1e6} USDC`;
  const why = `DCA ${plan.mode} at L${level}: base x level ${plan.levelFactor} x volatility ${plan.volFactor.toFixed(2)} (pool move ${(plan.priceMove * 100).toFixed(1)}%, spread drift ${(plan.spreadDrift * 100).toFixed(1)}%; pool ${plan.spreadX ? plan.spreadX.toFixed(1) + "x" : "n/a"} Chainlink)`;
  const rec: DecisionRecord = {
    id: newId(), at: new Date().toISOString(), agent: "cfo", kind: "cfo.dca", trigger: o.trigger,
    inputs: [
      ...snap.inputs,
      { name: "dca_pool_move_since_last", value: Number(plan.priceMove.toFixed(4)), source: "QuoterV2 vs previous tranche (kv dca.state)", at: snap.at },
      { name: "dca_spread_vs_chainlink", value: plan.spreadX ? Number(plan.spreadX.toFixed(2)) : null, source: "QuoterV2 / Chainlink HBAR/USD", at: snap.at },
      { name: "dca_spread_drift", value: Number(plan.spreadDrift.toFixed(4)), source: "change of that spread since the previous tranche", at: snap.at },
    ],
    options: [
      { action: plan.action, expected_value: Math.round(ev * 1e6) / 1e6, why },
      { action: "HOLD", expected_value: 0, why: "baseline: skip this tranche" },
    ],
    rejected: [{ action: other, reason: plan.mode === "de-risk" ? "L2: no new risk (policy level_gate)" : "L0/L1 accumulates; selling is not this strategy's direction" }, { action: "HOLD", reason: `tranche is within caps (daily ${cfg.perDay}, every ${Math.round(minIntervalSec / 60)} min min)` }],
    choice: { action: pol.allowed ? pol.action : "HOLD", ...(pol.amount > 0n ? { amount: pol.amount.toString(), asset: pol.asset ?? undefined } : {}) },
    reasons: [why, `size ${size} (tranche base ${plan.action === "SWAP_HBAR_TO_USDC" ? "0.5 HBAR" : "3 USDC"}, clipped by caps)`],
    expected_effect: `${plan.mode === "de-risk" ? "sells" : "buys"} ${size} in one slice at <= ${cfg.caps.maxSlippageBps / 100}% slippage (min-out 0.5% under the QuoterV2 quote); EV is a labelled model [ASSUMED]`,
    confidence: 0.7, policy: { rule_version: RULE_VERSION, checks: pol.checks },
    naive_rule: { choice: "fixed-size tranche every interval", differs: false }, prompt_sha256: null, model: null, llm_payment_tx: null,
    expected: { value_usd: Math.round(ev * 1e6) / 1e6, out_micro: out.quote?.expectedOut, amount_in: out.quote?.amountIn },
    txs: out.txs, error: out.error, drill: !!o.drill || /drill/.test(levelSource),
  };
  const hcs = await recordDecision(db, cfo, rec, { runId: o.runId });
  const day = new Date(now).toISOString().slice(0, 10);
  const next: DcaState = { lastAt: rec.at, lastPx: px, lastSpread: plan.spreadX, day, count: (state?.day === day ? state.count ?? 0 : 0) + 1 };
  await db.insert(kv).values({ key, value: next }).onConflictDoUpdate({ target: kv.key, set: { value: next } });
  return { skipped: null, decisionId: rec.id, plan, hcs, txs: out.txs, error: out.error ?? null };
}
