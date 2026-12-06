import { describe, expect, it } from "vitest";
import { DEFAULT_CAPS } from "@bunker/core/policy";
import { planDca, DCA_DEFAULTS } from "../src/cfo/dca.ts";

const base = { px: 1.377, chainlink: 0.0492, prev: null, usableHbar: 3_000_000_000n, usdc: 19_000_000n, caps: DEFAULT_CAPS, state: null, now: Date.parse("2026-12-06T12:00:00Z"), minIntervalSec: 0 };

describe("smart DCA sizing", () => {
  it("L2 de-risks HBAR to USDC at base size when calm, and bigger when volatile", () => {
    const calm = planDca({ ...base, level: 2 });
    expect(calm).toMatchObject({ mode: "de-risk", action: "SWAP_HBAR_TO_USDC", skip: null });
    expect(calm.desired).toBe(DCA_DEFAULTS.baseHbar);
    const wild = planDca({ ...base, level: 2, prev: { lastPx: 1.377 * 1.1, lastSpread: 28 } });
    expect(wild.desired).toBeGreaterThan(calm.desired);
  });
  it("L0 accumulates USDC to HBAR, L1 at half size, shrinking with volatility; a tranche that cannot pay the 2.85 HBAR fee is skipped", () => {
    const l0 = planDca({ ...base, level: 0 }); const l1 = planDca({ ...base, level: 1 });
    expect(l0).toMatchObject({ mode: "accumulate", action: "SWAP_USDC_TO_HBAR", skip: null });
    expect(l1.desired).toBe(l0.desired / 2n);
    expect(l1.skip).toMatch(/fee/); // 1.5 USDC: the fee is over 5% of the tranche
    expect(planDca({ ...base, level: 0, prev: { lastPx: 1.377 * 1.05, lastSpread: 28 } }).desired).toBeLessThan(l0.desired);
  });
  it("L3 never trades; a dislocation pauses accumulation; pacing and the daily cap hold", () => {
    expect(planDca({ ...base, level: 3 }).skip).toMatch(/L3/);
    expect(planDca({ ...base, level: 0, prev: { lastPx: 1.0, lastSpread: 20 } }).skip).toMatch(/dislocation/);
    const t = base.now;
    expect(planDca({ ...base, level: 2, minIntervalSec: 3600, state: { lastAt: new Date(t - 600_000).toISOString() } }).skip).toMatch(/min ago/);
    expect(planDca({ ...base, level: 2, state: { day: "2026-12-06", count: 4 } }).skip).toMatch(/daily/);
  });
  it("respects tightened caps and skips a tranche whose fee is over 5% of its value", () => {
    const tight = { ...DEFAULT_CAPS, swapHbarMax: 10_000_000n };
    expect(planDca({ ...base, level: 2, caps: tight }).desired).toBe(10_000_000n);
    expect(planDca({ ...base, level: 2, caps: tight }).skip).toMatch(/fee/); // 0.1 HBAR is worth less than 20x the fee
  });
});
