"use client";
import { useEffect, useState } from "react";
import { Check, X, Loader2, Minus, UserRound } from "lucide-react";
import { toast } from "sonner";
import { DataTag, EmptyState, H2, Panel, ProofChip, Skeleton } from "@/components/kit";
import { ago, useLive } from "@/lib/ui/live";
import { cn } from "@/lib/utils";

type Step = { id: string; label: string; status: "idle" | "running" | "done" | "failed" | "needs_owner"; at?: string; detail?: string; proofs: { label: string; url: string }[] };
type Attempt = { id: string; attempt: string; chain: string; expected: string; result: string; error_code?: string; url?: string };
type Drill = { as_of: string; active: boolean; level: { real: number | null; shown: number | null }; steps: Step[]; attacker: Attempt[]; call: { status: string; at?: string } };
const SERVER = ["level", "rotate", "tighten", "exit"];
const CHAINS = [["hedera", "Hedera"], ["base", "Base Sepolia"], ["ens", "ENS Sepolia"]] as const;

export function DrillClient() {
  const { data: d, error, refresh } = useLive<Drill>("/api/data/drill", 3000);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => setToken(sessionStorage.getItem("bk-op") ?? ""), []);
  async function run(step: string) {
    setBusy(step);
    try {
      const r = await fetch(`/api/drill/${step}`, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: "{}" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) toast.error(j?.error?.detail ?? `Step failed (${r.status})`); else toast.success(`${step} done`);
      refresh();
    } finally { setBusy(null); }
  }
  if (error && !d) return <EmptyState title="Drill state unavailable">The drill route did not answer.</EmptyState>;
  if (!d) return <Skeleton className="h-64" />;
  const done = d.steps.filter((s) => s.status === "done").length;
  return (
    <div className="grid gap-10">
      <div className="rounded-lg border border-warn/50 bg-warn-soft px-4 py-3 text-[14px] text-warn" role="status">
        <b className="font-semibold">DRILL.</b> {d.active ? "A drill is active. Everything below is labelled and carries drill: true." : "No drill is running. This is the last drill result."} Real threat level: {d.level.real != null ? `L${d.level.real}` : "unknown"}, shown: {d.level.shown != null ? `L${d.level.shown}` : "unknown"}.
      </div>

      <section>
        <H2 sub="The attacker holds the old key. Each step below is something that has to happen, and each links to its proof.">The drill, step by step</H2>
        <div className="mb-3 flex items-center gap-3 text-[13px] text-muted-foreground"><span className="font-mono text-signal">{done}/{d.steps.length}</span><span className="h-[3px] max-w-[260px] flex-1 bg-hairline-strong"><span className="block h-full bg-signal transition-[width] duration-500" style={{ width: `${(done / d.steps.length) * 100}%` }} /></span><DataTag kind="drill" /></div>
        <ol className="overflow-hidden rounded-lg border border-hairline bg-surface">
          {d.steps.map((s, i) => (
            <li key={s.id} className="grid gap-x-4 gap-y-2 border-b border-hairline px-4 py-4 last:border-b-0 grid-cols-[28px_minmax(0,1fr)] md:grid-cols-[32px_minmax(0,1fr)_auto]">
              <span className={cn("flex size-7 items-center justify-center rounded-full text-[12px]", s.status === "done" ? "bg-good-soft text-good" : s.status === "failed" ? "bg-risk-soft text-risk" : s.status === "running" ? "bg-brand-soft text-signal" : s.status === "needs_owner" ? "bg-warn-soft text-warn" : "bg-surface-2 text-muted-foreground")}>
                {s.status === "done" ? <Check className="size-4" strokeWidth={2.5} /> : s.status === "failed" ? <X className="size-4" strokeWidth={2.5} /> : s.status === "running" ? <Loader2 className="size-4 animate-spin" /> : s.status === "needs_owner" ? <UserRound className="size-4" /> : <Minus className="size-4" />}
              </span>
              <div className="min-w-0"><p className="text-[17px] leading-6 md:text-[18px]"><span className="mr-1.5 font-mono text-[12px] text-muted-foreground">{i + 1}</span>{s.label}</p><p className="text-[12.5px] text-muted-foreground">{s.status === "needs_owner" ? "needs the owner" : s.status}{s.at ? ` · ${ago(s.at)}` : ""}{s.detail ? ` · ${s.detail}` : ""}</p>
                {s.proofs.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{s.proofs.map((p) => <ProofChip key={p.url} href={p.url} label={p.label} />)}</div>}</div>
              {token && SERVER.includes(s.id) && <button disabled={!!busy} onClick={() => run(s.id)} className="col-span-2 h-11 self-start rounded-[3px] border md:col-span-1 md:h-10 border-hairline-strong px-3 text-[13px] hover:border-ink/40 disabled:opacity-50">{busy === s.id ? "Running…" : "Run"}</button>}
            </li>
          ))}
        </ol>
        <details className="mt-3 text-[13px] text-muted-foreground"><summary className="cursor-pointer">Operator controls</summary>
          <div className="mt-2 flex flex-wrap items-center gap-2"><input type="password" value={token} onChange={(e) => { setToken(e.target.value); sessionStorage.setItem("bk-op", e.target.value); }} placeholder="Operator token (stays in this tab)" className="h-10 w-72 max-w-full rounded-[3px] border border-hairline-strong bg-surface px-3 font-mono text-[13px]" /></div>
          <p className="mt-2">Lockdown, ENS, alert, owner-cancel, regrow and the attacker bot run from the laptop: <code className="font-mono">pnpm tsx scripts/demo/drill-run.ts</code>.</p>
        </details>
      </section>

      <section>
        <H2 sub="The attacker's attempts, one column per chain. Rejected is good: it means the system worked.">Attacker attempts</H2>
        {d.attacker.length === 0 ? <EmptyState title="No attempts yet">Run the attacker from the laptop: pnpm tsx scripts/demo/drill-attacker.ts --all. Results appear here as they land, each with its revert transaction.</EmptyState> : (
          <div className="grid gap-4 lg:grid-cols-3">
            {CHAINS.map(([k, label]) => (
              <Panel key={k} title={label} right={<DataTag kind="drill" />} pad={false}>
                <ul>{d.attacker.filter((a) => a.chain.toLowerCase().startsWith(k)).map((a, i) => {
                  const rejected = /reject|revert|denied/i.test(a.result);
                  return (
                    <li key={a.id} className="stamp-in border-b border-hairline px-4 py-3.5 last:border-b-0" style={{ animationDelay: `${i * 150}ms` }}>
                      <p className="text-[14px]">{a.attempt}</p><p className="mt-0.5 text-[12.5px] text-muted-foreground">expected: {a.expected}</p>
                      <p className="mt-1.5 flex flex-wrap items-center gap-2"><span className={cn("rounded-sm border px-1.5 font-mono text-[11.5px] font-semibold", rejected ? "border-good text-good" : "border-risk text-risk")}>{rejected ? "REJECTED" : "ALLOWED: a gap"}</span>{a.error_code && <span className="font-mono text-[12px] text-muted-foreground">{a.error_code}</span>}{a.url && <ProofChip href={a.url} label="tx" />}</p>
                    </li>
                  );
                })}</ul>
              </Panel>
            ))}
          </div>
        )}
      </section>
      <p className="text-[13px] text-muted-foreground">Owner call: {d.call.status}{d.call.at ? ` · ${ago(d.call.at)}` : ""}. The call dials the owner&apos;s own number only.</p>
    </div>
  );
}
