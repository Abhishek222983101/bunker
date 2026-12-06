"use client";
import { Check, X } from "lucide-react";
import {DataTag, EmptyState, ProofChip, Skeleton } from "@/components/kit";
import { Card, Head, VisStyles } from "@/components/check/vis";
import { ago, useLive } from "@/lib/ui/live";
import { cn } from "@/lib/utils";

type Probe = { as_of: string; checks: { name: string; url: string; ok: boolean; ms: number; status: number }[] };
type Status = { watch: { last_tick: number; age_s: number; error: string | null; steps: { score?: { level: number; score: number }; trigger?: string } } | null; worker: { worker: string; age_s: number } | null; healthy: boolean };
type Agents = { worker: { name: string; commit: string; age_s: number; uptime_s: number; cursors: { polls: number; errors: number; runs: Record<string, { last: string; runs: number; failed: number }> } }; graphs: { agent: string; role: string; llm: boolean; nodes: string[]; current: { node: string; status: string; trigger: string; finished_at: string } | null; runs_24h: number; failed_24h: number }[] };
type Fleet = { as_of: string; topics: { name: string; id: string; last_seq: number; links: { hashscan: string } }[] };

function Light({ ok, label, sub, href }: { ok: boolean | undefined; label: string; sub?: React.ReactNode; href?: string }) {
  return (
    <li className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3.5 last:border-b-0">
      <span className="flex min-w-0 items-center gap-3">
        <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full", ok === undefined ? "bg-surface-2" : ok ? "bg-good-soft text-good" : "bg-risk-soft text-risk")}>
          {ok === undefined ? <i className="size-1.5 rounded-full bg-muted-foreground" /> : ok ? <Check className="size-3.5" strokeWidth={2.5} /> : <X className="size-3.5" strokeWidth={2.5} />}
        </span>
        <span className="min-w-0"><span className="block text-[15px]">{label}</span>{sub && <span className="block truncate text-[14px] text-muted-foreground">{sub}</span>}</span>
      </span>
      {href && <ProofChip href={href} label="open" className="hidden shrink-0 sm:inline-flex" />}
    </li>
  );
}

export function StatusClient() {
  const st = useLive<Status>("/api/data/status", 10000);
  const ag = useLive<Agents>("/api/data/agents", 15000);
  const pr = useLive<Probe>("/api/status/probe", 20000);
  const fl = useLive<Fleet>("/api/data/fleet", 20000);
  const w = ag.data?.worker;
  const allOk = !!st.data?.healthy && !!pr.data?.checks.every((c) => c.ok);
  const loading = !st.data && !ag.data;
  return (
    <div className="grid gap-16 md:gap-24"><VisStyles />
      <Card tone={loading ? undefined : allOk ? "good" : "warn"} className="fade-up">
        {loading ? <Skeleton className="h-10" /> : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-display text-[40px] leading-none md:text-[64px]">{allOk ? "All systems running." : "Something needs a look."}</p>
            <DataTag at={pr.data?.as_of} stale={pr.stale} />
          </div>
        )}
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <section>
          <Head>Agents</Head>
          <Card pad={false}>
            <ul>
              <Light ok={w ? w.age_s < 120 : undefined} label={w ? `Worker ${w.name}` : "Worker"} sub={w ? `heartbeat ${w.age_s} s ago · up ${Math.round(w.uptime_s / 3600 * 10) / 10} h · ${w.cursors.polls.toLocaleString("en-US")} polls · ${w.cursors.errors} errors` : "reading…"} href="https://bunker-worker-production.up.railway.app/healthz" />
              {ag.data?.graphs.map((g) => (
                <Light key={g.agent} ok={!!g.current && g.current.status !== "failed"} label={`${g.agent}${g.llm ? "" : " (no LLM, on purpose)"}`} sub={g.current ? `last run ${ago(g.current.finished_at)} · ${g.current.trigger} · ${g.runs_24h} runs in 24 h, ${g.failed_24h} failed` : "no run yet"} href="/agents" />
              ))}
              <Light ok={st.data?.watch ? !st.data.watch.error && st.data.watch.age_s < 3 * 3600 : undefined} label="Watch tick (GitHub watchdog)" sub={st.data?.watch ? `tick #${st.data.watch.last_tick}, ${st.data.watch.age_s} s ago${st.data.watch.steps.score ? `, level ${st.data.watch.steps.score.level}` : ""}` : "no tick yet"} />
            </ul>
          </Card>
        </section>
        <section>
          <Head>Chains and services</Head>
          <Card pad={false}>
            <ul>
              {pr.data?.checks.map((c) => <Light key={c.name} ok={c.ok} label={c.name} sub={`${c.ok ? "reachable" : "not reachable"} · ${c.ms} ms`} />)}
              {!pr.data && <li className="p-4"><Skeleton className="h-24" /></li>}
              {fl.data && <Light ok label="Hedera HCS topics" sub={fl.data.topics.map((t) => `${t.name} #${t.last_seq}`).join(" · ")} href={fl.data.topics[0]?.links.hashscan} />}
            </ul>
          </Card>
          {pr.error && !pr.data && <div className="mt-3"><EmptyState title="Probes did not run" /></div>}
        </section>
      </div>
      <div className="flex flex-wrap gap-2"><ProofChip href="/api/health" label="/api/health" /><ProofChip href="/api/data/status" label="/api/data/status" /><ProofChip href="/api/data/agents" label="/api/data/agents" /></div>
    </div>
  );
}
