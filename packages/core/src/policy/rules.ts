// CFO policy (P7.2, ARCH §9.1). Pure and deterministic: no I/O, no addresses. The CFO proposes an action and a percentage;
// this module decides whether it may run, clips the amount, and returns every check (shown on /decisions).
// Safety rule in code: an agent never names a destination. Outputs hold only enum actions, an asset enum and a bigint amount.

export const RULE_VERSION = "cfo-policy v1";

export const ACTIONS = ["HOLD", "SWAP_HBAR_TO_USDC", "SWAP_USDC_TO_HBAR", "DEPOSIT_BONZO", "WITHDRAW_BONZO", "REPAY_BONZO", "BORROW_BONZO", "SWEEP_TO_VAULT", "PROPOSE_VAULT_RELEASE"] as const;
export type Action = (typeof ACTIONS)[number];
export const ASSETS = ["HBAR", "USDC"] as const;
export type Asset = (typeof ASSETS)[number];
export type Level = 0 | 1 | 2 | 3;

/** Exits and de-risking, by level. L3: exits only. L2: no new risk. */
export const EXITS: readonly Action[] = ["HOLD", "WITHDRAW_BONZO", "REPAY_BONZO", "SWEEP_TO_VAULT", "PROPOSE_VAULT_RELEASE"];
export const NO_NEW_RISK: readonly Action[] = [...EXITS, "SWAP_HBAR_TO_USDC"];
const MOVES_MONEY = new Set<Action>(["SWAP_HBAR_TO_USDC", "SWAP_USDC_TO_HBAR", "DEPOSIT_BONZO", "WITHDRAW_BONZO", "REPAY_BONZO", "BORROW_BONZO", "SWEEP_TO_VAULT"]);

export const HF_SCALE = 10n ** 18n;
export type Caps = {
  /** Max share of the relevant balance one action may use (percent). */
  clipPct: number;
  swapHbarMax: bigint;      // tinybars
  swapUsdcMax: bigint;      // USDC micro
  depositUsdcMax: bigint;
  withdrawUsdcMax: bigint;
  repayUsdcMax: bigint;
  borrowUsdcMax: bigint;
  sweepUsdcMax: bigint;
  maxSlippageBps: number;   // rule: ≤ 100 (1%) against the pool's own quote
  hfFloor: bigint;          // 1e18 scale; 1.6 after any borrow
  hbarReserve: bigint;      // tinybars kept for fees
};
export const DEFAULT_CAPS: Caps = {
  clipPct: 25, swapHbarMax: 500_000_000n, swapUsdcMax: 5_000_000n, depositUsdcMax: 3_000_000n, withdrawUsdcMax: 3_000_000n,
  repayUsdcMax: 1_000_000n, borrowUsdcMax: 500_000n, sweepUsdcMax: 1_000_000n, maxSlippageBps: 100, hfFloor: (16n * HF_SCALE) / 10n, hbarReserve: 500_000_000n,
};

/** Tighten-only: an override can lower a cap or raise the HF floor, never the other way (the drill lane's L2 writes kv `cfo.caps`). */
export function mergeCaps(base: Caps, override: unknown): Caps {
  const o = (override && typeof override === "object" ? override : {}) as Record<string, unknown>;
  const big = (k: keyof Caps, lowerIsTighter: boolean): bigint => {
    const v = o[k]; if (v === undefined || v === null) return base[k] as bigint;
    let x: bigint; try { x = BigInt(v as string | number); } catch { return base[k] as bigint; }
    if (x < 0n) return base[k] as bigint;
    const b = base[k] as bigint; return lowerIsTighter ? (x < b ? x : b) : (x > b ? x : b);
  };
  const num = (k: "clipPct" | "maxSlippageBps"): number => { const v = Number(o[k]); return Number.isFinite(v) && v >= 0 ? Math.min(v, base[k]) : base[k]; };
  return {
    clipPct: num("clipPct"), swapHbarMax: big("swapHbarMax", true), swapUsdcMax: big("swapUsdcMax", true), depositUsdcMax: big("depositUsdcMax", true),
    withdrawUsdcMax: big("withdrawUsdcMax", true), repayUsdcMax: big("repayUsdcMax", true), borrowUsdcMax: big("borrowUsdcMax", true), sweepUsdcMax: big("sweepUsdcMax", true),
    maxSlippageBps: num("maxSlippageBps"), hfFloor: big("hfFloor", false), hbarReserve: big("hbarReserve", false),
  };
}

export type Check = { rule: string; ok: boolean; detail: string };
export type PolicyInput = {
  action: string;
  asset?: string;
  amountPct: number;
  level: number;
  balances: { hbar: bigint; usdc: bigint; bonzoUsdc?: bigint; debtUsdc?: bigint };
  caps?: Caps;
  /** Swaps: the pool's own QuoterV2 quote and the min-out the executor will use. */
  quote?: { expectedOut: bigint; minOut: bigint };
  /** Chainlink context (logged, never a veto). */
  context?: { chainlinkUsd?: number; poolUsdPerHbar?: number };
  /** Bonzo: result of simulating the call (eth_call) just before; a revert vetoes it. */
  simulation?: { ok: boolean; reason?: string };
  /** Borrow: health factor (1e18) the position would have after the borrow. */
  hfAfterBorrow?: bigint;
};
export type PolicyOutput = { allowed: boolean; action: Action; asset: Asset | null; amount: bigint; clipped: boolean; checks: Check[]; rule_version: string };

const isAction = (a: string): a is Action => (ACTIONS as readonly string[]).includes(a);
const isAsset = (a: string | undefined): a is Asset => (ASSETS as readonly string[]).includes(a ?? "");

/** Which balance and cap an action draws on. */
function basis(action: Action, caps: Caps, b: PolicyInput["balances"]): { asset: Asset; bal: bigint; cap: bigint } | null {
  switch (action) {
    case "SWAP_HBAR_TO_USDC": return { asset: "HBAR", bal: b.hbar > caps.hbarReserve ? b.hbar - caps.hbarReserve : 0n, cap: caps.swapHbarMax };
    case "SWAP_USDC_TO_HBAR": return { asset: "USDC", bal: b.usdc, cap: caps.swapUsdcMax };
    case "DEPOSIT_BONZO": return { asset: "USDC", bal: b.usdc, cap: caps.depositUsdcMax };
    case "WITHDRAW_BONZO": return { asset: "USDC", bal: b.bonzoUsdc ?? 0n, cap: caps.withdrawUsdcMax };
    case "REPAY_BONZO": return { asset: "USDC", bal: (b.debtUsdc ?? 0n) < b.usdc ? (b.debtUsdc ?? 0n) : b.usdc, cap: caps.repayUsdcMax };
    case "BORROW_BONZO": return { asset: "USDC", bal: caps.borrowUsdcMax, cap: caps.borrowUsdcMax };
    case "SWEEP_TO_VAULT": return { asset: "USDC", bal: b.usdc, cap: caps.sweepUsdcMax };
    default: return null;
  }
}

/** Health factor after borrowing `borrowBase` more, from Aave v2 account data (all in the same base currency). */
export function hfAfterBorrow(collateralBase: bigint, debtBase: bigint, liqThresholdBps: bigint, borrowBase: bigint): bigint {
  const debt = debtBase + borrowBase;
  if (debt === 0n) return (1n << 255n);
  return (collateralBase * liqThresholdBps * HF_SCALE) / (debt * 10_000n);
}

export function evaluate(i: PolicyInput): PolicyOutput {
  const caps = i.caps ?? DEFAULT_CAPS;
  const checks: Check[] = [];
  const ck = (rule: string, ok: boolean, detail: string) => { checks.push({ rule, ok, detail }); return ok; };
  const hold = (): PolicyOutput => ({ allowed: false, action: "HOLD", asset: null, amount: 0n, clipped: false, checks, rule_version: RULE_VERSION });

  if (!ck("action_known", isAction(i.action), isAction(i.action) ? `action ${i.action} is in the allowed set` : "action is not in the allowed set")) return hold();
  const action = i.action as Action;
  if (action === "HOLD") { ck("hold", true, "nothing to execute"); return { allowed: true, action, asset: null, amount: 0n, clipped: false, checks, rule_version: RULE_VERSION }; }

  const level = Math.min(3, Math.max(0, Math.trunc(Number.isFinite(i.level) ? i.level : 3)));
  const levelOk = level >= 3 ? EXITS.includes(action) : level === 2 ? NO_NEW_RISK.includes(action) : true;
  if (!ck("level_gate", levelOk, level >= 3 ? `L3: exits only; ${action} is ${EXITS.includes(action) ? "an exit" : "not an exit"}` : level === 2 ? `L2: no new risk; ${action} ${NO_NEW_RISK.includes(action) ? "reduces or keeps risk" : "adds risk"}` : `L${level}: all actions open`)) return hold();

  const b = basis(action, caps, i.balances);
  if (action === "PROPOSE_VAULT_RELEASE") { ck("proposal_only", true, "a proposal moves nothing; the human ceremony decides"); return { allowed: true, action, asset: null, amount: 0n, clipped: false, checks, rule_version: RULE_VERSION }; }
  if (!b) return hold();
  if (isAsset(i.asset) && !ck("asset_matches", i.asset === b.asset, `${action} uses ${b.asset}`)) return hold();

  const pct = Math.min(100, Math.max(0, Number.isFinite(i.amountPct) ? i.amountPct : 0));
  const byPct = (b.bal * BigInt(Math.floor(Math.min(pct, caps.clipPct) * 100))) / 10_000n;
  const amount = byPct < b.cap ? byPct : b.cap;
  const clipped = pct > caps.clipPct || byPct > b.cap;
  ck("clip", amount <= b.cap && amount <= b.bal, `amount ${amount} ≤ cap ${b.cap} and ≤ ${caps.clipPct}% of the usable balance ${b.bal}${clipped ? " (clipped)" : ""}`);
  if (!ck("amount_positive", amount > 0n, amount > 0n ? "amount above zero" : "usable balance or requested share is zero")) return hold();

  if (action === "SWAP_HBAR_TO_USDC" || action === "SWAP_USDC_TO_HBAR") {
    const q = i.quote;
    if (!ck("quote_present", !!q && q.expectedOut > 0n, q ? "pool quote present" : "no QuoterV2 quote")) return hold();
    const bps = q!.expectedOut > 0n ? Number(((q!.expectedOut - q!.minOut) * 10_000n) / q!.expectedOut) : 10_000;
    if (!ck("slippage", q!.minOut <= q!.expectedOut && bps <= caps.maxSlippageBps, `min-out is ${bps} bps below the pool's own quote (limit ${caps.maxSlippageBps})`)) return hold();
    const c = i.context;
    if (c?.chainlinkUsd && c.poolUsdPerHbar) ck("chainlink_deviation", true, `pool ${(c.poolUsdPerHbar / c.chainlinkUsd).toFixed(1)}x Chainlink; context only, never a veto`);
  }
  if (["DEPOSIT_BONZO", "WITHDRAW_BONZO", "REPAY_BONZO", "BORROW_BONZO"].includes(action)) {
    const s = i.simulation;
    if (!ck("bonzo_simulation", !!s && s.ok, s ? (s.ok ? "eth_call simulation succeeds" : `eth_call simulation reverts: ${s.reason ?? "unknown"}`) : "no simulation")) return hold();
  }
  if (action === "BORROW_BONZO") {
    const hf = i.hfAfterBorrow;
    if (!ck("health_factor", hf !== undefined && hf >= caps.hfFloor, hf === undefined ? "health factor after the borrow unknown" : `HF after borrow ${Number(hf) / 1e18 > 1e6 ? "∞" : (Number(hf) / 1e18).toFixed(2)} ≥ floor ${Number(caps.hfFloor) / 1e18}`)) return hold();
  }
  void MOVES_MONEY;
  return { allowed: true, action, asset: b.asset, amount, clipped, checks, rule_version: RULE_VERSION };
}
