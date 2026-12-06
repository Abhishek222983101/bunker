// CFO pure logic (offline): menu, naive rule, rejected alternatives, liquidation guard trigger, tighten-only caps.
import { describe, expect, it } from "vitest";
import { buildOptions, liquidationTrigger, naiveRule, rejectedOf } from "../src/cfo/options.ts";
import type { Snapshot } from "../src/cfo/snapshot.ts";

const snap = (over: Partial<Snapshot["bonzo"]> = {}): Snapshot => ({
  at: "t", accountId: "0.0.1", evm: "0x00", level: null, balances: { hbar: 2_000_000_000n, usdcDefi: 5_000_000n, usdcRevenue: 0n }, chainlink: null,
  pool: { quote1Hbar: 1_378_000n, usdPerHbar: 1.378, at: "t", gasEstimate: 1n },
  bonzo: { reserves: 6, usdcSupplyApyPct: 0, usdcBorrowApyPct: 0, hf: null, collateralBase: 0n, debtBase: 0n, liqThresholdBps: 0n, usdcDeposited: 0n, usdcDebt: 0n, depositSim: { ok: false, reason: "CALLER_NOT_AUTHORIZED" }, ...over },
  burn24hMicro: 0n, odds: null, inputs: [],
});

describe("cfo logic", () => {
  it("L3 menu only allows exits; Bonzo deposit is vetoed by its simulation", () => {
    const o = buildOptions(snap(), 3);
    expect(o.filter((x) => x.policy.allowed).map((x) => x.action).sort()).toEqual(["HOLD", "PROPOSE_VAULT_RELEASE", "SWEEP_TO_VAULT"].sort());
    expect(buildOptions(snap(), 0).find((x) => x.action === "DEPOSIT_BONZO")!.policy.checks.some((c) => c.rule === "bonzo_simulation" && !c.ok)).toBe(true);
  });
  it("rejected alternatives carry a reason each", () => {
    const o = buildOptions(snap(), 2);
    const r = rejectedOf(o, "SWAP_HBAR_TO_USDC");
    expect(r).toHaveLength(o.length - 1); expect(r.every((x) => x.reason.length > 5)).toBe(true);
  });
  it("naive rule and liquidation guard", () => {
    expect(naiveRule(0, snap())).toBe("HOLD"); expect(naiveRule(2, snap())).toBe("SWAP_HBAR_TO_USDC"); expect(naiveRule(3, snap())).toBe("PROPOSE_VAULT_RELEASE");
    expect(naiveRule(0, snap({ usdcDebt: 200_000n, hf: 1.2 }))).toBe("REPAY_BONZO");
    expect(liquidationTrigger(200_000n, 1.5, 0)).toBe(true); expect(liquidationTrigger(200_000n, 2.5, 0)).toBe(false);
    expect(liquidationTrigger(200_000n, 2.5, 2)).toBe(true); expect(liquidationTrigger(0n, null, 3)).toBe(false);
  });
});
