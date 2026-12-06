"use client";
import { useState } from "react";
import { Check, X } from "lucide-react";
import { DataTag, EmptyState, ProofChip, Skeleton, Stat, Tabs } from "@/components/kit";
import { Arrow, Chip, Flow, Frame, Head, Node, VisStyles } from "@/components/check/vis";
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
    <div className="grid gap-16 md:gap-24">
      <section>
        <Head sub="The CFO's position right now: balances, prices from two sources, and its Bonzo loan health.">CFO now</Head>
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
        <Head sub="Every money move: what it saw, what it weighed, what it chose, which rules passed, and the transactions. Blocked ones are shown too.">Decisions</Head>
        <div className="mb-4"><Tabs value={tab} onChange={setTab} tabs={[{ id: "all", label: "All", count: all.length }, { id: "real", label: "Real" }, { id: "drill", label: "Drill" }]} /></div>
        {waiting && <EmptyState title="Waiting for the first decision feed">The decisions route has not answered yet. At L0 the CFO optimises runway; its first decision appears here with five stamped rows.</EmptyState>}
        {!d.data && !waiting && <Skeleton className="h-64" />}
        {d.data && list.length === 0 && <EmptyState title="No decision yet">At L0 the CFO optimises runway. The first one lands on the next tick and is anchored on HCS.</EmptyState>}
        {list.length > 0 && (
          <div className="grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
            <ul className="grid max-h-[380px] min-w-0 content-start gap-2 overflow-y-auto xl:max-h-none">
              {list.map((x) => (
                <li key={x.id} className="min-w-0"><button onClick={() => setSel(x.id)} className={cn("w-full min-w-0 break-words rounded-lg border bg-surface p-4 text-left transition-colors", cur?.id === x.id ? "border-signal bg-brand-soft" : "border-hairline hover:border-hairline-strong")}>
                  <div className="flex items-center justify-between gap-2 text-[14px] text-muted-foreground"><span className="font-mono">{x.agent} · {x.kind}</span>{x.drill ? <DataTag kind="drill" /> : <span>{ago(x.at)}</span>}</div>
                  <p className="mt-1 text-[18px] font-medium">{x.choice.action}{x.choice.amount ? `, ${fmtChoice(x.choice.amount, x.choice.asset)}` : ""}</p>
                  <p className="mt-1 text-[14px] text-muted-foreground">{x.policy.checks.filter((k) => !k.ok).length ? <span className="text-warn">blocked by {x.policy.checks.filter((k) => !k.ok).length} rule</span> : "all rules passed"} · {x.txs.length} tx</p>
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
  const evs = x.options.map((o) => Number(o.expected_value));
  const max = Math.max(1e-9, ...evs.map((v) => (Number.isFinite(v) ? Math.abs(v) : 0)));
  const failed = x.policy.checks.filter((k) => !k.ok).length;
  const amount = x.choice.amount ? fmtChoice(x.choice.amount, x.choice.asset) : "";
  return (
    <Frame label={x.id} right={x.drill ? <DataTag kind="drill" /> : <DataTag at={x.at} />} className="min-w-0">
      <VisStyles />
      <div className="grid gap-3">
        <Flow>
          <Node title="1 · inputs" className="md:w-[42%]">
            <ul className="mt-3 grid gap-2.5">
              {x.inputs.map((i) => (
                <li key={i.name} className="text-[15px] leading-5"><span className="text-muted-foreground">{i.name}</span><br /><b className="break-all font-mono text-[17px] font-medium">{String(i.value)}</b>{" "}
                  {i.url && <a href={i.url} target="_blank" rel="noreferrer" className="text-[13px] text-signal underline underline-offset-2">{i.source}</a>}
                </li>
              ))}
            </ul>
          </Node>
          <Node title="2 · options, expected value" className="md:flex-1">
            <ul className="mt-3 grid gap-4">
              {x.options.map((o, k) => {
                const v = evs[k], w = Number.isFinite(v) ? (Math.abs(v) / max) * 100 : 0, chosen = o.action === x.choice.action;
                return (
                  <li key={o.action}>
                    <div className="flex items-baseline justify-between gap-2"><b className="text-[16px] font-medium">{o.action}{chosen && <Check className="ml-1.5 inline size-4 text-good" strokeWidth={3} />}</b><span className="tabular font-mono text-[14px]">{String(o.expected_value)}</span></div>
                    <span className="mt-1.5 block h-3 bg-surface-2"><span className="bk-grow block h-full" style={{ width: `${Math.max(2, w)}%`, background: v < 0 ? "var(--risk)" : chosen ? "var(--good)" : "var(--signal)", animationDelay: `${k * 120}ms` }} /></span>
                    <p className="mt-1.5 text-[14px] leading-5 text-muted-foreground">{o.why}</p>
                  </li>
                );
              })}
              {x.rejected.map((r) => (
                <li key={r.action} className="flex gap-2 rounded-[3px] border border-risk/30 bg-risk-soft px-3 py-2 text-[14px] leading-5"><X className="mt-0.5 size-4 shrink-0 text-risk" strokeWidth={2.5} /><span><b className="font-medium">{r.action}</b> rejected: <span className="text-muted-foreground">{r.reason}</span></span></li>
              ))}
            </ul>
          </Node>
        </Flow>
        <div className="flex justify-center"><Arrow className="md:rotate-90" /></div>
        <div className="grid gap-3 md:grid-cols-2">
          <Node title="3 · choice" tone={failed ? "warn" : "good"}>
            <p className="mt-2 break-words font-display text-[28px] leading-[1.1] md:text-[32px]">{x.choice.action}</p>
            {amount && <p className="mt-1 font-mono text-[20px]">{amount}</p>}
            <ul className="mt-2 grid gap-1 text-[15px] leading-6 text-muted-foreground">{x.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
            {x.naive_rule && <p className="mt-3 text-[14px] text-muted-foreground">A naive rule picks {x.naive_rule.choice}{x.naive_rule.differs ? " (differs)" : " (same)"}.</p>}
          </Node>
          <Node title={`4 · guardrails ${x.policy.rule_version}`} tone={failed ? "risk" : "good"}>
            <ul className="mt-3 grid gap-2.5">
              {x.policy.checks.map((k) => (
                <li key={k.rule} className="flex gap-2 text-[15px] leading-5">{k.ok ? <Check className="mt-0.5 size-5 shrink-0 text-good" strokeWidth={3} /> : <X className="mt-0.5 size-5 shrink-0 text-risk" strokeWidth={3} />}<span className="min-w-0 break-words"><b className="font-medium">{k.rule}</b><span className="block text-[13.5px] text-muted-foreground">{k.detail}</span></span></li>
              ))}
            </ul>
          </Node>
          <Node title="5 · proof" className="md:col-span-2">
            <div className="mt-3 flex flex-wrap gap-2.5">
              {x.txs.map((t) => <Chip key={t.url} href={t.url} label={t.label} />)}
              {x.hcs && <Chip href={x.hcs.url} label={`HCS decisions #${x.hcs.seq}`} />}
              {x.txs.length === 0 && !x.hcs && <span className="text-[15px] text-muted-foreground">No transaction (held).</span>}
            </div>
          </Node>
        </div>
      </div>
      {x.score && <p className="mt-5 text-[15px] text-muted-foreground">Scored later: expected {String(x.score.expected)}, realised {String(x.score.realised)}. {x.score.url && <a className="text-signal underline" href={x.score.url} target="_blank" rel="noreferrer">proof</a>}</p>}
    </Frame>
  );
}
