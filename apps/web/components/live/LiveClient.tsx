/* eslint-disable react-hooks/set-state-in-effect -- reads matchMedia once after mount to avoid a hydration mismatch */
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ExternalLink } from "lucide-react";
import { CornerFrame } from "@/components/ui/CornerFrame";
import { CodeBlock, DataTag, ErrorState, Skeleton } from "@/components/kit";
import { useLive } from "@/lib/ui/live";
import { cn } from "@/lib/utils";
import { STEP_DONE } from "@/components/guide/tour";
import { EconomyMap } from "./EconomyMap";
import { KIND_COLOR, NODE_COLOR, buildEvents, buildNodes, type Books, type Ev } from "./economy";

const SITE = "https://bunker-delta-two.vercel.app";
const CURL = `# 1. Ask for the threat level with no payment
curl -si ${SITE}/api/x402/threat

# 2. An x402 client pays 0.001 USDC on Hedera testnet and retries
#    with the PAYMENT-SIGNATURE header. Reference buyer in the repo:
pnpm tsx scripts/demo/outside-buyer.ts --url ${SITE}/api/x402/threat`;
const R402 = `HTTP/2 402
content-type: application/json
payment-required: eyJ4NDAyVmVyc2lvbiI6MiwiZXJyb3IiOi...   (base64 JSON)

{"error":"Payment required"}

# decoded PAYMENT-REQUIRED
{ "x402Version": 2,
  "accepts": [{ "scheme": "exact", "network": "hedera:testnet",
    "asset": "0.0.429274",          // USDC
    "amount": "1000",               // 0.001 USDC
    "payTo": "0.0.11757048" }] }    // our desk`;

const KIND_LABEL: Record<Ev["kind"], string> = { revenue: "revenue in", cost: "paid out", swap: "swap", vault: "to vault", internal: "internal", ours: "ours (not revenue)" };
const time = (ms: number) => new Date(ms).toLocaleTimeString("en-GB", { hour12: false });

export function LiveClient() {
  const { data, error, stale, refresh } = useLive<Books>("/api/data/books", 10000);
  const nodes = useMemo(() => buildNodes(data), [data]);
  const events = useMemo(() => buildEvents(data, nodes), [data, nodes]);
  const [reduced, setReduced] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [replay, setReplay] = useState<{ key: string; n: number } | null>(null);
  const [network, setNetwork] = useState(false);
  const clear = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const q = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(q.matches);
    const h = () => setReduced(q.matches);
    q.addEventListener("change", h);
    return () => q.removeEventListener("change", h);
  }, []);

  const onFly = useCallback((ev: Ev, isNew: boolean) => {
    setActive(ev.key);
    clearTimeout(clear.current);
    clear.current = setTimeout(() => setActive(null), 1800);
    if (isNew) setFresh((s) => new Set(s).add(ev.key));
  }, []);

  const t = data?.totals;
  const suppliers = useMemo(() => new Set(events.filter((e) => e.kind === "cost").map((e) => e.to)).size, [events]);
  const paidOut = useMemo(() => events.filter((e) => e.kind === "cost").reduce((n, e) => n + (e.usd ?? 0), 0), [events]);
  const outsideBuyers = useMemo(() => new Set(events.filter((e) => e.kind === "revenue").map((e) => e.from)).size, [events]);
  const log = useMemo(() => [...events].reverse().slice(0, 60), [events]);
  const networkLines = useMemo(() => (network ? (data?.lines ?? []).filter((l) => l.category === "cost.network").slice(0, 20) : []), [network, data]);

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Counter label="Outside revenue" value={t ? `$${t.outside_revenue.toFixed(3)}` : null} sub={`${outsideBuyers} outside agents paid us`} tone="good" />
        <Counter label="Paid jobs" value={t ? String(t.jobs.paid) : null} sub={t ? `${t.jobs.outside} from outside agents` : ""} />
        <Counter label="Suppliers paid" value={data ? String(suppliers) : null} sub={data ? `$${paidOut.toFixed(3)} for inference and data` : ""} tone="warn" />
        <Counter label="Network fees (HBAR)" value={t ? `$${t.costs.network.toFixed(2)}` : null} sub="valued at the mirror rate; not drawn as coins" />
      </div>

      <div className="space-y-5">
        <CornerFrame tone="dark" label="agent economy · hedera testnet" className="min-w-0 rounded-sm">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-b border-white/10 px-4 py-3 pr-4 text-[12px] text-white/70 md:pr-80">
            <Key color={NODE_COLOR.outside} label="Outside agent" />
            <Key color={NODE_COLOR.ours} label="Ours" />
            <Key color={NODE_COLOR.supplier} label="Supplier" />
            <Key color={NODE_COLOR.infra} label="Chain" />
            <span className="text-white/30">|</span>
            <Key color={KIND_COLOR.revenue} label="coin in" round />
            <Key color={KIND_COLOR.cost} label="coin out" round />
            <Key color={KIND_COLOR.swap} label="swap" round />
          </div>
          <div className="overflow-x-auto px-1 py-2">
            {!data && !error ? <Skeleton className="m-3 h-[420px] bg-white/10" /> : <EconomyMap nodes={nodes} events={events} onFly={onFly} replayKey={replay} reduced={reduced} />}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-2.5 font-mono text-[11.5px] text-white/55">
            <span>Replays the last 40 real payments, then flies each new one when it lands. Idle coins are replays.</span>
            <span className="inline-flex items-center gap-1.5"><span className={cn("size-1.5 rounded-full", stale ? "bg-[#f2b441]" : "pulse-dot bg-[#3ddc97]")} />{stale ? "stale" : "polling every 10 s"}</span>
          </div>
        </CornerFrame>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <CornerFrame label="payments" className="min-w-0 rounded-sm border border-hairline">
          <div className="flex items-center justify-between border-b border-hairline px-4 py-3 pt-9">
            <p className="text-[14px] font-medium">Live log</p>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-muted-foreground"><input type="checkbox" checked={network} onChange={(e) => setNetwork(e.target.checked)} /> network fees</label>
          </div>
          <ul className="max-h-[560px] divide-y divide-hairline overflow-y-auto" aria-live="off">
            {!data && <li className="p-4"><Skeleton className="h-40" /></li>}
            {networkLines.map((l) => (
              <li key={l.tx + l.amount}><a href={l.link} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-2 px-4 py-2 font-mono text-[11.5px] text-muted-foreground hover:bg-surface-2"><span>{time(Number(l.ts) * 1000)} · {l.agent ?? "?"} fee</span><span>{(Number(l.amount) / 1e8).toFixed(4)} HBAR</span></a></li>
            ))}
            {log.map((e) => (
              <li key={e.key} className={cn("group transition-colors", active === e.key ? "bg-brand-soft" : "hover:bg-surface-2")}>
                <div className="flex items-start gap-3 px-4 py-2.5">
                  <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: KIND_COLOR[e.kind] }} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px]"><span className="font-medium">{e.fromLabel}</span> <ArrowRight className="mx-0.5 inline size-3 text-muted-foreground" aria-hidden /> <span className="font-medium">{e.toLabel}</span>{fresh.has(e.key) && <span className="ml-2 rounded-sm bg-good px-1 font-mono text-[10px] text-white">NEW</span>}</p>
                    <p className="font-mono text-[11.5px] text-muted-foreground">{time(e.ts)} · {KIND_LABEL[e.kind]} · {e.category}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="tabular text-[13px] font-medium">{e.text}</p>
                    <span className="flex items-center justify-end gap-2 text-[11.5px]">
                      <button type="button" onClick={() => setReplay({ key: e.key, n: (replay?.n ?? 0) + 1 })} className="text-muted-foreground hover:text-ink">replay</button>
                      <a href={e.link} target="_blank" rel="noreferrer" onClick={() => window.dispatchEvent(new CustomEvent(STEP_DONE))} className="inline-flex items-center gap-0.5 text-signal hover:underline">HashScan<ExternalLink className="size-3" aria-hidden /></a>
                    </span>
                  </div>
                </div>
              </li>
            ))}
            {data && !log.length && <li className="p-4 text-[13px] text-muted-foreground">No payments yet.</li>}
          </ul>
        </CornerFrame>
      {error && !data && <ErrorState what="the books" onRetry={() => refresh()} />}

      <CornerFrame label="pay it yourself" className="rounded-sm border border-hairline">
        <div className="grid gap-6 p-5 pt-12 md:p-8 md:pt-12">
          <div>
            <h2 className="font-display text-[30px] leading-[1.05] md:text-[40px]">Be the next coin.</h2>
            <p className="mt-3 max-w-[48ch] text-[15px] leading-7 text-muted-foreground">Any agent can buy from Bunker with no account and no key. Ask without paying and you get <span className="font-mono text-[13px] text-ink">402</span> and the price. Pay on Hedera, and your payment shows up on this map within a minute, labelled as an outside agent.</p>
            <ol className="mt-4 space-y-1.5 text-[14px] leading-6">
              <li><span className="font-mono text-[12px] text-muted-foreground">1</span> &nbsp;Run the curl. You get a 402.</li>
              <li><span className="font-mono text-[12px] text-muted-foreground">2</span> &nbsp;Pay with any x402 v2 client on <span className="font-mono text-[12.5px]">hedera:testnet</span>.</li>
              <li><span className="font-mono text-[12px] text-muted-foreground">3</span> &nbsp;Watch the coin land in the log.</li>
            </ol>
          </div>
          <div className="min-w-0 space-y-3">
            <CodeBlock code={CURL} title="shell" />
            <CodeBlock code={R402} title="what a 402 looks like" />
            <p className="text-[12.5px] text-muted-foreground" onClick={() => window.dispatchEvent(new CustomEvent(STEP_DONE))}><DataTag kind="live" /> The header above is the real answer from production.</p>
          </div>
        </div>
      </CornerFrame>
      </div>
      </div>
    </div>
  );
}

function Counter({ label, value, sub, tone }: { label: string; value: string | null; sub?: string; tone?: "good" | "warn" }) {
  return (
    <div className="rounded-sm border border-hairline bg-surface p-4">
      <p className="text-[13px] text-muted-foreground">{label}</p>
      {value == null ? <Skeleton className="mt-2 h-10 w-24" /> : <p className={cn("tabular mt-1.5 font-display text-[44px] leading-none", tone === "good" && "text-good", tone === "warn" && "text-warn")}>{value}</p>}
      <p className="mt-2 text-[12.5px] leading-5 text-muted-foreground">{sub}</p>
    </div>
  );
}
function Key({ color, label, round }: { color: string; label: string; round?: boolean }) {
  return <span className="inline-flex items-center gap-1.5"><span className={cn("size-2.5 border", round ? "rounded-full" : "rounded-[3px]")} style={{ borderColor: color, background: round ? color : "transparent" }} />{label}</span>;
}
