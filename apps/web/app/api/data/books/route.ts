// The Most Profitable Agent ledger: every line from the mirror node with a HashScan link, classified,
// with outside vs ours revenue kept apart. Syncs from the mirror in the background (30 s throttle).
import { after, connection } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db, counterparties, decisions, kv, ledgerLines, payments, paymentsOut, reports } from "@bunker/db";
import { NAMES_KEY, operating, syncBooks, totals } from "@bunker/hedera/books";
import { mirror, usdPerHbar, tokenBalance, toMirrorTxId } from "@bunker/hedera/mirror";
import { readRegistry } from "@bunker/hedera/registry";
import { AGENTS, OWNER_SOURCES, USDC, hashscan } from "@bunker/hedera/constants";
import { json } from "@/lib/server/http";

async function maybeSync() {
  const d = db();
  const [row] = await d.select().from(kv).where(eq(kv.key, "books.synced_at"));
  const last = (row?.value as { at?: number } | undefined)?.at ?? 0;
  if (Date.now() - last < 30_000) return;
  await d.insert(kv).values({ key: "books.synced_at", value: { at: Date.now() } }).onConflictDoUpdate({ target: kv.key, set: { value: { at: Date.now() } } });
  await syncBooks(d);
}

export async function GET(req: Request) {
  await connection();
  const d = db();
  if (new URL(req.url).searchParams.get("sync") === "now") await syncBooks(d);
  else after(() => maybeSync().catch((e) => console.error("[books] sync", e)));
  const [rows, cps, reg, rate, namesRow, drillDecisions, paidJobs, outPays] = await Promise.all([
    d.select().from(ledgerLines).orderBy(desc(ledgerLines.consensusTs)).limit(2000),
    d.select().from(counterparties),
    readRegistry(d),
    usdPerHbar(),
    d.select().from(kv).where(eq(kv.key, NAMES_KEY)),
    d.select({ llm: decisions.llmRaw }).from(decisions).where(eq(decisions.drill, true)),
    d.select({ p: payments, r: reports }).from(payments).leftJoin(reports, eq(reports.paymentId, payments.id)).orderBy(desc(payments.createdAt)).limit(200),
    d.select({ tx: paymentsOut.txId, amount: paymentsOut.amount }).from(paymentsOut),
  ]);
  const classMap = new Map(cps.map((c) => [c.account, c.class]));
  const balances = await Promise.all(AGENTS.map(async (a) => {
    const id = reg.accounts[a]?.id;
    const acc = id ? await mirror().account(id).catch(() => null) : null;
    return { agent: a, id, hbar: acc ? acc.balance.balance / 1e8 : null, usdc: acc ? Number(tokenBalance(acc, USDC.id) ?? 0n) / 1e6 : null };
  }));
  const spendableUsd = balances.reduce((n, b) => n + (b.usdc ?? 0) + (b.hbar ?? 0) * rate, 0);
  const t = totals(rows.map((r) => ({ ...r, amount: BigInt(r.amount) })), {
    classOf: (cp) => (cp ? ((classMap.get(cp) as "outside" | "ours" | undefined) ?? "unknown") : "unknown"),
    ownerSources: new Set(Object.values(OWNER_SOURCES)), booksOpenAt: reg.booksOpenAt ?? null, usdPerHbar: rate, spendableUsd,
  });
  const ledger = rows.map((r) => ({ ...r, amount: BigInt(r.amount) }));
  const names = (namesRow[0]?.value ?? {}) as Record<string, string>;
  const drillInferenceTx = new Set(drillDecisions.map((x) => (x.llm as { payment_tx?: string | null } | null)?.payment_tx).filter((x): x is string => !!x).map(toMirrorTxId));
  const op = operating(ledger, { classOf: (cp) => (cp ? ((classMap.get(cp) as "outside" | "ours" | undefined) ?? "unknown") : "unknown"), booksOpenAt: reg.booksOpenAt ?? null, usdPerHbar: rate, names, drillInferenceTx });
  // Margin per paid job: price minus its direct cost (the Rhizo summary call that wrote it, plus the average measured HCS anchor fee).
  const deskId = reg.accounts.desk?.id;
  const anchorFees = ledger.filter((r) => r.category === "cost.network" && r.account === deskId && names[r.txId] === "CONSENSUSSUBMITMESSAGE");
  const anchorAvgUsd = anchorFees.length ? anchorFees.reduce((n, r) => n + (Number(r.amount) / 1e8) * rate, 0) / anchorFees.length : 0;
  const outAmt = new Map(outPays.filter((x) => x.tx).map((x) => [x.tx!, Number(x.amount) / 1e6]));
  const jobs = paidJobs.map(({ p, r }) => {
    const price = Number(p.amount) / 1e6;
    const costTx = ((r?.body as { summary?: { cost_tx?: string } } | null)?.summary?.cost_tx) ?? null;
    const inference = costTx ? outAmt.get(costTx) ?? 0 : 0;
    const anchor = r ? anchorAvgUsd : 0;
    return { at: p.createdAt.toISOString(), route: p.route, payer: p.payer, payer_class: classMap.get(p.payer) ?? "unknown", price, direct_cost: Math.round((inference + anchor) * 1e6) / 1e6, inference, anchor_fee_avg: Math.round(anchor * 1e6) / 1e6, margin: Math.round((price - inference - anchor) * 1e6) / 1e6, tx: p.paymentTxId };
  });
  const margins = {
    note: "direct cost = the paid Rhizo summary for that job + the average measured HCS anchor fee (HBAR fee at the mirror rate); every job must clear its cost",
    jobs: jobs.slice(0, 50), min_margin: jobs.length ? Math.min(...jobs.map((j) => j.margin)) : null, all_positive: jobs.every((j) => j.margin > 0),
  };
  // Unit economics: what one outside job earns after its own direct cost, and how many a day cover the always-on overhead.
  const outsideJobs = jobs.filter((j) => j.payer_class === "outside");
  const avgMargin = outsideJobs.length ? outsideJobs.reduce((n, j) => n + j.margin, 0) / outsideJobs.length : null;
  const directTotal = jobs.reduce((n, j) => n + j.direct_cost, 0);
  const daysOpen = reg.booksOpenAt ? Math.max((Date.now() / 1000 - Number(reg.booksOpenAt)) / 86400, 0.01) : null;
  const overhead = Math.max(op.costs.total - directTotal, 0);
  const unit = { avg_margin_per_outside_job: avgMargin === null ? null : Math.round(avgMargin * 1e6) / 1e6, direct_cost_of_jobs: Math.round(directTotal * 1e6) / 1e6, overhead_recurring: Math.round(overhead * 1e6) / 1e6, overhead_per_day: daysOpen ? Math.round((overhead / daysOpen) * 1e6) / 1e6 : null, break_even_outside_jobs_per_day: avgMargin && avgMargin > 0 && daysOpen ? Math.round((overhead / daysOpen / avgMargin) * 10) / 10 : null, note: "overhead = recurring costs that are not the direct cost of a sold job (feed classification, decisions, anchors); break-even = overhead per day / margin per outside job" };
  const lines = rows.slice(0, 300).map((r) => ({
    ts: r.consensusTs, account: r.account, agent: AGENTS.find((a) => reg.accounts[a]?.id === r.account) ?? null,
    category: r.category, direction: r.direction, asset: r.asset, amount: r.amount.toString(),
    counterparty: r.counterparty, counterparty_class: r.counterparty ? (classMap.get(r.counterparty) ?? null) : null,
    tx: r.txId, link: hashscan.tx(r.txId),
  }));
  return json({ totals: t, operating: { ...op, unit_economics: unit, margins }, topups: { after_seed: t.topups_after_seed, internal_transfers: t.internal.transfers, definition: "a top-up is an inbound transfer from the owner's labelled seed sources after the books opened; transfers between our own agents are `internal` and excluded from revenue, cost and top-ups" }, balances, books_open_at: reg.booksOpenAt ?? null, counterparties: cps.map((c) => ({ account: c.account, class: c.class, label: c.label, funding_trail: c.fundingTrail })), lines, as_of: new Date().toISOString() }, { cache: 10 });
}
