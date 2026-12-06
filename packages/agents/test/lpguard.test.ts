import { describe, expect, it } from "vitest";
import { lpTrigger } from "../src/cfo/lpguard.ts";

describe("LP range guard trigger", () => {
  const [lo, hi] = [42720, 42900];
  it("holds in the middle, exits near an edge, out of range, and at L3", () => {
    expect(lpTrigger(42810, lo, hi, 0)).toMatchObject({ exit: false, inRange: true });
    expect(lpTrigger(42730, lo, hi, 0)).toMatchObject({ exit: true, trigger: "near_edge" }); // 10 ticks from the lower edge, buffer 60
    expect(lpTrigger(42900, lo, hi, 1)).toMatchObject({ exit: true, trigger: "out_of_range", inRange: false }); // upper edge is exclusive
    expect(lpTrigger(42500, lo, hi, 0)).toMatchObject({ exit: true, trigger: "out_of_range" });
    expect(lpTrigger(42810, lo, hi, 3)).toMatchObject({ exit: true, trigger: "threat_L3" });
  });
  it("widens the buffer at L2 (40% of the width instead of 20%)", () => {
    expect(lpTrigger(42785, lo, hi, 0).exit).toBe(false); // 65 ticks from the lower edge, buffer max(60, 36) = 60
    expect(lpTrigger(42785, lo, hi, 2)).toMatchObject({ exit: true, trigger: "near_edge", bufferTicks: 72 }); // buffer 40% of 180 = 72
  });
});
