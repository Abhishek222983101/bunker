// The CFO's decision menu: a deterministic expected-value model (USD, 24 h horizon), the naive rule to beat, and the
// rejected-alternatives list. Every number is a labelled [ASSUMED] model input, shown with the decision.
import { evaluate, DEFAULT_CAPS, type Action, type Caps, type PolicyOutput } from "@bunker/core/policy";
import type { Snapshot } from "./snapshot.ts";

export const RISK_PRIOR = [0.02, 0.05, 0.12, 0.3] as const; // P(adverse HBAR/protocol move within 24 h) by level [ASSUMED]
export const DRAWDOWN = 0.3;                                  // size of that move [ASSUMED]
export const FEE_USD = 0.03;                                  // one contract call, in USD at the pool price [ASSUMED]
export const SLIPPAGE_EXPECTED = 0.003;
export const DEFAULT_PCT = 25;

export type Option = { action: Action; expected_value: number; why: string; amount: bigint; policy: PolicyOutput };

const usd = (micro: bigint) => Number(micro) / 1e6;
const r6 = (n: number) => Math.round(n * 1e6) / 1e6;

export function buildOptions(s: Snapshot, level: number, caps: Caps = DEFAULT_CAPS): Option[] {
  const p = RISK_PRIOR[Math.min(3, Math.max(0, level))]!;
  const px = s.pool?.usdPerHbar ?? 0;
  const bal = { hbar: s.balances.hbar, usdc: s.balances.usdcDefi, bonzoUsdc: s.bonzo.usdcDeposited, debtUsdc: s.bonzo.usdcDebt };
  const mk = (action: Action, ev: (amount: bigint) => { v: number; why: string }): Option => {
    const exp = s.pool ? { expectedOut: s.pool.quote1Hbar, minOut: s.pool.quote1Hbar - (s.pool.quote1Hbar * 50n) / 10_000n } : undefined;
    const policy = evaluate({
      action, amountPct: DEFAULT_PCT, level, balances: bal, caps, quote: exp, simulation: s.bonzo.depositSim,
      context: { chainlinkUsd: s.chainlink?.value, poolUsdPerHbar: px },
    });
    const amount = policy.amount;
    const { v, why } = ev(amount);
    return { action, expected_value: r6(v), why, amount, policy };
  };
  const hbarAmt = (a: bigint) => Number(a) / 1e8;
  const apy = (s.bonzo.usdcSupplyApyPct ?? 0) / 100;
  const borrowApy = (s.bonzo.usdcBorrowApyPct ?? 0) / 100;
  const hfLow = s.bonzo.hf !== null && s.bonzo.hf < 2;
  const total = usd(bal.usdc) + (hbarAmt(bal.hbar) * px);
  return [
    { action: "HOLD", expected_value: 0, why: "baseline: no fee, no change in exposure", amount: 0n, policy: evaluate({ action: "HOLD", amountPct: 0, level, balances: bal, caps }) },
    mk("SWAP_HBAR_TO_USDC", (a) => { const out = hbarAmt(a) * px; return { v: out * p * DRAWDOWN - FEE_USD - out * SLIPPAGE_EXPECTED, why: `sells ${hbarAmt(a).toFixed(2)} HBAR into ~$${out.toFixed(2)} USDC; removes that exposure (risk ${(p * 100).toFixed(0)}% x ${DRAWDOWN * 100}% drawdown) minus fee and slippage` }; }),
    mk("SWAP_USDC_TO_HBAR", (a) => { const u = usd(a); return { v: -u * p * DRAWDOWN - FEE_USD, why: `adds $${u.toFixed(2)} of HBAR exposure at risk ${(p * 100).toFixed(0)}%; pays the fee` }; }),
    mk("DEPOSIT_BONZO", (a) => { const u = usd(a); return { v: u * apy / 365 - FEE_USD - (level >= 1 ? u * p * 0.1 : 0), why: `earns ~${(apy * 100).toFixed(2)}% APY on $${u.toFixed(2)} for a day, minus fee and protocol risk` }; }),
    mk("WITHDRAW_BONZO", (a) => { const u = usd(a); return { v: u * p * 0.1 - FEE_USD, why: `takes $${u.toFixed(2)} out of Bonzo; avoids protocol risk (${(p * 10).toFixed(1)}%), pays the fee` }; }),
    mk("REPAY_BONZO", (a) => { const u = usd(a); return { v: u * borrowApy / 365 + (hfLow ? u * 0.05 : 0) - FEE_USD, why: `repays $${u.toFixed(2)} of debt; saves interest${hfLow ? " and lowers liquidation risk (HF under 2)" : ""}` }; }),
    mk("SWEEP_TO_VAULT", (a) => { const u = usd(a); return { v: u * p * DRAWDOWN * 0.5 - FEE_USD, why: `moves $${u.toFixed(2)} USDC to the committed vault (an exit); halves the loss on that slice` }; }),
    { action: "PROPOSE_VAULT_RELEASE", expected_value: r6(total * p * DRAWDOWN * 0.25), why: "asks guard to start the human exit ceremony; moves nothing by itself", amount: 0n, policy: evaluate({ action: "PROPOSE_VAULT_RELEASE", amountPct: 0, level, balances: bal, caps }) },
  ];
}

/** The rule a human would write on a napkin: calm = hold; L2 = sell some HBAR; L3 = ask for the exit; debt under HF 1.6 = repay. */
export function naiveRule(level: number, s: Snapshot): Action {
  if (s.bonzo.usdcDebt > 0n && (s.bonzo.hf ?? 99) < 1.6) return "REPAY_BONZO";
  if (level >= 3) return "PROPOSE_VAULT_RELEASE";
  if (level === 2) return "SWAP_HBAR_TO_USDC";
  return "HOLD";
}

/** Liquidation guard trigger (P7.7): debt exists and HF under 1.6, or the level is L2+. */
export const liquidationTrigger = (debtMicro: bigint, hf: number | null, level: number) => debtMicro > 0n && ((hf !== null && hf < 1.6) || level >= 2);

/** Rejected alternatives: everything not chosen, with the reason (policy veto, level gate, or lower EV). */
export function rejectedOf(options: Option[], chosen: Action): { action: string; reason: string }[] {
  const best = options.find((o) => o.action === chosen);
  return options.filter((o) => o.action !== chosen).map((o) => {
    const bad = o.policy.checks.find((c) => !c.ok);
    if (bad) return { action: o.action, reason: `policy ${bad.rule}: ${bad.detail}` };
    return { action: o.action, reason: `expected value $${o.expected_value} is ${best && o.expected_value < best.expected_value ? "below" : "not above"} the chosen option ($${best?.expected_value ?? 0})` };
  });
}
