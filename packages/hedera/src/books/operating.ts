// Operating P&L (task: "profitable on operating terms"). Pure over ledger lines + the mirror transaction name of each fee line.
// Nothing is hidden: every excluded line keeps its category label and amount, and `totals` is computed separately and unchanged.
//   operating = the recurring business: jobs sold, inference, data, HCS anchors, other recurring network fees.
//   excluded  = one-off setup, key rotations, ceremony drills, drill inference, and treasury (CFO swaps/DCA, own rebalances).
import { usdOf, type LedgerRow } from "./totals.ts";

export type FeeClass = "recurring.hcs_anchor" | "recurring.other_network" | "excluded.setup" | "excluded.key_rotation" | "excluded.drill" | "excluded.treasury";
export const FEE_LABELS: Record<FeeClass, string> = {
  "recurring.hcs_anchor": "HCS anchors (reports, decisions, threat levels, books)",
  "recurring.other_network": "other recurring network fees (unknown transaction types count here, against profit)",
  "excluded.setup": "one-off setup: account, topic, contract and token creation, associations",
  "excluded.key_rotation": "key updates (rotations, key-ceremony setup)",
  "excluded.drill": "ceremony drills: scheduled vault-release create/sign (drill: true)",
  "excluded.treasury": "treasury: CFO swaps, DCA, approvals, own transfers (a strategy cost, shown apart)",
};

const SETUP = /^(CRYPTOCREATEACCOUNT|CONSENSUSCREATETOPIC|CONTRACTCREATEINSTANCE|CONTRACTCREATE|FILECREATE|FILEAPPEND|FILEUPDATE|TOKENCREATION|TOKENCREATE|TOKENASSOCIATE|TOKENDISSOCIATE|TOKENMINT|TOKENUPDATE)$/;
const ROTATION = /^(CRYPTOUPDATEACCOUNT|CONSENSUSUPDATETOPIC|CONTRACTUPDATEINSTANCE)$/;
const DRILL = /^SCHEDULE(CREATE|SIGN|DELETE)$/;
const TREASURY = /^(CONTRACTCALL|CRYPTOTRANSFER|CRYPTOAPPROVEALLOWANCE|ETHEREUMTRANSACTION)$/;

export function classifyFee(name: string | undefined): FeeClass {
  if (!name) return "recurring.other_network";
  if (name === "CONSENSUSSUBMITMESSAGE") return "recurring.hcs_anchor";
  if (SETUP.test(name)) return "excluded.setup";
  if (ROTATION.test(name)) return "excluded.key_rotation";
  if (DRILL.test(name)) return "excluded.drill";
  if (TREASURY.test(name)) return "excluded.treasury";
  return "recurring.other_network";
}

export type OperatingCtx = {
  classOf: (cp: string | null) => "outside" | "ours" | "unknown";
  booksOpenAt: string | null; usdPerHbar: number;
  names: Record<string, string>;                // tx id (mirror form) -> transaction name, for fee lines
  drillInferenceTx?: ReadonlySet<string>;       // inference payments that bought a drill decision
  now?: number;
};
export type Excluded = { category: string; label: string; usd: number; lines: number };
export type Operating = {
  revenue: { outside: number; ours: number; jobs_paid: number; jobs_outside: number };
  costs: { inference: number; data: number; hcs_anchors: number; other_network: number; total: number };
  profit: number;            // outside revenue - recurring costs
  profit_incl_ours: number;  // + labelled own purchases (never presented as outside)
  excluded: Excluded[]; excluded_total: number;
  profit_after_treasury: number;
  burn_24h: number;
  note: string;
};

const r6 = (x: number) => Math.round(x * 1e6) / 1e6;

export function operating(allRows: LedgerRow[], ctx: OperatingCtx): Operating {
  const rows = ctx.booksOpenAt ? allRows.filter((r) => Number(r.consensusTs) > Number(ctx.booksOpenAt)) : allRows;
  const usd = (r: LedgerRow) => usdOf(r.asset, r.amount, ctx.usdPerHbar);
  const txOf = (r: LedgerRow & { txId?: string }) => r.txId ?? "";
  const ex = new Map<string, Excluded>();
  const exclude = (category: string, label: string, v: number) => { const e = ex.get(category) ?? { category, label, usd: 0, lines: 0 }; e.usd += v; e.lines++; ex.set(category, e); };
  const rev = rows.filter((r) => r.category === "revenue");
  const outside = rev.filter((r) => ctx.classOf(r.counterparty) === "outside").reduce((n, r) => n + usd(r), 0);
  const ours = rev.filter((r) => ctx.classOf(r.counterparty) !== "outside").reduce((n, r) => n + usd(r), 0);
  let inference = 0, data = 0, hcs = 0, other = 0, burn = 0;
  const dayAgo = ((ctx.now ?? Date.now()) - 864e5) / 1000;
  for (const r of rows) {
    const v = usd(r);
    if (r.category === "cost.inference") {
      if (ctx.drillInferenceTx?.has(txOf(r))) exclude("excluded.drill_inference", "inference bought for a drill decision (drill: true)", v);
      else { inference += v; if (Number(r.consensusTs) > dayAgo) burn += v; }
    } else if (r.category === "cost.data") { data += v; if (Number(r.consensusTs) > dayAgo) burn += v; }
    else if (r.category === "cost.network") {
      const c = classifyFee(ctx.names[txOf(r)]);
      if (c === "recurring.hcs_anchor") { hcs += v; if (Number(r.consensusTs) > dayAgo) burn += v; }
      else if (c === "recurring.other_network") { other += v; if (Number(r.consensusTs) > dayAgo) burn += v; }
      else exclude(c, FEE_LABELS[c], v);
    }
  }
  const total = inference + data + hcs + other;
  const excluded = [...ex.values()].map((e) => ({ ...e, usd: r6(e.usd) })).sort((a, b) => b.usd - a.usd);
  const excludedTotal = excluded.reduce((n, e) => n + e.usd, 0);
  const treasury = ex.get("excluded.treasury")?.usd ?? 0;
  return {
    revenue: { outside: r6(outside), ours: r6(ours), jobs_paid: rev.length, jobs_outside: rev.filter((r) => ctx.classOf(r.counterparty) === "outside").length },
    costs: { inference: r6(inference), data: r6(data), hcs_anchors: r6(hcs), other_network: r6(other), total: r6(total) },
    profit: r6(outside - total), profit_incl_ours: r6(outside + ours - total), excluded, excluded_total: r6(excludedTotal),
    profit_after_treasury: r6(outside - total - treasury), burn_24h: r6(burn),
    note: "operating = outside revenue minus recurring costs; every excluded line is listed with its category; `totals` still counts everything.",
  };
}
