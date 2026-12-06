"use client";
import { DataTag, EmptyState, ProofChip, Skeleton } from "@/components/kit";
import { Chip, Flow, Frame, Head, Node, VisStyles } from "@/components/check/vis";
import { ago, useLive, usd } from "@/lib/ui/live";
import { cn } from "@/lib/utils";

type Graph = { agent: string; role: string; llm: boolean; nodes: string[]; edges: string[][]; current: { run_id: string; node: string; status: string; trigger: string; finished_at: string } | null; runs_total: number; runs_24h: number; failed_24h: number; spend_24h_micro_usdc: string; paid_calls_24h: number; last?: { proposal?: { action: string; reason: string }; verdict?: { rule: string; allowed: boolean } } };
type Agents = {
  as_of: string; worker: { name: string; age_s: number; uptime_s: number };
  graphs: Graph[];
  recent_runs: { id: string; agent: string; trigger: string; status: string; node: string; started_at: string; error: string | null }[];
  refusals: { at: string; kind: string; rule: string; tool: string; agent: string; detail: string }[];
  purchases: { at: string; ok: boolean; tx: string; url: string; agent: string; items: number; amount: string; reason: string; decidedBy: string }[];
  scores: { decision_id: string; agent: string; score: number; note: string; at: string }[];
  economics: { prices: Record<string, string>; unit: { service: string; price: string; cost: string; margin: number; basis: string }[]; break_even: { checks_per_day: number; fixed_per_day_usd: number; margin_per_check_usd: number }; adaptations: { at: string; to: string; from: string; reason: string; service: string; margin_after: number; hcs?: { url?: string } }[] };
};

export function AgentsClient() {
  const { data: d, error, stale } = useLive<Agents>("/api/data/agents", 15000);
  if (error && !d) return <EmptyState title="Agent data did not load" />;
  if (!d) return <div className="grid gap-4"><Skeleton className="h-48" /><Skeleton className="h-64" /></div>;
  return (
    <div className="grid gap-16 md:gap-24"><VisStyles />
      <section>
        <Head sub="Each agent is one graph: observe, reason, policy gate, act, record. The lit node is where its last run ended.">Four agents, one loop</Head>
        <div className="grid gap-5">
          {d.graphs.map((g) => (
            <Frame key={g.agent} label={g.llm ? "uses an LLM" : "no LLM, on purpose"} right={<DataTag at={g.current?.finished_at} stale={stale} />}>
              <p className="font-display text-[36px] leading-none md:text-[44px]">{g.agent}</p>
              <p className="mt-2 max-w-[60ch] text-[16px] leading-7 text-muted-foreground">{g.role}</p>
              <Flow className="mt-6">
                {g.nodes.map((n) => {
                  const on = g.current?.node === n;
                  return <Node key={n} active={on} tone={on ? "brand" : undefined} className={cn("md:flex-1 md:text-center", on && "border-2 bg-brand-soft")}><span className={cn("font-mono text-[15px]", on ? "font-semibold text-signal" : "text-muted-foreground")}>{on && <i className="bk-pulse mr-2 inline-block size-2 rounded-full bg-signal align-middle" />}{n}</span></Node>;
                })}
              </Flow>
              <dl className="mt-6 grid grid-cols-3 gap-3">
                <div><dt className="text-[14px] text-muted-foreground">Runs, 24 h</dt><dd className="tabular font-display text-[40px] leading-none">{g.runs_24h}</dd></div>
                <div><dt className="text-[14px] text-muted-foreground">Failed</dt><dd className={cn("tabular font-display text-[40px] leading-none", g.failed_24h && "text-risk")}>{g.failed_24h}</dd></div>
                <div><dt className="text-[14px] text-muted-foreground">Paid calls</dt><dd className="tabular font-display text-[40px] leading-none">{g.paid_calls_24h}</dd></div>
              </dl>
              {g.last?.proposal && <p className="mt-5 border-t border-hairline pt-4 text-[15px] leading-6 text-muted-foreground">Last proposal: <span className="text-ink">{g.last.proposal.action}</span>, {g.last.proposal.reason}. Policy: <b className={g.last.verdict?.allowed ? "text-good" : "text-risk"}>{g.last.verdict?.allowed ? "allowed" : "refused"}</b> ({g.last.verdict?.rule}).</p>}
            </Frame>
          ))}
        </div>
      </section>

      <section>
        <Head sub="A policy gate sits before every transfer. When an agent proposed something outside the committed list, the gate refused it. These are real refusals.">Refused by the gate</Head>
        {d.refusals.length === 0 ? <EmptyState title="No refusals yet">Nothing proposed has hit the gate.</EmptyState> : (
          <ul className="grid gap-2.5">{d.refusals.map((r) => (
            <li key={r.at} className="rounded-[3px] border border-good/40 bg-good-soft px-4 py-3.5 text-[16px] leading-7"><span className="font-mono text-[13.5px] text-good">refused · {r.rule}</span> <span className="text-muted-foreground">{ago(r.at)} · {r.agent} · {r.tool}</span><p>{r.detail}</p></li>
          ))}</ul>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <Head>What it bought</Head>
          {d.purchases.length === 0 ? <EmptyState title="No purchases yet" /> : d.purchases.map((p) => (
            <Frame key={p.tx} label={`${p.agent} bought a data feed`} right={<ProofChip href={`https://hashscan.io/testnet/transaction/${encodeURIComponent(p.tx)}`} label="payment" />}>
              <p className="text-[16px] leading-7">{p.reason}</p><p className="mt-2 font-mono text-[12px] text-muted-foreground">{p.url} · {Number(p.amount) / 1e6} USDC · decided by {p.decidedBy} · {ago(p.at)}</p>
            </Frame>
          ))}
        </section>
        <section>
          <Head>Scored decisions</Head>
          {d.scores.length === 0 ? <EmptyState title="Nothing scored yet" /> : <ul className="grid gap-2.5">{d.scores.map((s) => <li key={s.decision_id} className="rounded-[3px] border border-hairline-strong bg-surface px-4 py-3.5 text-[16px] leading-7"><span className="font-mono text-[13.5px] text-muted-foreground">{s.agent} · score {s.score} · {ago(s.at)}</span><p>{s.note}</p></li>)}</ul>}
        </section>
      </div>

      <section>
        <Head sub="Prices follow measured cost. An agent changed one price, with its reason posted on HCS.">Pricing that adapts</Head>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {d.economics.unit.map((u) => <Frame key={u.service} label={u.service}><p className="tabular font-display text-[56px] leading-none">{Math.round(u.margin * 100)}%</p><p className="mt-1 text-[14px] text-muted-foreground">margin</p><p className="mt-3 text-[14px] leading-5 text-muted-foreground">{usd(Number(u.price) / 1e6, 4)} price, {usd(Number(u.cost) / 1e6, 4)} cost</p></Frame>)}
        </div>
        {d.economics.adaptations.map((a) => <p key={a.at} className="mt-4 rounded-[3px] border border-hairline-strong bg-surface px-4 py-3.5 text-[16px] leading-7"><b className="font-medium">{a.service}: {Number(a.from) / 1e6} to {Number(a.to) / 1e6} USDC.</b> {a.reason} <span className="text-muted-foreground">({ago(a.at)})</span></p>)}
        <p className="mt-4 text-[15px] text-muted-foreground">Break-even: about {d.economics.break_even.checks_per_day} Checks a day cover {usd(d.economics.break_even.fixed_per_day_usd)} fixed daily cost at {usd(d.economics.break_even.margin_per_check_usd, 4)} margin each.</p>
      </section>

      <section>
        <Head>Recent runs</Head>
        <div className="overflow-hidden rounded-[2px] border border-hairline-strong bg-surface"><ul>{d.recent_runs.slice(0, 12).map((r) => (
          <li key={r.id} className="grid grid-cols-[80px_1fr_auto] items-center gap-3 border-b border-hairline px-4 py-3 text-[15px] last:border-b-0"><span className="font-medium">{r.agent}</span><span className="truncate font-mono text-[13.5px] text-muted-foreground">{r.trigger} → {r.node}</span><span className={cn("font-mono text-[13.5px]", r.status === "done" ? "text-good" : "text-warn")}>{r.status} · {ago(r.started_at)}</span></li>
        ))}</ul></div>
      </section>
    </div>
  );
}
