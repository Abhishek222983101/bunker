// Deterministic ledger classification (ARCH §9.2.1). Pure: mirror transaction + context in → ledger lines out.
import type { Transaction } from "../mirror/schemas.ts";
import { BLOCKY402, RHIZO, USDC } from "../constants.ts";

export type Category = "internal" | "seed" | "revenue" | "cost.inference" | "cost.data" | "cost.network" | "defi" | "other";
export type Line = {
  account: string; txId: string; consensusTs: string; category: Category; direction: "in" | "out";
  asset: string; amount: bigint; counterparty: string | null;
};
export type ClassifyCtx = {
  ours: ReadonlySet<string>;          // our agents + labelled owner sources
  ownerSources: ReadonlySet<string>;  // seed senders
  booksOpenAt: string | null;         // consensus timestamp
  paidIn: ReadonlySet<string>;        // settlement tx ids in `payments` (revenue)
  paidOut: ReadonlySet<string>;       // tx ids in `payments_out` (data/inference costs)
};

const SYSTEM = (a: string) => /^0\.0\.\d{1,3}$/.test(a); // nodes, fee collectors, staking (0.0.3, 0.0.98, 0.0.800 …)
const tsGt = (a: string, b: string) => Number(a) > Number(b);

export function classifyTx(tx: Transaction, account: string, ctx: ClassifyCtx): Line[] {
  if (tx.result !== "SUCCESS") return [];
  const base = { account, txId: tx.transaction_id, consensusTs: tx.consensus_timestamp };
  const lines: Line[] = [];
  const payer = tx.payer_account_id ?? tx.transaction_id.split("-")[0];
  const fee = payer === account ? BigInt(tx.charged_tx_fee) : 0n;

  // Value moves: HBAR (net of our own fee) and each token.
  const moves: { asset: string; amount: bigint; others: string[] }[] = [];
  const hbarNet = tx.transfers.filter((t) => t.account === account).reduce((n, t) => n + BigInt(t.amount), 0n) + fee;
  if (hbarNet !== 0n) moves.push({ asset: "HBAR", amount: hbarNet, others: tx.transfers.filter((t) => t.account !== account && !SYSTEM(t.account) && Math.sign(t.amount) === -Number(hbarNet > 0n ? 1 : -1)).map((t) => t.account) });
  const tokens = new Set(tx.token_transfers.filter((t) => t.account === account).map((t) => t.token_id));
  for (const tok of tokens) {
    const net = tx.token_transfers.filter((t) => t.token_id === tok && t.account === account).reduce((n, t) => n + BigInt(t.amount), 0n);
    if (net !== 0n) moves.push({ asset: tok, amount: net, others: tx.token_transfers.filter((t) => t.token_id === tok && t.account !== account && Math.sign(t.amount) === (net > 0n ? -1 : 1)).map((t) => t.account) });
  }

  for (const m of moves) {
    const direction = m.amount > 0n ? "in" : "out";
    const cp = m.others[0] ?? null;
    const beforeOpen = !ctx.booksOpenAt || !tsGt(tx.consensus_timestamp, ctx.booksOpenAt);
    let category: Category = "other";
    if (direction === "in" && beforeOpen && m.others.some((o) => ctx.ownerSources.has(o))) category = "seed";
    else if (m.others.length && m.others.every((o) => ctx.ours.has(o) && !ctx.ownerSources.has(o))) category = "internal";
    else if (direction === "in" && m.asset === USDC.id && payer === BLOCKY402.feePayer && ctx.paidIn.has(tx.transaction_id)) category = "revenue";
    else if (direction === "out" && m.asset === USDC.id && m.others.includes(RHIZO.payee)) category = "cost.inference";
    else if (direction === "out" && ctx.paidOut.has(tx.transaction_id)) category = "cost.data";
    lines.push({ ...base, category, direction, asset: m.asset, amount: m.amount < 0n ? -m.amount : m.amount, counterparty: cp });
  }
  if (fee > 0n) lines.push({ ...base, category: "cost.network", direction: "out", asset: "HBAR:fee", amount: fee, counterparty: null });
  return lines;
}
