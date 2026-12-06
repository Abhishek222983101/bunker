"use client";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { DataTag, EmptyState, H2, Hash, Panel, ProofChip, Skeleton, Stat, Tabs } from "@/components/kit";
import { hts, useLive, usd } from "@/lib/ui/live";
import { cn } from "@/lib/utils";

type Line = { ts: string; account: string; agent: string; category: string; direction: "in" | "out"; asset: string; amount: string; counterparty: string | null; counterparty_class: string | null; tx: string; link: string };
type Books = {
  totals: { outside_revenue: number; ours_revenue: number; costs: Record<string, number>; profit: number; burn_24h: number; runway_days: number; topups_after_seed: number; jobs: { paid: number; outside: number }; margin_per_job: number; approximate: string[] };
  balances: { agent: string; id: string; hbar: number; usdc: number }[];
  counterparties: { account: string; class: string; label: string | null }[];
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
  return (
    <div className="grid gap-10">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Stat label="Outside revenue" value={usd(t.outside_revenue)} sub={`${t.jobs.outside} paid calls from accounts that are not ours`} tag={<DataTag at={data.as_of} stale={stale} />} />
        <Stat label="Our own purchases" value={usd(t.ours_revenue)} sub="Never counted as revenue" tag={<DataTag kind="ours" />} />
        <Stat label="Costs" value={usd(costTotal)} sub="Inference, data, network fees" tag={<DataTag at={data.as_of} stale={stale} />} />
        <Stat label="Runway" value={`${t.runway_days} d`} sub={`${usd(t.burn_24h)} burned in 24 h. ${t.topups_after_seed} top-ups since the seed.`} tag={<DataTag at={data.as_of} stale={stale} />} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Where revenue came from">
          <div className="flex h-4 overflow-hidden rounded-sm bg-surface-2" role="img" aria-label={`Outside ${usd(t.outside_revenue)}, ours ${usd(t.ours_revenue)}`}>
            <div className="bg-signal transition-[width] duration-[600ms]" style={{ width: `${(t.outside_revenue / totalRev) * 100}%` }} />
            <div className="bg-stamp/30" style={{ width: `${(t.ours_revenue / totalRev) * 100}%` }} />
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px]"><span className="inline-flex items-center gap-1.5"><i className="size-2 bg-signal" /> outside {usd(t.outside_revenue)}</span><span className="inline-flex items-center gap-1.5"><i className="size-2 bg-stamp/30" /> ours {usd(t.ours_revenue)}</span></div>
          <p className="mt-4 text-[13.5px] leading-6 text-muted-foreground">Accounts we own, so their payments never count: {[...ours].map((a) => <span key={a} className="mr-2 font-mono text-[12.5px] text-ink">{a}</span>)}</p>
        </Panel>
        <Panel title="Where the money went">
          <ul className="grid gap-2.5">
            {Object.entries(t.costs).map(([k, v]) => (
              <li key={k} className="grid grid-cols-[88px_1fr_80px] items-center gap-3 text-[13px]">
                <span className="capitalize text-muted-foreground">{k}</span>
                <span className="h-2 bg-surface-2"><span className="block h-full bg-ink/70" style={{ width: `${costTotal ? (v / costTotal) * 100 : 0}%` }} /></span>
                <span className="tabular text-right font-mono">{usd(v, 4)}</span>
              </li>
            ))}
          </ul>
          {t.approximate.map((a) => <p key={a} className="mt-3 text-[12.5px] text-muted-foreground">Approximate: {a}.</p>)}
        </Panel>
      </div>

      <section>
        <H2 sub="Live balances of the four agent accounts, read from the mirror node.">Balances</H2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {data.balances.map((b) => (
            <div key={b.id} className="rounded-lg border border-hairline bg-surface p-4">
              <div className="flex items-center justify-between"><p className="text-[15px] font-medium">{b.agent}</p><a href={`https://hashscan.io/testnet/account/${b.id}`} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-signal" aria-label={`${b.agent} on HashScan`}><ExternalLink className="size-3.5" /></a></div>
              <p className="tabular mt-2 font-mono text-[15px]">{b.hbar.toFixed(2)} HBAR</p>
              <p className="tabular font-mono text-[15px]">{b.usdc.toFixed(2)} USDC</p>
              <p className="mt-1 font-mono text-[11.5px] text-muted-foreground">{b.id}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <H2 sub="Every line has a HashScan link. Newest first.">Ledger</H2>
        <Tabs value={tab} onChange={(v) => { setTab(v); setPage(0); }} tabs={[{ id: "all", label: "All", count: data.lines.length }, { id: "revenue", label: "Revenue" }, { id: "outside", label: "Outside" }, { id: "ours", label: "Ours" }, { id: "costs", label: "Costs" }]} />
        {rows.length === 0 ? (
          <div className="mt-4"><EmptyState title="No lines here yet">{tab === "outside" ? "No outside payment in this window. Call the x402 route on the Check page." : "Clear the filter to see everything."}</EmptyState></div>
        ) : (
          <div className="mt-4 overflow-hidden rounded-lg border border-hairline bg-surface">
            <ul>
              {rows.map((l, ri) => (
                <li key={ri + l.tx + l.ts} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-b border-hairline px-4 py-3 last:border-b-0 md:grid-cols-[160px_130px_1fr_150px_80px]">
                  <span className="font-mono text-[12.5px] text-muted-foreground">{hts(l.ts).slice(5, 16).replace("T", " ")}</span>
                  <span className="order-3 text-[13.5px] md:order-none">{CAT[l.category] ?? l.category} <span className="text-muted-foreground">· {l.agent}</span></span>
                  <span className={cn("order-2 tabular text-right font-mono text-[13.5px] md:order-none md:text-left", l.direction === "in" ? "text-good" : "")}>{l.direction === "in" ? "+" : "−"}{amt(l)}</span>
                  <span className="order-4 col-span-1 flex items-center gap-2 text-[12.5px] md:order-none">
                    {l.counterparty ? <Hash value={l.counterparty} a={9} b={4} /> : <span className="text-muted-foreground">network</span>}
                    {l.counterparty_class === "outside" && <span className="rounded-sm border border-good/40 px-1.5 font-mono text-[11px] text-good">outside</span>}
                    {l.counterparty_class === "ours" && <DataTag kind="ours" />}
                  </span>
                  <span className="order-5 justify-self-end"><ProofChip href={l.link} label="tx" /></span>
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
