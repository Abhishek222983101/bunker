"use client";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { DataTag, EmptyState, Hash, ProofChip, Skeleton, Tabs } from "@/components/kit";
import { Big, Chip, Frame, Head, VisStyles } from "@/components/check/vis";
import { hts, useLive, usd } from "@/lib/ui/live";
import { cn } from "@/lib/utils";

type Line = { ts: string; account: string; agent: string; category: string; direction: "in" | "out"; asset: string; amount: string; counterparty: string | null; counterparty_class: string | null; tx: string; link: string };
type Books = {
  totals: { outside_revenue: number; ours_revenue: number; costs: Record<string, number>; profit: number; profit_incl_ours?: number; burn_24h: number; runway_days: number; topups_after_seed: number; jobs: { paid: number; outside: number }; margin_per_job: number; approximate: string[] };
  balances: { agent: string; id: string; hbar: number; usdc: number }[];
  counterparties: { account: string; class: string; label: string | null; funding_trail?: { tx: string; from: string; asset: string; depth: number; account: string }[] }[];
  operating?: { profit: number; revenue?: number; costs?: number; excluded?: { label: string; amount: number }[]; note?: string };
  lines: Line[]; as_of: string;
};

const amt = (l: Line) => {
  const n = BigInt(l.amount);
  if (l.asset.startsWith("HBAR")) return `${(Number(n) / 1e8).toLocaleString("en-US", { maximumFractionDigits: 4 })} HBAR`;
  if (l.asset === "0.0.429274") return `${(Number(n) / 1e6).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 6 })} USDC`;
  return `${l.amount} ${l.asset}`;
};
const CAT: Record<string, string> = { revenue: "Revenue", "cost.network": "Network fee", "cost.inference": "Inference", "cost.data": "Data", seed: "Seed", other: "Transfer" };

export function BooksClient() {
  const { data, stale, error } = useLive<Books>("/api/data/books", 20000);
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(0);
  if (error && !data) return <EmptyState title="The books did not load">The mirror node may be slow. Nothing is shown rather than a guess.</EmptyState>;
  if (!data) return <div className="grid gap-4"><Skeleton className="h-32" /><Skeleton className="h-64" /></div>;
  const t = data.totals;
  const ours = new Set(data.counterparties.filter((c) => c.class === "ours").map((c) => c.account));
  const filt = data.lines.filter((l) => tab === "all" || (tab === "revenue" && l.category === "revenue") || (tab === "costs" && l.category.startsWith("cost")) || (tab === "outside" && l.counterparty_class === "outside") || (tab === "ours" && l.counterparty_class === "ours"));
  const pages = Math.max(1, Math.ceil(filt.length / 25));
  const rows = filt.slice(page * 25, page * 25 + 25);
  const totalRev = t.outside_revenue + t.ours_revenue || 1;
  const costTotal = Object.values(t.costs).reduce((a, b) => a + b, 0);
  const op = data.operating;
  const net = t.profit;
  const fmtP = (n: number) => `${n < 0 ? "−" : "+"}${usd(Math.abs(n), 4)}`;
  const maxBar = Math.max(1e-9, t.outside_revenue, costTotal);
  const perJob = t.jobs.outside ? t.outside_revenue / t.jobs.outside : 0;
  return (
    <div className="grid gap-16 md:gap-24">
      <VisStyles />
      <section>
        <Frame label="profit and loss" right={<DataTag at={data.as_of} stale={stale} />}>
          <div className={cn("grid gap-8", op ? "md:grid-cols-2" : "")}>
            {op && (
              <div>
                <p className="font-mono text-[13px] uppercase tracking-[0.06em] text-muted-foreground">Operating P&amp;L</p>
                <Big className={op.profit < 0 ? "text-risk" : "text-good"}>{fmtP(op.profit)}</Big>
                <p className="mt-2 text-[15px] leading-6 text-muted-foreground">{op.note ?? "Profit excluding one-off setup and drill costs."}</p>
              </div>
            )}
            <div>
              <p className="font-mono text-[13px] uppercase tracking-[0.06em] text-muted-foreground">{op ? "Total incl. one-off setup" : "Profit, outside revenue minus costs"}</p>
              <Big className={net < 0 ? "text-risk" : "text-good"}>{fmtP(net)}</Big>
              <p className="mt-2 text-[15px] leading-6 text-muted-foreground">{op ? "Everything since the books opened, setup and drills included." : "Setup and drill costs are inside the costs."} Our own purchases ({usd(t.ours_revenue)}) are never counted.</p>
            </div>
          </div>
          <div className="mt-10 grid gap-5" role="img" aria-label={`Outside revenue ${usd(t.outside_revenue)}, costs ${usd(costTotal)}`}>
            {([["Revenue (outside)", t.outside_revenue, "var(--good)"], ["Costs", costTotal, "var(--ink)"]] as const).map(([n, v, c], i) => (
              <div key={n} className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1.5">
                <span className="text-[16px] font-medium">{n}</span><span className="tabular font-mono text-[16px]">{usd(v, 4)}</span>
                <span className="col-span-2 h-4 bg-surface-2"><span className="bk-grow block h-full" style={{ width: `${Math.max(1.5, (v / maxBar) * 100)}%`, background: c, animationDelay: `${i * 150}ms` }} /></span>
              </div>
            ))}
          </div>
        </Frame>
      </section>

      <section className="grid gap-5 md:grid-cols-3">
        <Frame label="outside vs ours">
          <div className="flex h-5 overflow-hidden bg-surface-2"><div className="bg-good" style={{ width: `${(t.outside_revenue / totalRev) * 100}%` }} /><div className="bg-stamp/30" style={{ width: `${(t.ours_revenue / totalRev) * 100}%` }} /></div>
          <p className="mt-4 flex items-center gap-2 text-[16px]"><i className="size-2.5 bg-good" /> outside <b className="ml-auto font-mono">{usd(t.outside_revenue)}</b></p>
          <p className="mt-1.5 flex items-center gap-2 text-[16px]"><i className="size-2.5 bg-stamp/30" /> ours <b className="ml-auto font-mono">{usd(t.ours_revenue)}</b></p>
        </Frame>
        <Frame label="margin per job">
          <Big className="text-[48px] md:text-[56px]">{usd(t.margin_per_job, 4)}</Big>
          <p className="mt-3 text-[15px] leading-6 text-muted-foreground">{t.jobs.outside} outside paid calls at {usd(perJob, 4)} each, {t.jobs.paid} paid calls in all.</p>
        </Frame>
        <Frame label="runway">
          <Big className="text-[48px] md:text-[56px]">{t.runway_days} d</Big>
          <p className="mt-3 text-[15px] leading-6 text-muted-foreground">{usd(t.burn_24h)} burned in 24 h. {t.topups_after_seed} top-ups since the seed.</p>
        </Frame>
      </section>

      <section>
        <Head sub="Where the money went.">Costs</Head>
        <Frame label="example">
          <ul className="grid gap-4">
            {Object.entries(t.costs).map(([k, v]) => (
              <li key={k} className="grid grid-cols-[96px_1fr_96px] items-center gap-3 text-[16px]">
                <span className="capitalize text-muted-foreground">{k}</span>
                <span className="h-3 bg-surface-2"><span className="bk-grow block h-full bg-ink/75" style={{ width: `${costTotal ? (v / costTotal) * 100 : 0}%` }} /></span>
                <span className="tabular text-right font-mono">{usd(v, 4)}</span>
              </li>
            ))}
          </ul>
          {t.approximate.map((a) => <p key={a} className="mt-4 text-[14px] text-muted-foreground">Approximate: {a}.</p>)}
        </Frame>
      </section>

      <section>
        <Head sub="Who paid us and who funded them. Hover a badge for the funding trail.">Counterparties</Head>
        <ul className="overflow-hidden rounded-[2px] border border-hairline-strong bg-surface">
          {data.counterparties.map((c) => (
            <li key={c.account} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-hairline px-4 py-4 last:border-b-0">
              <a href={`https://hashscan.io/testnet/account/${c.account}`} target="_blank" rel="noreferrer" className="font-mono text-[16px] text-signal hover:underline">{c.account}</a>
              <span title={c.funding_trail?.length ? `Funding trail:\n${c.funding_trail.map((f) => `depth ${f.depth}: ${f.from} sent ${f.asset} to ${f.account}`).join("\n")}` : "No funding trail recorded"} className={cn("cursor-help rounded-[3px] border px-2.5 py-0.5 font-mono text-[13px] font-semibold", c.class === "outside" ? "border-good/50 bg-good-soft text-good" : "border-stamp/50 bg-brand-soft text-stamp")}>{c.class}</span>
              {c.label && <span className="text-[15px] text-muted-foreground">{c.label}</span>}
              {c.funding_trail && c.funding_trail.length > 0 && <span className="ml-auto flex flex-wrap gap-1.5">{c.funding_trail.slice(0, 2).map((f) => <ProofChip key={f.tx} href={`https://hashscan.io/testnet/transaction/${encodeURIComponent(f.tx)}`} label={`funded by ${f.from}`} />)}</span>}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <Head sub="Live balances of the four agent accounts, read from the mirror node.">Balances</Head>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {data.balances.map((b) => (
            <div key={b.id} className="rounded-lg border border-hairline bg-surface p-4">
              <div className="flex items-center justify-between"><p className="text-[15px] font-medium">{b.agent}</p><a href={`https://hashscan.io/testnet/account/${b.id}`} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-signal" aria-label={`${b.agent} on HashScan`}><ExternalLink className="size-3.5" /></a></div>
              <p className="tabular mt-3 font-mono text-[18px]">{b.hbar.toFixed(2)} HBAR</p>
              <p className="tabular font-mono text-[18px]">{b.usdc.toFixed(2)} USDC</p>
              <p className="mt-1 font-mono text-[11.5px] text-muted-foreground">{b.id}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <Head sub="Every line has a HashScan link. Newest first.">Ledger</Head>
        <Tabs value={tab} onChange={(v) => { setTab(v); setPage(0); }} tabs={[{ id: "all", label: "All", count: data.lines.length }, { id: "revenue", label: "Revenue" }, { id: "outside", label: "Outside" }, { id: "ours", label: "Ours" }, { id: "costs", label: "Costs" }]} />
        {rows.length === 0 ? (
          <div className="mt-4"><EmptyState title="No lines here yet">{tab === "outside" ? "No outside payment in this window. Call the x402 route on the Check page." : "Clear the filter to see everything."}</EmptyState></div>
        ) : (
          <div className="mt-4 overflow-hidden rounded-lg border border-hairline bg-surface">
            <ul>
              {rows.map((l, ri) => (
                <li key={ri + l.tx + l.ts} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-b border-hairline px-4 py-3 last:border-b-0 md:grid-cols-[160px_130px_1fr_150px_80px]">
                  <span className="font-mono text-[14px] text-muted-foreground">{hts(l.ts).slice(5, 16).replace("T", " ")}</span>
                  <span className="order-3 text-[13.5px] md:order-none">{CAT[l.category] ?? l.category} <span className="text-muted-foreground">· {l.agent}</span></span>
                  <span className={cn("order-2 tabular text-right font-mono text-[13.5px] md:order-none md:text-left", l.direction === "in" ? "text-good" : "")}>{l.direction === "in" ? "+" : "−"}{amt(l)}</span>
                  <span className="order-4 col-span-1 flex items-center gap-2 text-[12.5px] md:order-none">
                    {l.counterparty ? <Hash value={l.counterparty} a={9} b={4} /> : <span className="text-muted-foreground">network</span>}
                    {l.counterparty_class === "outside" && <span className="rounded-sm border border-good/40 px-1.5 font-mono text-[11px] text-good">outside</span>}
                    {l.counterparty_class === "ours" && <DataTag kind="ours" />}
                  </span>
                  <span className="order-5 justify-self-end"><Chip href={l.link} label="tx" className="min-h-9 text-[13px]" /></span>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-hairline bg-surface-2/60 px-4 py-2.5 text-[13px]">
              <span className="text-muted-foreground">{filt.length} lines · page {page + 1} of {pages}</span>
              <span className="flex gap-2"><button disabled={page === 0} onClick={() => setPage(page - 1)} className="h-9 rounded-[3px] border border-hairline-strong bg-surface px-3 disabled:opacity-40">Prev</button><button disabled={page + 1 >= pages} onClick={() => setPage(page + 1)} className="h-9 rounded-[3px] border border-hairline-strong bg-surface px-3 disabled:opacity-40">Next</button></span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
