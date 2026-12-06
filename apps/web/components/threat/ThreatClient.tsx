"use client";

import { useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import { LEVELS, ago, useLive, type ThreatData } from "@/lib/ui/live";
import { CodeBlock, DataTag, EmptyState, H2, Panel, ProofChip, Skeleton, Tabs } from "@/components/kit";
import { ThreatGauge } from "./ThreatGauge";
import { LevelGlyph } from "@/components/site/ThreatChip";
import { cn } from "@/lib/utils";

const SRC_GROUP: Record<string, string> = { cisa: "Official", nsa: "Official", nist: "Official", arxiv: "Papers", iacr: "Papers", eprint: "Papers" };

export function ThreatClient() {
  const { data, stale, error, refresh } = useLive<ThreatData>("/api/data/threat", 20000);
  const [tab, setTab] = useState("all");
  const items = data?.items ?? [];
  const groups = useMemo(() => {
    const g: Record<string, number> = { all: items.length };
    for (const i of items) { const k = SRC_GROUP[i.source.toLowerCase()] ?? "Other"; g[k] = (g[k] ?? 0) + 1; }
    return g;
  }, [items]);
  const shown = items.filter((i) => tab === "all" || (SRC_GROUP[i.source.toLowerCase()] ?? "Other") === tab);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
      <div className="order-2 grid content-start gap-10 lg:order-1">
        <section>
          <H2 sub="Real levels are the solid line. Drill levels are separate, amber and labelled, and never join the real history.">Level history</H2>
          {!data ? <Skeleton className="h-56" /> : <History h={data.history} />}
        </section>
        <section>
          <H2 sub="Every item carries its source link. Severity is the classifier's score, 0 to 2.">Evidence</H2>
          <div className="mb-4"><Tabs value={tab} onChange={setTab} tabs={Object.entries(groups).map(([id, count]) => ({ id, label: id === "all" ? "All" : id, count }))} /></div>
          {error && !data && <EmptyState title="Evidence did not load" action={<button onClick={() => refresh()} className="text-signal underline underline-offset-4">Retry</button>} />}
          {data && shown.length === 0 && <EmptyState title="No evidence in this group">The watch agent has not classified any item from this source yet.</EmptyState>}
          <ul className="grid gap-2.5">
            {shown.map((i, n) => (
              <li key={i.url} className="fade-up rounded-lg border border-hairline bg-surface p-4" style={{ animationDelay: `${Math.min(n, 6) * 60}ms` }}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-muted-foreground">
                  <span className="rounded-sm border border-hairline-strong px-1.5 font-mono uppercase">{i.source}</span>
                  <span className={cn("font-mono", i.severity >= 2 ? "text-warn" : "")}>severity {i.severity}</span>
                  {i.family && <span>{i.family}</span>}
                  {i.published && <span>{new Date(i.published).toISOString().slice(0, 10)}</span>}
                </div>
                <a href={i.url} target="_blank" rel="noreferrer" className="mt-1.5 inline-flex items-start gap-1.5 text-[16px] font-medium leading-6 hover:text-signal">{i.title}<ExternalLink className="mt-1.5 size-3.5 shrink-0 text-muted-foreground" /></a>
                {i.why && <p className="mt-1 text-[14px] leading-6 text-muted-foreground">{i.why}</p>}
                {i.paid && <p className="mt-2 text-[12.5px] text-muted-foreground">Classified by Rhizo, paid over x402: <ProofChip href={`https://hashscan.io/testnet/transaction/${encodeURIComponent(i.paid)}`} label="the payment" /></p>}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <H2 sub="What a judge can check against the primary sources.">Why this level, today</H2>
          <div className="grid gap-4 md:grid-cols-2">
            <Panel title="US government, 2 Dec 2026"><p className="text-[14.5px] leading-6">ONCD, NSA and CISA: recent advances “do not present an immediate and widespread threat”, yet industry should “expeditiously upgrade”. Our watch agent classified this statement as severity 2.</p><div className="mt-3"><ProofChip href="https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities" label="CISA statement" /></div></Panel>
            <Panel title="OpenAI and Anthropic, 5 Dec 2026"><p className="text-[14.5px] leading-6">The labs found weaknesses in some deployed cryptography, say they do not affect NIST&apos;s post-quantum standards, and are moving their own migration to the first half of 2027.</p><div className="mt-3"><ProofChip href="https://openai.com/index/joint-statement-recent-advances-cryptography/" label="Joint statement" /></div></Panel>
          </div>
        </section>
      </div>

      <aside className="order-1 grid content-start gap-5 lg:sticky lg:top-24 lg:order-2 lg:self-start">
        <ThreatGauge data={data} stale={stale} />
        {data?.current.market && (
          <Panel title="Market odds" right={<DataTag at={data.current.as_of} />}>
            <p className="tabular text-[40px] font-medium leading-none tracking-[-0.02em]">{(data.current.market.probability * 100).toFixed(1)}%</p>
            <p className="mt-2 text-[13.5px] leading-5 text-muted-foreground">Polymarket: a quantum computer breaks Bitcoin by end-2027. One input to the score, never a veto.</p>
            <div className="mt-3"><ProofChip href={data.current.market.url} label="Polymarket" /></div>
          </Panel>
        )}
        <Panel title="What each level does" pad={false}>
          <ul>
            {LEVELS.map((l) => (
              <li key={l.n} className={cn("flex gap-3 border-b border-hairline px-4 py-3 last:border-b-0", data?.current.level === l.n && "bg-brand-soft")}>
                <LevelGlyph n={l.n} className="mt-1 size-3 shrink-0" />
                <p className="text-[13.5px] leading-5"><b className="font-medium">{l.code} {l.label}.</b> <span className="text-muted-foreground">{l.does}</span></p>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Subscribe as an agent">
          <p className="mb-3 text-[13.5px] leading-5 text-muted-foreground">The signed level costs $0.001 over x402.</p>
          <CodeBlock lang="shell" code={`curl -i https://bunker-delta-two.vercel.app/api/x402/threat`} />
        </Panel>
        {data?.current.hcs_seq != null && <div className="flex flex-wrap gap-2"><ProofChip href="https://hashscan.io/testnet/topic/0.0.11757064" label={`HCS threat #${data.current.hcs_seq}`} /><ProofChip href="https://sepolia.app.ens.domains/watch.bunkerdesk.eth" label="ENS threat.level" /></div>}
      </aside>
    </div>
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
    <div className="overflow-x-auto rounded-lg border border-hairline bg-surface p-3 md:p-4">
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
      <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[12.5px] text-muted-foreground"><span className="inline-flex items-center gap-1.5"><i className="size-2 rounded-full border-2 border-signal" /> real level</span><span className="inline-flex items-center gap-1.5"><i className="size-2 border border-dashed border-warn" /> drill, not real</span><span>Times are local.</span></p>
    </div>
  );
}
