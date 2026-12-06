"use client";
import { useEffect, useState } from "react";
import { Check, X, Loader2, Minus, UserRound, Lock, Phone, RotateCcw } from "lucide-react";
import "./drill.css";
import { toast } from "sonner";
import { DataTag, EmptyState, H2, Panel, ProofChip, Skeleton } from "@/components/kit";
import { ago, useLive } from "@/lib/ui/live";
import { cn } from "@/lib/utils";

type Step = { id: string; label: string; status: "idle" | "running" | "done" | "failed" | "needs_owner"; at?: string; detail?: string; proofs: { label: string; url: string }[] };
type Attempt = { id: string; attempt: string; chain: string; expected: string; result: string; error_code?: string; url?: string };
type Drill = { as_of: string; active: boolean; level: { real: number | null; shown: number | null }; steps: Step[]; attacker: Attempt[]; call: { status: string; at?: string } };
const SERVER = ["level", "rotate", "tighten", "exit"];
const CHAINS = [["hedera", "Hedera"], ["base", "Base Sepolia"], ["ens", "ENS Sepolia"]] as const;

const ORDER = ["level", "rotate", "tighten", "exit", "lockdown", "ens", "alert", "owner-cancel", "regrow"];
const NODE_STEPS = { gauge: ["level", "rotate", "tighten"], exit: ["exit"], fleet: ["lockdown", "owner-cancel"], ens: ["ens"], phone: ["alert"], regrow: ["regrow"] } as const;

function Corners() { return <><i className="c tl" /><i className="c tr" /><i className="c bl" /><i className="c br" /></>; }

/** Animated architecture diagram: lights up from the polled drill data, or from a local replay (labelled). */
function Diagram({ d }: { d: Drill }) {
  const [rp, setRp] = useState<number | null>(null); // replay index into ORDER
  useEffect(() => {
    if (rp === null) return;
    if (rp > ORDER.length) { setRp(null); return; }
    const t = window.setTimeout(() => setRp((v) => (v === null ? null : v + 1)), 1300);
    return () => window.clearTimeout(t);
  }, [rp]);
  const status = (id: string): Step["status"] => {
    if (rp !== null) { const i = ORDER.indexOf(id); return i < rp ? "done" : i === rp ? "running" : "idle"; }
    return d.steps.find((x) => x.id === id)?.status ?? "idle";
  };
  const group = (ids: readonly string[]): Step["status"] => {
    const ss = ids.map(status);
    return ss.every((x) => x === "done") ? "done" : ss.includes("failed") ? "failed" : ss.includes("running") ? "running" : ss.includes("needs_owner") ? "needs_owner" : ss.some((x) => x === "done") ? "running" : "idle";
  };
  const level = status("level") === "done" ? 3 : (d.level.shown ?? d.level.real ?? 0);
  const gs = group(NODE_STEPS.gauge), ex = status("exit"), fl = group(NODE_STEPS.fleet), en = status("ens"), ph = status("alert"), rg = status("regrow");
  const lockOn = status("lockdown") === "done";
  const none = d.steps.every((x) => x.status === "idle");
  return (
    <div className="dx-panel dx-diagram" data-testid="drill-diagram"><Corners />
      <div className="dx-head">
        <div><p className="dx-tag">{rp !== null ? "REPLAY, illustrative order" : none ? "Idle: no drill running" : d.active ? "LIVE DRILL" : "Last drill"}</p>
          <p className="dx-big" style={{ marginTop: 6 }}>Quantum scare, step by step</p></div>
        <button className="dx-btn" onClick={() => setRp(0)} data-testid="replay"><RotateCcw className="mr-1.5 inline size-3.5" aria-hidden />Replay {none ? "the drill" : "last drill"}</button>
      </div>
      <div className="dx-grid">
        <div className="dx-node w4" data-s={gs}><h4>1. Threat gauge</h4>
          <div className="dx-gauge" aria-label={`Threat level ${level}`}>{[0, 1, 2, 3].map((l) => <span key={l} data-on={l <= level ? 1 : 0} data-hot={l === 3 && level >= 3 ? 1 : 0}>L{l}</span>)}</div>
          <p className="s">DRILL · real L{d.level.real ?? "?"}, shown L{level}</p></div>
        <div className="dx-node w4" data-s={ex}><h4>2. Guard fires the exit (Hedera)</h4>
          <div className="dx-move"><span className="a" data-on={ex === "done" ? 0 : 1}>vault A</span><span className="dx-rail"><i data-go={ex === "running" || ex === "done" ? 1 : 0} /></span><span className="a" data-on={ex === "done" ? 1 : 0}>sealed-1 B</span></div>
          <p className="s">{ex === "done" ? "funds moved A to B" : ex === "running" ? "moving..." : "waiting for level 3"}</p></div>
        <div className="dx-node w4" data-s={fl}><h4>3. Bloxchain fleet</h4>
          <div className="dx-locks">{[0, 1, 2, 3].map((i) => <span key={i} className="dx-lock" data-on={lockOn ? 1 : 0}><Lock className="size-4" aria-hidden /></span>)}</div>
          <p className="s">{lockOn ? "fleet locked" : "open"}{status("owner-cancel") === "done" ? " · attacker's request cancelled by the owner's phone" : ""}</p></div>
        <div className="dx-node w4" data-s={en}><h4>4. ENS status</h4><span className="dx-ens" data-on={en === "done" ? 1 : 0}>pq.status = {en === "done" ? "evacuating" : "ok"}</span><p className="s">{en === "done" ? "flipped on-chain" : "unchanged"}</p></div>
        <div className="dx-node w4" data-s={ph}><h4><span className="dx-ring" data-go={ph === "running" || ph === "done" ? 1 : 0}><Phone className="size-4" aria-hidden /></span> 5. Owner&apos;s phone rings</h4><p className="s">{d.call.status === "idle" && ph !== "done" ? "not called" : ph === "done" ? "called" : d.call.status}</p></div>
        <div className="dx-node w4" data-s={rg}><h4>6. Guard identity regrown</h4><p className="s">{rg === "done" ? "pq.key revealed, next committed" : "pending"}</p></div>
      </div>
    </div>
  );
}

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
      <div className="dx-banner" role="status">
        <b>DRILL</b>
        <span>{d.active ? "A drill is active. Everything below is labelled and carries drill: true." : "No drill is running. This is the last drill result."} Real threat level: {d.level.real != null ? `L${d.level.real}` : "unknown"}, shown: {d.level.shown != null ? `L${d.level.shown}` : "unknown"}. Nothing here is mixed into real data.</span>
      </div>
      <Diagram d={d} />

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
        <H2 sub="DRILL: five attempts with the old key, one column per chain. Rejected is good: it means the system worked.">Attacker attempts</H2>
        {d.attacker.length === 0 ? <EmptyState title="No attempts yet">Run the attacker from the laptop: pnpm tsx scripts/demo/drill-attacker.ts --all. Results appear here as they land, each with its revert transaction.</EmptyState> : (
          <div className="dx-att">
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
