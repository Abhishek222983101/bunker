// CFO policy properties (P7.2). fast-check is not installed, so each property is a plain seeded loop (1,000 runs).
import { describe, expect, it } from "vitest";
import { ACTIONS, DEFAULT_CAPS, EXITS, evaluate, hfAfterBorrow, mergeCaps, type PolicyInput } from "../src/policy/index.ts";

let seed = 123456789;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]!;
const big = (max: number) => BigInt(Math.floor(rnd() * max));
const junk = () => pick(["0x" + "ab".repeat(20), "0.0.1234567", "attacker.eth", "HOLD", "SWAP_HBAR_TO_USDC", "'; drop", ""]);

function input(): PolicyInput {
  const expectedOut = 1_000_000n + big(5_000_000);
  return {
    action: rnd() < 0.8 ? pick(ACTIONS) : junk(), asset: rnd() < 0.5 ? pick(["HBAR", "USDC", junk()]) : undefined,
    amountPct: rnd() < 0.2 ? rnd() * 1000 - 100 : rnd() * 100, level: Math.floor(rnd() * 5) - 1,
    balances: { hbar: big(5e10), usdc: big(2e7), bonzoUsdc: big(2e7), debtUsdc: big(1e6) },
    quote: { expectedOut, minOut: expectedOut - (expectedOut * big(300)) / 10_000n },
    simulation: { ok: rnd() < 0.7 }, hfAfterBorrow: BigInt(Math.floor(rnd() * 3e18)),
  };
}
const runs = Array.from({ length: 1000 }, () => input());

describe("cfo policy properties", () => {
  it("(1) no output names an address or account id", () => {
    for (const i of runs) {
      const o = evaluate(i);
      const s = JSON.stringify(o, (_k, v) => (typeof v === "bigint" ? v.toString() : v));
      expect(s).not.toMatch(/0x[0-9a-fA-F]{8,}/); expect(s).not.toMatch(/\b0\.0\.\d+/); expect(s).not.toMatch(/\.eth/);
      expect(Object.keys(o).sort()).toEqual(["action", "allowed", "amount", "asset", "checks", "clipped", "rule_version"]);
    }
  });
  it("(2) amount never exceeds the cap or the clip share", () => {
    for (const i of runs) {
      const o = evaluate(i); if (!o.allowed) continue;
      const cap = { SWAP_HBAR_TO_USDC: DEFAULT_CAPS.swapHbarMax, SWAP_USDC_TO_HBAR: DEFAULT_CAPS.swapUsdcMax, DEPOSIT_BONZO: DEFAULT_CAPS.depositUsdcMax, WITHDRAW_BONZO: DEFAULT_CAPS.withdrawUsdcMax, REPAY_BONZO: DEFAULT_CAPS.repayUsdcMax, BORROW_BONZO: DEFAULT_CAPS.borrowUsdcMax, SWEEP_TO_VAULT: DEFAULT_CAPS.sweepUsdcMax }[o.action as string];
      if (cap !== undefined) expect(o.amount <= cap).toBe(true); else expect(o.amount).toBe(0n);
    }
  });
  it("(3) at L3 only exits run", () => {
    for (const i of runs) { const o = evaluate({ ...i, level: 3 }); if (o.allowed) expect(EXITS).toContain(o.action); }
  });
  it("(4) a borrow never leaves HF under 1.6", () => {
    let borrows = 0;
    for (const i of runs) {
      const o = evaluate({ ...i, action: "BORROW_BONZO", level: 0, simulation: { ok: true } });
      if (o.allowed) { borrows++; expect(i.hfAfterBorrow! >= DEFAULT_CAPS.hfFloor).toBe(true); }
    }
    expect(borrows).toBeGreaterThan(50);
    expect(hfAfterBorrow(2_000_000n, 0n, 8000n, 500_000n) >= DEFAULT_CAPS.hfFloor).toBe(true);
    expect(hfAfterBorrow(1_000_000n, 0n, 8000n, 700_000n) < DEFAULT_CAPS.hfFloor).toBe(true);
  });
  it("(5) an allowed swap has slippage ≤ 1% against the pool's own quote", () => {
    let swaps = 0;
    for (const i of runs) {
      const o = evaluate({ ...i, action: pick(["SWAP_HBAR_TO_USDC", "SWAP_USDC_TO_HBAR"]), level: 0 });
      if (o.allowed) { swaps++; const q = i.quote!; expect(((q.expectedOut - q.minOut) * 10_000n) / q.expectedOut <= 100n).toBe(true); }
    }
    expect(swaps).toBeGreaterThan(50);
  });
  it("Chainlink deviation is logged, never a veto", () => {
    const o = evaluate({ ...runs[0]!, action: "SWAP_HBAR_TO_USDC", asset: "HBAR", amountPct: 10, level: 0, balances: { hbar: 5_000_000_000n, usdc: 0n }, quote: { expectedOut: 1_000_000n, minOut: 995_000n }, context: { chainlinkUsd: 0.05, poolUsdPerHbar: 1.4 } });
    expect(o.allowed).toBe(true); expect(o.checks.find((c) => c.rule === "chainlink_deviation")?.ok).toBe(true);
  });
  it("caps can only be tightened by an override (kv cfo.caps)", () => {
    const c = mergeCaps(DEFAULT_CAPS, { swapHbarMax: "100000000", swapUsdcMax: "999999999999", hfFloor: "1000000000000000000", clipPct: 10 });
    expect(c.swapHbarMax).toBe(100_000_000n); expect(c.swapUsdcMax).toBe(DEFAULT_CAPS.swapUsdcMax); expect(c.hfFloor).toBe(DEFAULT_CAPS.hfFloor); expect(c.clipPct).toBe(10);
    expect(mergeCaps(DEFAULT_CAPS, { hfFloor: "2000000000000000000" }).hfFloor).toBe(2n * 10n ** 18n);
  });
});
