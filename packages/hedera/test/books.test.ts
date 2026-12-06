import { describe, it, expect } from "vitest";
import { classifyTx, totals, type ClassifyCtx } from "../src/books/index.ts";
import { MirrorSchemas } from "../src/mirror/index.ts";

const DESK = "0.0.11757048", BUYER = "0.0.11333306", OUT = "0.0.55555";
const tx = (o: Record<string, unknown>) => MirrorSchemas.Transaction.parse({ transaction_id: "0.0.7162784-1796534751-163744835", consensus_timestamp: "1796534752.0", name: "CRYPTOTRANSFER", result: "SUCCESS", charged_tx_fee: 2206221, transfers: [{ account: "0.0.802", amount: 2206221 }, { account: "0.0.7162784", amount: -2206221 }], token_transfers: [], ...o });
const ctx: ClassifyCtx = { ours: new Set([DESK, BUYER]), ownerSources: new Set([BUYER]), booksOpenAt: "1796533772.0", paidIn: new Set(["0.0.7162784-1796534751-163744835"]), paidOut: new Set() };

describe("books", () => {
  it("an x402 settlement paid by the facilitator is revenue for desk, with no fee charged to us", () => {
    const lines = classifyTx(tx({ token_transfers: [{ token_id: "0.0.429274", account: BUYER, amount: -10000 }, { token_id: "0.0.429274", account: DESK, amount: 10000 }] }), DESK, ctx);
    expect(lines).toEqual([expect.objectContaining({ category: "revenue", direction: "in", amount: 10000n, counterparty: BUYER })]);
  });
  it("USDC to Rhizo is an inference cost", () => {
    const lines = classifyTx(tx({ transaction_id: "0.0.7162784-1-2", token_transfers: [{ token_id: "0.0.429274", account: DESK, amount: -3000 }, { token_id: "0.0.429274", account: "0.0.11716689", amount: 3000 }] }), DESK, ctx);
    expect(lines[0]).toMatchObject({ category: "cost.inference", amount: 3000n });
  });
  it("profit counts only outside revenue; ours is shown apart; top-ups after seed are counted", () => {
    const row = (category: string, cp: string | null, amount: bigint, asset = "0.0.429274", direction = "in") => ({ category, direction, asset, amount, counterparty: cp, consensusTs: "1796534800.0", account: DESK });
    const t = totals([row("revenue", BUYER, 10000n), row("revenue", OUT, 10000n), row("cost.inference", "0.0.11716689", 3000n, "0.0.429274", "out"), row("other", BUYER, 100n, "HBAR")], {
      classOf: (cp) => (cp === OUT ? "outside" : "ours"), ownerSources: new Set([BUYER]), booksOpenAt: "1796533772.0", usdPerHbar: 0.05, spendableUsd: 10,
    });
    expect(t.outside_revenue).toBe(0.01);
    expect(t.ours_revenue).toBe(0.01);
    expect(t.profit).toBe(0.007);
    expect(t.topups_after_seed).toBe(1);
  });
});
