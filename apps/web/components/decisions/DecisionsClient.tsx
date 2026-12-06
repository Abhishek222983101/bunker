"use client";
import { useState } from "react";
import { Check, X } from "lucide-react";
import { DataTag, EmptyState, H2, Panel, ProofChip, Skeleton, Stat, Tabs } from "@/components/kit";
import { ago, useLive, usd } from "@/lib/ui/live";
import { cn } from "@/lib/utils";

type Decision = {
  id: string; at: string; agent: string; kind: string; trigger: string;
  inputs: { name: string; value: string | number; source: string; at: string; url?: string }[];
  options: { action: string; expected_value: number | string; why: string }[];
  rejected: { action: string; reason: string }[];
  choice: { action: string; amount?: string | number; asset?: string };
  reasons: string[];
  policy: { rule_version: string; checks: { rule: string; ok: boolean; detail: string }[] };
  naive_rule?: { choice: string; differs: boolean };
  txs: { label: string; url: string }[];
  hcs: { topic: string; seq: number; url: string } | null;
  score?: { expected: number | string; realised: number | string; at: string; url?: string };
  drill: boolean;
};
type Cfo = { as_of: string; balances: { asset: string; amount: string | number; usd?: number }[]; prices: { chainlink: { value: number | string; at: string; url: string }; saucerswap: { quote: number | string; at: string } }; bonzo: { health_factor: number | string; deposits: number | string; borrows: number | string; reserves_count: number }; threat: { level: number; seq: number; url: string }; last_decision_id?: string };

/** choice.amount arrives in the smallest unit (HBAR tinybars, USDC micro). Show whole units, trimmed. */
export function fmtChoice(amount: string | number | undefined, asset?: string): string {
  if (amount === undefined || amount === "") return "";
  const a = (asset ?? "").toUpperCase();
  const dec = a === "HBAR" ? 8 : a === "USDC" || a === "0.0.429274" || a === "0.0.5449" ? 6 : 0;
  let n: bigint;
  try { n = BigInt(String(amount)); } catch { return `${amount} ${asset ?? ""}`.trim(); }
  const base = 10n ** BigInt(dec);
  const frac = dec ? (n % base).toString().padStart(dec, "0").replace(/0+$/, "") : "";
  const label = a === "0.0.429274" || a === "0.0.5449" ? "USDC" : asset ?? "";
  return `${(n / base).toLocaleString("en-US")}${frac ? "." + frac.slice(0, 4) : ""} ${label}`.trim();
}

export function DecisionsClient() {
  const d = useLive<{ as_of: string; decisions: Decision[] }>("/api/data/decisions", 15000);
  const c = useLive<Cfo>("/api/data/cfo", 20000);
  const [tab, setTab] = useState("all");
  const [sel, setSel] = useState<string | null>(null);
  const all = d.data?.decisions ?? [];
  const list = all.filter((x) => tab === "all" || (tab === "drill") === x.drill);
  const cur = list.find((x) => x.id === sel) ?? list[0];
  const waiting = d.error && !d.data;

  return (
    <div className="grid gap-10">
      <section>
        <H2 sub="The CFO's position right now: balances, prices from two sources, and its Bonzo loan health.">CFO now</H2>
        {c.error && !c.data ? <EmptyState title="Waiting for the CFO feed">The CFO route is not live yet. This panel fills in when it returns data.</EmptyState> : !c.data ? <Skeleton className="h-28" /> : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Bonzo health factor" value={c.data.bonzo.health_factor == null ? "no loan" : String(c.data.bonzo.health_factor)} sub={`Health factor. ${c.data.bonzo.reserves_count} reserves · deposits ${c.data.bonzo.deposits}, borrows ${c.data.bonzo.borrows}`} tag={<DataTag at={c.data.as_of} stale={c.stale} />} />
            <Stat label="Chainlink HBAR/USD" value={Number(c.data.prices.chainlink.value).toLocaleString("en-US", { maximumFractionDigits: 5 })} sub="Context only, never a veto" tag={<ProofChip href={c.data.prices.chainlink.url} label="feed" />} />
            <Stat label="SaucerSwap quote" value={Number(c.data.prices.saucerswap.quote).toLocaleString("en-US", { maximumFractionDigits: 4 })} sub="The pool's own price; slippage is checked against this" tag={<DataTag at={c.data.prices.saucerswap.at} />} />
            <Stat label="Threat at decision time" value={`L${c.data.threat.level}`} sub={`HCS threat #${c.data.threat.seq}`} tag={<ProofChip href={c.data.threat.url} label="HCS" />} />
          </div>
        )}
        {c.data && (
          <ul className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {c.data.balances.map((b) => (
              <li key={b.asset} className="rounded-lg border border-hairline bg-surface p-4"><p className="text-[13px] text-muted-foreground">{b.asset}</p><p className="tabular mt-1 font-mono text-[16px]">{Number(b.amount).toLocaleString("en-US", { maximumFractionDigits: 4 })}</p>{b.usd != null && <p className="font-mono text-[12px] text-muted-foreground">{usd(b.usd)}</p>}</li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <H2 sub="Every money move: what it saw, what it weighed, what it chose, which rules passed, and the transactions. Blocked ones are shown too.">Decisions</H2>
        <div className="mb-4"><Tabs value={tab} onChange={setTab} tabs={[{ id: "all", label: "All", count: all.length }, { id: "real", label: "Real" }, { id: "drill", label: "Drill" }]} /></div>
        {waiting && <EmptyState title="Waiting for the first decision feed">The decisions route has not answered yet. At L0 the CFO optimises runway; its first decision appears here with five stamped rows.</EmptyState>}
        {!d.data && !waiting && <Skeleton className="h-64" />}
        {d.data && list.length === 0 && <EmptyState title="No decision yet">At L0 the CFO optimises runway. The first one lands on the next tick and is anchored on HCS.</EmptyState>}
        {list.length > 0 && (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <ul className="grid min-w-0 content-start gap-2">
              {list.map((x) => (
                <li key={x.id} className="min-w-0"><button onClick={() => setSel(x.id)} className={cn("w-full min-w-0 break-words rounded-lg border bg-surface p-4 text-left transition-colors", cur?.id === x.id ? "border-signal bg-brand-soft" : "border-hairline hover:border-hairline-strong")}>
                  <div className="flex items-center justify-between gap-2 text-[12.5px] text-muted-foreground"><span className="font-mono">{x.agent} · {x.kind}</span>{x.drill ? <DataTag kind="drill" /> : <span>{ago(x.at)}</span>}</div>
                  <p className="mt-1 text-[15px] font-medium">{x.choice.action}{x.choice.amount ? `, ${fmtChoice(x.choice.amount, x.choice.asset)}` : ""}</p>
                  <p className="mt-1 text-[12.5px] text-muted-foreground">{x.policy.checks.filter((k) => !k.ok).length ? <span className="text-warn">blocked by {x.policy.checks.filter((k) => !k.ok).length} rule</span> : "all rules passed"} · {x.txs.length} tx</p>
                </button></li>
              ))}
            </ul>
            {cur && <Detail x={cur} key={cur.id} />}
          </div>
        )}
      </section>
    </div>
  );
}

function Detail({ x }: { x: Decision }) {
  const rows: [string, React.ReactNode][] = [
    ["Inputs", <ul key="i" className="grid gap-1.5">{x.inputs.map((i) => <li key={i.name} className="flex flex-wrap items-baseline justify-between gap-2 text-[13.5px]"><span><span className="text-muted-foreground">{i.name}</span> <b className="break-all font-mono font-medium">{String(i.value)}</b></span><span className="min-w-0 max-w-full break-all text-[12px] text-muted-foreground">{i.source} {i.url && <a href={i.url} target="_blank" rel="noreferrer" className="text-signal underline underline-offset-2">source</a>}</span></li>)}</ul>],
    ["Options", <ul key="o" className="grid gap-1.5 text-[13.5px]">{x.options.map((o) => <li key={o.action}><b className="font-medium">{o.action}</b> <span className="font-mono text-[12px] text-muted-foreground">EV {String(o.expected_value)}</span><br /><span className="text-muted-foreground">{o.why}</span></li>)}{x.rejected.map((r) => <li key={r.action} className="text-muted-foreground"><X className="mr-1 inline size-3.5 text-risk" />{r.action}: {r.reason}</li>)}</ul>],
    ["Choice", <div key="c" className="text-[14px] leading-6"><b className="font-medium">{x.choice.action}</b>{x.choice.amount ? ` ${fmtChoice(x.choice.amount, x.choice.asset)}` : ""}<ul className="mt-1 text-muted-foreground">{x.reasons.map((r) => <li key={r}>{r}</li>)}</ul>{x.naive_rule && <p className="mt-1 text-[12.5px] text-muted-foreground">A naive rule would have chosen {x.naive_rule.choice}{x.naive_rule.differs ? " (differs)" : " (same)"}.</p>}</div>],
    [`Guardrails ${x.policy.rule_version}`, <ul key="g" className="grid gap-1.5">{x.policy.checks.map((k) => <li key={k.rule} className="flex gap-2 text-[13.5px]">{k.ok ? <Check className="mt-0.5 size-4 shrink-0 text-good" strokeWidth={2.5} /> : <X className="mt-0.5 size-4 shrink-0 text-risk" strokeWidth={2.5} />}<span><b className="font-medium">{k.rule}</b> <span className="text-muted-foreground">{k.detail}</span></span></li>)}</ul>],
    ["Transactions", <div key="t" className="flex flex-wrap gap-2">{x.txs.map((t) => <ProofChip key={t.url} href={t.url} label={t.label} />)}{x.hcs && <ProofChip href={x.hcs.url} label={`HCS decisions #${x.hcs.seq}`} />}{x.txs.length === 0 && !x.hcs && <span className="text-[13px] text-muted-foreground">No transaction (held).</span>}</div>],
  ];
  return (
    <Panel title={<span className="font-mono text-[13px]">{x.id}</span>} right={x.drill ? <DataTag kind="drill" /> : <DataTag at={x.at} />} pad={false}>
      <ol>{rows.map(([k, v], i) => (
        <li key={k} className="fade-up grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 border-b border-hairline px-4 py-4 last:border-b-0 sm:grid-cols-[110px_minmax(0,1fr)]" style={{ animationDelay: `${i * 150}ms` }}>
          <p className="font-mono text-[12px] text-signal">{i + 1} · {k}</p><div className="min-w-0 break-words [overflow-wrap:anywhere]">{v}</div>
        </li>
      ))}</ol>
      {x.score && <p className="border-t border-hairline px-4 py-3 text-[13px] text-muted-foreground">Scored later: expected {String(x.score.expected)}, realised {String(x.score.realised)}. {x.score.url && <a className="text-signal underline" href={x.score.url} target="_blank" rel="noreferrer">proof</a>}</p>}
    </Panel>
  );
}
