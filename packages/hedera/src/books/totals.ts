// Books figures (ARCH §9.2.1). Pure over ledger lines. USDC lines are exact; HBAR lines are valued at the
// mirror node's HBAR/USD exchange rate at read time (labelled approximate).
import { USDC } from "../constants.ts";

export type LedgerRow = { category: string; direction: string; asset: string; amount: bigint; counterparty: string | null; consensusTs: string; account: string; txId?: string };
export type Totals = {
  outside_revenue: number; ours_revenue: number;
  costs: { inference: number; data: number; network: number; defi: number };
  profit: number; profit_incl_ours: number; burn_24h: number; runway_days: number | null; topups_after_seed: number;
  internal: { transfers: number; usdc: number; hbar: number; note: string };
  jobs: { paid: number; outside: number }; margin_per_job: number | null;
  usd_per_hbar: number; approximate: string[];
};

const r6 = (x: number) => Math.round(x * 1e6) / 1e6;
export function usdOf(asset: string, amount: bigint, usdPerHbar: number): number {
  if (asset === USDC.id || asset === "0.0.5449") return Number(amount) / 10 ** USDC.decimals;
  if (asset === "HBAR" || asset === "HBAR:fee") return (Number(amount) / 1e8) * usdPerHbar;
  return 0;
}

export function totals(rows: LedgerRow[], ctx: { classOf: (cp: string | null) => "outside" | "ours" | "unknown"; ownerSources: ReadonlySet<string>; booksOpenAt: string | null; usdPerHbar: number; spendableUsd: number; now?: number }): Totals {
  const now = ctx.now ?? Date.now();
  // Figures cover trading only: lines after the books opened (setup before that stays visible in the line list).
  rows = ctx.booksOpenAt ? rows.filter((r) => Number(r.consensusTs) > Number(ctx.booksOpenAt)) : rows;
  const usd = (r: LedgerRow) => usdOf(r.asset, r.amount, ctx.usdPerHbar);
  const sum = (f: (r: LedgerRow) => boolean) => rows.filter(f).reduce((n, r) => n + usd(r), 0);
  const rev = rows.filter((r) => r.category === "revenue");
  const outside_revenue = rev.filter((r) => ctx.classOf(r.counterparty) === "outside").reduce((n, r) => n + usd(r), 0);
  const ours_revenue = rev.filter((r) => ctx.classOf(r.counterparty) !== "outside").reduce((n, r) => n + usd(r), 0);
  const costs = {
    inference: sum((r) => r.category === "cost.inference"),
    data: sum((r) => r.category === "cost.data"),
    network: sum((r) => r.category === "cost.network"),
    defi: sum((r) => r.category === "cost.defi" || (r.category === "defi" && r.asset === "HBAR:fee")),
  };
  const cost = costs.inference + costs.data + costs.network + costs.defi;
  const dayAgo = (now - 864e5) / 1000;
  const burn_24h = sum((r) => r.category.startsWith("cost.") && Number(r.consensusTs) > dayAgo);
  const topups_after_seed = rows.filter((r) => r.direction === "in" && r.category !== "revenue" && r.counterparty && ctx.ownerSources.has(r.counterparty) && ctx.booksOpenAt && Number(r.consensusTs) > Number(ctx.booksOpenAt)).length;
  // Own-agent moves (e.g. watch to cfo rebalance) are `internal`: not revenue, not cost, not an owner top-up.
  const internalOut = rows.filter((r) => r.category === "internal" && r.direction === "out");
  const internal = {
    transfers: internalOut.length,
    usdc: r6(internalOut.filter((r) => r.asset === USDC.id || r.asset === "0.0.5449").reduce((n, r) => n + usd(r), 0)),
    hbar: r6(internalOut.filter((r) => r.asset === "HBAR").reduce((n, r) => n + Number(r.amount) / 1e8, 0)),
    note: "transfers between our own agents; excluded from revenue, costs and top-ups (only the owner's seed senders count as top-ups)",
  };
  const outsideJobs = rev.filter((r) => ctx.classOf(r.counterparty) === "outside").length;
  return {
    outside_revenue: r6(outside_revenue), ours_revenue: r6(ours_revenue),
    costs: { inference: r6(costs.inference), data: r6(costs.data), network: r6(costs.network), defi: r6(costs.defi) },
    profit: r6(outside_revenue - cost), profit_incl_ours: r6(outside_revenue + ours_revenue - cost),
    burn_24h: r6(burn_24h), runway_days: burn_24h > 0 ? Math.round((ctx.spendableUsd / burn_24h) * 10) / 10 : null,
    topups_after_seed, internal,
    jobs: { paid: rev.length, outside: outsideJobs },
    margin_per_job: rev.length ? r6((outside_revenue + ours_revenue - costs.inference - costs.data) / rev.length) : null,
    usd_per_hbar: ctx.usdPerHbar, approximate: ["network costs are HBAR fees valued at the mirror node exchange rate"],
  };
}
