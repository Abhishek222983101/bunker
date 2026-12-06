/* eslint-disable react-hooks/set-state-in-effect -- reads matchMedia once after mount to avoid a hydration mismatch */
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ExternalLink, RotateCcw, X } from "lucide-react";
import { CornerFrame } from "@/components/ui/CornerFrame";
import { CodeBlock, DataTag, ErrorState, Skeleton } from "@/components/kit";
import { useLive } from "@/lib/ui/live";
import { cn } from "@/lib/utils";
import { STEP_DONE } from "@/components/guide/tour";
import { EconomyMap } from "./EconomyMap";
import { NODE_COLOR, badgeOf, buildEvents, buildNodes, type Books, type Ev } from "./economy";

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

type Filter = "all" | "revenue" | "costs" | "swaps";
const FILTERS: { id: Filter; label: string; test: (e: Ev) => boolean }[] = [
  { id: "all", label: "All", test: () => true },
  { id: "revenue", label: "Revenue", test: (e) => e.kind === "revenue" },
  { id: "costs", label: "Costs", test: (e) => e.kind === "cost" },
  { id: "swaps", label: "Swaps", test: (e) => e.kind === "swap" || e.kind === "vault" },
];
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
  const [focus, setFocus] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const mapRef = useRef<HTMLDivElement>(null);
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
  const log = useMemo(() => {
    const test = FILTERS.find((f) => f.id === filter)!.test;
    return [...events].reverse().filter((e) => test(e) && (!focus || e.from === focus || e.to === focus)).slice(0, 80);
  }, [events, filter, focus]);
  const focusLabel = useMemo(() => nodes.find((n) => n.id === focus)?.label ?? null, [nodes, focus]);
  const replayNow = (key: string) => {
    setReplay((r) => ({ key, n: (r?.n ?? 0) + 1 }));
    mapRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
  };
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
        <div ref={mapRef} className="scroll-mt-24">
        <CornerFrame tone="dark" label="agent economy · hedera testnet" className="min-w-0 rounded-sm">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-b border-white/10 px-4 py-3 pt-9 text-[12.5px] text-white/75">
            <Key color={NODE_COLOR.outside} label="Green: outside pays us" />
            <Key color={NODE_COLOR.ours} label="Blue: ours" />
            <Key color={NODE_COLOR.supplier} label="Amber: we pay" />
            <span className="text-white/50 sm:ml-auto">Tap a box to filter the log to it.</span>
          </div>
          <div className="px-3 py-4 md:px-5">
            {!data && !error ? <Skeleton className="h-[420px] bg-white/10" /> : <EconomyMap nodes={nodes} events={events} onFly={onFly} replayKey={replay} reduced={reduced} focus={focus} onFocus={setFocus} />}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-2.5 font-mono text-[11.5px] text-white/55">
            <span>Replays recent real payments, then flies each new one when it lands.</span>
            <span className="inline-flex items-center gap-1.5"><span className={cn("size-1.5 rounded-full", stale ? "bg-[#f2b441]" : "pulse-dot bg-[#3ddc97]")} />{stale ? "stale" : "polling every 10 s"}</span>
          </div>
        </CornerFrame>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <CornerFrame label="payments" className="min-w-0 rounded-sm border border-hairline">
          <div className="space-y-3 border-b border-hairline px-4 pb-3 pt-9">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[16px] font-medium">Live log</p>
              <button type="button" role="switch" aria-checked={network} onClick={() => setNetwork((v) => !v)} className="inline-flex min-h-10 items-center gap-2.5 rounded-sm px-1 text-[13px] text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal">
                <span className={cn("relative inline-block h-6 w-11 rounded-full transition-colors", network ? "bg-good" : "bg-hairline-strong")}><span className={cn("absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform", network && "translate-x-5")} /></span>
                Network fees
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter payments">
              {FILTERS.map((f) => (
                <button key={f.id} type="button" aria-pressed={filter === f.id && (f.id !== "all" || !focus)} onClick={() => { setFilter(f.id); if (f.id === "all") setFocus(null); }}
                  className={cn("min-h-10 rounded-full border px-4 text-[13.5px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal", filter === f.id && (f.id !== "all" || !focus) ? "border-ink bg-ink text-white" : "border-hairline-strong text-ink hover:bg-surface-2")}>{f.label}</button>
              ))}
              {focus && (
                <button type="button" onClick={() => setFocus(null)} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-signal px-3.5 text-[13.5px] text-signal hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal">
                  Only {focusLabel ?? "node"} <X className="size-3.5" aria-hidden /><span className="sr-only">clear filter</span>
                </button>
              )}
            </div>
          </div>
          <ul className="max-h-[640px] divide-y divide-hairline overflow-y-auto" aria-live="off">
            {!data && <li className="p-4"><Skeleton className="h-40" /></li>}
            {networkLines.map((l) => (
              <li key={l.tx + l.amount} className="relative min-h-14 hover:bg-surface-2 focus-within:bg-surface-2">
                <a href={l.link} target="_blank" rel="noreferrer" aria-label={`Open network fee on HashScan`} className="absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-signal" />
                <div className="pointer-events-none relative flex min-h-14 items-center justify-between gap-3 px-4 py-2 text-[13px] text-muted-foreground"><span><span className="mr-2 rounded-sm border border-hairline px-1.5 py-0.5 font-mono text-[11px]">fee</span>{l.agent ?? "?"} · {time(Number(l.ts) * 1000)}</span><span className="tabular">{(Number(l.amount) / 1e8).toFixed(4)} HBAR</span></div>
              </li>
            ))}
            {log.map((e) => {
              const bd = badgeOf(e);
              return (
                <li key={e.key} className={cn("relative min-h-16 transition-colors focus-within:bg-surface-2", active === e.key ? "bg-brand-soft" : "hover:bg-surface-2")}>
                  <a href={e.link} target="_blank" rel="noreferrer" aria-label={`${bd.label}: ${e.fromLabel} to ${e.toLabel}, ${e.text}. Open on HashScan`} onClick={() => window.dispatchEvent(new CustomEvent(STEP_DONE))} className="absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-signal" />
                  <div className="pointer-events-none relative flex min-h-16 items-center gap-3 px-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14.5px]"><span className="font-medium">{e.fromLabel}</span> <ArrowRight className="mx-0.5 inline size-3.5 text-muted-foreground" aria-hidden /> <span className="font-medium">{e.toLabel}</span>{fresh.has(e.key) && <span className="ml-2 rounded-sm bg-good px-1 font-mono text-[10px] text-white">NEW</span>}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-muted-foreground">
                        <span className="rounded-full border px-2 py-px text-[11.5px] font-medium text-ink" style={{ borderColor: bd.color, background: `${bd.color}22` }}>{bd.label}</span>
                        <span className="tabular font-medium text-ink">{e.text}</span>
                        <span className="font-mono text-[11.5px]">{time(e.ts)}</span>
                        <span className="inline-flex items-center gap-0.5 text-signal">HashScan<ExternalLink className="size-3" aria-hidden /></span>
                      </p>
                    </div>
                    <button type="button" onClick={() => replayNow(e.key)} aria-label={`Replay ${e.fromLabel} to ${e.toLabel} on the map`} className="pointer-events-auto relative z-10 inline-flex h-10 shrink-0 items-center gap-1.5 rounded-sm border border-hairline-strong bg-surface px-3 text-[13.5px] font-medium text-ink hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal"><RotateCcw className="size-4" aria-hidden />Replay</button>
                  </div>
                </li>
              );
            })}
            {data && !log.length && <li className="p-4 text-[13.5px] text-muted-foreground">No payments match this filter. <button type="button" className="text-signal underline" onClick={() => { setFilter("all"); setFocus(null); }}>Show all</button></li>}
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
