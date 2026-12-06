"use client";

import { useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import { LEVELS, ago, useLive, type ThreatData } from "@/lib/ui/live";
import { CopyButton, EmptyState, ProofChip, Skeleton, Tabs, btn } from "@/components/kit";
import { Chip, Flow, Frame, Head, Node, VisStyles } from "@/components/check/vis";
import { ThreatGauge } from "./ThreatGauge";
import { cn } from "@/lib/utils";

const SRC_GROUP: Record<string, string> = { cisa: "Official", nsa: "Official", nist: "Official", arxiv: "Papers", iacr: "Papers", eprint: "Papers" };

export function ThreatClient() {
  const { data, stale, error, refresh } = useLive<ThreatData>("/api/data/threat", 20000);
  const [tab, setTab] = useState("all");
  const [all, setAll] = useState(false);
  const items = data?.items ?? [];
  const groups = useMemo(() => {
    const g: Record<string, number> = { all: items.length };
    for (const i of items) { const k = SRC_GROUP[i.source.toLowerCase()] ?? "Other"; g[k] = (g[k] ?? 0) + 1; }
    return g;
  }, [items]);
  const filtered = items.filter((i) => tab === "all" || (SRC_GROUP[i.source.toLowerCase()] ?? "Other") === tab);
  const shown = all ? filtered : filtered.slice(0, 8);
  const cur = data?.current;

  return (
    <div className="grid gap-16 md:gap-24">
      <VisStyles />
      <section className="grid gap-5">
        <Frame label="live">
          <ThreatGauge data={data} stale={stale} />
        </Frame>
        {cur && (
          <div className="flex flex-wrap items-center gap-3" aria-label="Proofs for this level">
            <span className="font-mono text-[13px] uppercase tracking-[0.08em] text-muted-foreground">Proof</span>
            {cur.hcs_seq != null && <Chip href="https://hashscan.io/testnet/topic/0.0.11757064" label={`HCS threat #${cur.hcs_seq}`} kind="HashScan" />}
            <Chip href="https://sepolia.app.ens.domains/watch.bunkerdesk.eth" label="ENS threat.level" kind="ENS app" />
            {cur.market && <Chip href={cur.market.url} label={`Polymarket ${(cur.market.probability * 100).toFixed(1)}%`} kind="odds" />}
          </div>
        )}
      </section>

      <section>
        <Head sub="Each level changes what the agents do. The lit one is today.">The level ladder</Head>
        <Ladder level={cur?.level} />
      </section>

      <section>
        <Head sub="Every item links to its source. Severity is the classifier's score, 0 to 2.">Evidence</Head>
        <div className="mb-5"><Tabs value={tab} onChange={(t) => { setTab(t); setAll(false); }} tabs={Object.entries(groups).map(([id, count]) => ({ id, label: id === "all" ? "All" : id, count }))} /></div>
        {error && !data && <EmptyState title="Evidence did not load" action={<button onClick={() => refresh()} className="text-signal underline underline-offset-4">Retry</button>} />}
        {!data && !error && <Skeleton className="h-64" />}
        {data && filtered.length === 0 && <EmptyState title="No evidence in this group">The watch agent has not classified any item from this source yet.</EmptyState>}
        <ul className="overflow-hidden rounded-[2px] border border-hairline-strong bg-surface">
          {shown.map((i) => {
            const grp = SRC_GROUP[i.source.toLowerCase()] ?? "Other";
            return (
              <li key={i.url} className="grid gap-x-4 gap-y-1.5 border-b border-hairline px-4 py-4 last:border-b-0 md:grid-cols-[104px_minmax(0,1fr)_auto] md:items-start">
                <div className="flex items-center gap-2.5">
                  <span className={cn("rounded-[3px] border px-2 py-0.5 font-mono text-[12.5px] font-semibold uppercase", grp === "Official" ? "border-signal/50 bg-brand-soft text-signal" : "border-hairline-strong text-muted-foreground")}>{i.source}</span>
                </div>
                <div className="min-w-0">
                  <a href={i.url} target="_blank" rel="noreferrer" className="inline-flex items-start gap-1.5 text-[17px] font-medium leading-6 hover:text-signal"><span className="line-clamp-2">{i.title}</span><ExternalLink className="mt-1.5 size-3.5 shrink-0 text-muted-foreground" /></a>
                  {i.why && <p className="mt-1 line-clamp-2 text-[15px] leading-6 text-muted-foreground">{i.why}</p>}
                  <p className="mt-1.5 text-[13.5px] text-muted-foreground">{[i.family, i.published && new Date(i.published).toISOString().slice(0, 10)].filter(Boolean).join(" · ")}{i.paid && <> · classified over x402 <ProofChip href={`https://hashscan.io/testnet/transaction/${encodeURIComponent(i.paid)}`} label="payment" className="ml-1" /></>}</p>
                </div>
                <div className="flex items-center gap-1.5 md:justify-end" role="img" aria-label={`severity ${i.severity} of 2`}>
                  {[0, 1, 2].map((k) => <i key={k} className={cn("size-3 rounded-full border", k < i.severity ? (i.severity >= 2 ? "border-warn bg-warn" : "border-signal bg-signal") : "border-hairline-strong")} />)}
                  <span className="ml-1 font-mono text-[13px] text-muted-foreground">sev {i.severity}</span>
                </div>
              </li>
            );
          })}
        </ul>
        {filtered.length > 8 && <button onClick={() => setAll(!all)} className={btn.secondary + " mt-4"}>{all ? "Show fewer" : `Show all ${filtered.length}`}</button>}
      </section>

      <section>
        <Head sub="Two statements from this week. A judge can check both against the primary source.">Why this level, today</Head>
        <div className="grid gap-5 md:grid-cols-2">
          <Frame label="US government · 2 Dec 2026">
            <p className="font-display text-[26px] leading-[1.15] md:text-[30px]">“Do not present an immediate and widespread threat”, yet industry should “expeditiously upgrade”.</p>
            <p className="mt-4 text-[16px] leading-7 text-muted-foreground">ONCD, NSA and CISA. Our watch agent classified it severity 2.</p>
            <div className="mt-5"><Chip href="https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities" label="CISA statement" /></div>
          </Frame>
          <Frame label="OpenAI and Anthropic · 5 Dec 2026">
            <p className="font-display text-[26px] leading-[1.15] md:text-[30px]">Weaknesses in some deployed crypto, none in NIST&apos;s post-quantum standards. Own migration moved to H1 2027.</p>
            <p className="mt-4 text-[16px] leading-7 text-muted-foreground">A joint statement by the two labs.</p>
            <div className="mt-5"><Chip href="https://openai.com/index/joint-statement-recent-advances-cryptography/" label="Joint statement" /></div>
          </Frame>
        </div>
      </section>

      <section>
        <Head sub="Real levels are the solid line. Drill levels are amber, labelled, and never join the real history.">Level history</Head>
        {!data ? <Skeleton className="h-56" /> : <History h={data.history} />}
      </section>

      <section>
        <Frame dark label="subscribe as an agent" right={<CopyButton text="curl -i https://bunker-delta-two.vercel.app/api/x402/threat" label="Copy" className="h-8 border-white/20 bg-transparent text-white/80 hover:text-white" />}>
          <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-center">
            <pre className="overflow-x-auto font-mono text-[14px] leading-7 md:text-[15px]"><code>$ curl -i https://bunker-delta-two.vercel.app/api/x402/threat{"\n"}<span className="text-[#ffb454]">HTTP/1.1 402 Payment Required</span></code></pre>
            <p className="font-display text-[56px] leading-none">$0.001</p>
          </div>
        </Frame>
      </section>
    </div>
  );
}

function Ladder({ level }: { level?: number }) {
  return (
    <Frame label="example">
      <Flow>
        {LEVELS.map((l) => (
          <Node key={l.n} tone={level === l.n ? undefined : undefined} active={level === l.n} className={cn("md:flex-1", level === l.n ? "border-2" : "opacity-90")}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-[44px] leading-none" style={{ color: l.color }}>{l.code}</span>
              {level === l.n && <span className="rounded-[3px] bg-ink px-2 py-0.5 font-mono text-[12px] text-bg">now</span>}
            </div>
            <p className="mt-1 text-[17px] font-medium" style={{ color: l.color }}>{l.label}</p>
            <p className="mt-2 text-[15px] leading-6 text-muted-foreground">{l.does}</p>
          </Node>
        ))}
      </Flow>
    </Frame>
  );
}

function History({ h }: { h: ThreatData["history"] }) {
  const real = [...h].filter((x) => !x.drill).reverse();
  const drill = [...h].filter((x) => x.drill).reverse();
  if (real.length === 0 && drill.length === 0) return <EmptyState title="No level recorded yet">The watch agent publishes its first level on its next tick.</EmptyState>;
  const all = [...real, ...drill];
  const t0 = Math.min(...all.map((x) => +new Date(x.at))), t1 = Math.max(Date.now(), ...all.map((x) => +new Date(x.at)));
  const W = 720, H = 220, L = 44, R = 12, T = 14, B = 34;
  const X = (t: string | number) => L + ((+new Date(t) - t0) / Math.max(1, t1 - t0)) * (W - L - R);
  const Y = (lv: number) => T + (1 - lv / 3) * (H - T - B);
  let d = "";
  real.forEach((p, i) => { d += i === 0 ? `M${X(p.at)} ${Y(p.level)}` : `H${X(p.at)}V${Y(p.level)}`; });
  if (real.length) d += `H${X(t1)}`;
  const fmt = (t: number) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return (
    <div className="overflow-x-auto rounded-[2px] border border-hairline-strong bg-surface p-3 md:p-5">
      <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[560px] w-full" role="img" aria-label={`Threat level history: ${real.length} real points and ${drill.length} drill points. Latest real level L${real.at(-1)?.level ?? "?"}.`}>
        {LEVELS.map((l) => (
          <g key={l.n}>
            <line x1={L} x2={W - R} y1={Y(l.n)} y2={Y(l.n)} stroke="var(--hairline)" />
            <text x={L - 8} y={Y(l.n) + 4} textAnchor="end" className="fill-muted-foreground font-mono text-[11px]">{l.code}</text>
          </g>
        ))}
        <path d={d} fill="none" stroke="var(--signal)" strokeWidth="2" />
        {real.map((p) => <circle key={p.at} cx={X(p.at)} cy={Y(p.level)} r="3.5" fill="var(--surface)" stroke="var(--signal)" strokeWidth="1.8"><title>{`L${p.level}, score ${p.score}, ${ago(p.at)}${p.seq ? `, HCS #${p.seq}` : ""}`}</title></circle>)}
        {drill.map((p) => (
          <g key={p.at}><rect x={X(p.at) - 4} y={Y(p.level) - 4} width="8" height="8" fill="var(--surface)" stroke="var(--warn)" strokeWidth="1.6" strokeDasharray="2 1.5" /><text x={X(p.at) + 8} y={Y(p.level) + 4} className="fill-warn font-mono text-[10px] font-semibold">DRILL</text><title>{`Drill: L${p.level}, ${ago(p.at)} (not real)`}</title></g>
        ))}
        <text x={L} y={H - 8} className="fill-muted-foreground font-mono text-[11px]">{fmt(t0)}</text>
        <text x={W - R} y={H - 8} textAnchor="end" className="fill-muted-foreground font-mono text-[11px]">{fmt(t1)} (now)</text>
      </svg>
      <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[14px] text-muted-foreground"><span className="inline-flex items-center gap-1.5"><i className="size-2 rounded-full border-2 border-signal" /> real level</span><span className="inline-flex items-center gap-1.5"><i className="size-2 border border-dashed border-warn" /> drill, not real</span><span>Times are local.</span></p>
    </div>
  );
}
