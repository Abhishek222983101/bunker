import { describe, expect, it } from "vitest";
import { operating, classifyFee, totals } from "../src/books/index.ts";

const row = (category: string, amount: bigint, asset: string, extra: Record<string, unknown> = {}) => ({ category, direction: category.startsWith("cost") ? "out" : "in", asset, amount, counterparty: null, consensusTs: "1796534800.0", account: "a", ...extra });
const ctx = { classOf: (cp: string | null) => (cp === "out" ? "outside" : "ours") as "outside" | "ours", booksOpenAt: "1796533772.0", usdPerHbar: 0.05 };

describe("operating P&L", () => {
  it("classifies fee types and keeps unknown types as recurring (against profit)", () => {
    expect(classifyFee("CONSENSUSSUBMITMESSAGE")).toBe("recurring.hcs_anchor");
    expect(classifyFee("CRYPTOCREATEACCOUNT")).toBe("excluded.setup");
    expect(classifyFee("SCHEDULECREATE")).toBe("excluded.drill");
    expect(classifyFee("CONTRACTCALL")).toBe("excluded.treasury");
    expect(classifyFee("SOMETHINGNEW")).toBe("recurring.other_network");
    expect(classifyFee(undefined)).toBe("recurring.other_network");
  });
  it("excludes only labelled one-offs, drills and treasury; totals stay unchanged", () => {
    const rows = [
      row("revenue", 10_000n, "0.0.429274", { counterparty: "out" }), row("revenue", 10_000n, "0.0.429274", { counterparty: "us" }),
      row("cost.inference", 3_000n, "0.0.429274", { txId: "i1" }), row("cost.inference", 3_000n, "0.0.429274", { txId: "i2" }),
      row("cost.network", 100_000_000n, "HBAR:fee", { txId: "n1" }), row("cost.network", 200_000n, "HBAR:fee", { txId: "n2" }), row("cost.network", 300_000_000n, "HBAR:fee", { txId: "n3" }),
    ];
    const names = { n1: "CRYPTOCREATEACCOUNT", n2: "CONSENSUSSUBMITMESSAGE", n3: "CONTRACTCALL" };
    const o = operating(rows, { ...ctx, names, drillInferenceTx: new Set(["i2"]) });
    expect(o.costs).toMatchObject({ inference: 0.003, hcs_anchors: 0.0001, other_network: 0 });
    expect(o.profit).toBeCloseTo(0.01 - 0.003 - 0.0001, 6);
    expect(o.excluded.map((e) => e.category).sort()).toEqual(["excluded.drill_inference", "excluded.setup", "excluded.treasury"]);
    expect(o.excluded_total).toBeCloseTo(0.003 + 0.05 + 0.15, 6);
    expect(o.profit_after_treasury).toBeCloseTo(o.profit - 0.15, 6);
    const t = totals(rows, { classOf: ctx.classOf, ownerSources: new Set(), booksOpenAt: ctx.booksOpenAt, usdPerHbar: 0.05, spendableUsd: 1 });
    expect(t.costs.network).toBeCloseTo(0.2001, 6); // unchanged: every fee line still counted in totals
  });
  it("internal transfers between our agents are not revenue, cost or top-ups", () => {
    const rows = [row("internal", 100_000n, "0.0.429274", { direction: "out", counterparty: "cfo" }), row("internal", 100_000n, "0.0.429274", { direction: "in", counterparty: "watch" })];
    const t = totals(rows, { classOf: ctx.classOf, ownerSources: new Set(["owner"]), booksOpenAt: ctx.booksOpenAt, usdPerHbar: 0.05, spendableUsd: 1 });
    expect(t.internal).toMatchObject({ transfers: 1, usdc: 0.1 });
    expect(t.topups_after_seed).toBe(0);
    expect(t.outside_revenue + t.ours_revenue + t.costs.inference + t.costs.data + t.costs.network).toBe(0);
  });
});
