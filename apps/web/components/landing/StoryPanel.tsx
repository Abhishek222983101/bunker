"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { CornerFrame } from "@/components/ui/CornerFrame";
import { cn } from "@/lib/utils";

/* One panel that tells the whole story in about ten seconds: watch, sell, move, approve.
   The animation is a drawing of the mechanism; the numbers in the footer line of each step are live (passed in). */

const STEPS = [
  { id: "watch", tab: "Watch", ms: 3200 },
  { id: "sell", tab: "Sell", ms: 2800 },
  { id: "move", tab: "Move", ms: 3000 },
  { id: "approve", tab: "Approve", ms: 3000 },
] as const;

export type StoryLive = { level?: string; score?: number; outside?: string; decisions?: number | string };

export function StoryPanel({ live }: { live: StoryLive }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [run, setRun] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reduced motion: no autoplay
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  useEffect(() => {
    if (!playing) return;
    timer.current = setTimeout(() => {
      if (step < STEPS.length - 1) setStep(step + 1);
      else setPlaying(false);
    }, STEPS[step].ms);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [step, playing, run]);

  const go = useCallback((i: number) => { setStep(i); setPlaying(false); setRun((r) => r + 1); }, []);
  const replay = useCallback(() => { setStep(0); setPlaying(true); setRun((r) => r + 1); }, []);
  const done = !playing && step === STEPS.length - 1;

  return (
    <CornerFrame label="live demo" className="border border-hairline">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-0 pt-12 md:px-8 md:pt-10">
        <div role="tablist" aria-label="How Bunker works" className="flex flex-wrap gap-1.5">
          {STEPS.map((s, i) => (
            <button
              key={s.id}
              role="tab"
              aria-selected={i === step}
              onClick={() => go(i)}
              className={cn(
                "relative flex h-11 items-center gap-2 overflow-hidden rounded-full border px-4 text-[15px] transition-colors duration-150",
                i === step ? "border-ink bg-ink text-white" : "border-hairline-strong bg-surface text-ink hover:border-ink/50",
              )}
            >
              <span className={cn("font-mono text-[13px]", i === step ? "text-white/70" : "text-muted-ink")}>{i + 1}</span>
              {s.tab}
              {i === step && playing && (
                <span key={`${run}-${step}`} className="dg-fill absolute inset-x-0 bottom-0 h-[3px] bg-brand" style={{ animationDuration: `${s.ms}ms` }} />
              )}
            </button>
          ))}
        </div>
        <button
          onClick={replay}
          className={cn(
            "inline-flex h-11 items-center gap-2 rounded-full border px-4 text-[15px] transition-colors duration-150",
            done ? "border-brand bg-brand text-white hover:bg-brand-hover" : "border-hairline-strong bg-surface hover:border-ink/50",
          )}
        >
          <RotateCcw className="size-4" strokeWidth={2} /> Replay
        </button>
      </div>

      <div key={`${step}-${run}`} className="px-4 py-8 md:px-8 md:py-12">
        {step === 0 && <Watch live={live} />}
        {step === 1 && <Sell live={live} />}
        {step === 2 && <Move />}
        {step === 3 && <Approve />}
      </div>
    </CornerFrame>
  );
}

/* ------- shared bits ------- */
function Flow({ cards }: { cards: [React.ReactNode, React.ReactNode, React.ReactNode] }) {
  return (
    <div className="grid items-stretch gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:gap-0">
      {cards[0]}
      <Arrow />
      {cards[1]}
      <Arrow />
      {cards[2]}
    </div>
  );
}
function Arrow() {
  return (
    <div className="flex items-center justify-center py-1 md:w-16 md:py-0" aria-hidden>
      <svg viewBox="0 0 64 14" className="hidden h-4 w-16 md:block"><path d="M0 7h56" className="dg-wire-live stroke-ink/60" strokeWidth="1.5" fill="none" /><path d="M52 2l8 5-8 5" className="stroke-ink/60" strokeWidth="1.5" fill="none" /></svg>
      <svg viewBox="0 0 14 32" className="h-8 w-4 md:hidden"><path d="M7 0v26" className="dg-wire-live stroke-ink/60" strokeWidth="1.5" fill="none" /><path d="M2 21l5 8 5-8" className="stroke-ink/60" strokeWidth="1.5" fill="none" /></svg>
    </div>
  );
}
function Card({ title, children, caption, tone = "plain", className }: { title: string; children: React.ReactNode; caption: string; tone?: "plain" | "brand" | "risk"; className?: string }) {
  return (
    <div className={cn("pop-in flex flex-col rounded-xl border bg-surface/95 p-4 md:p-5", tone === "brand" ? "border-brand/50 shadow-[0_0_0_4px_var(--brand-soft)]" : tone === "risk" ? "border-risk/50" : "border-hairline-strong", className)}>
      <p className="font-mono text-[13px] text-muted-ink">{title}</p>
      <div className="mt-3 flex min-h-[132px] flex-1 flex-col justify-center">{children}</div>
      <p className="mt-4 border-t border-hairline pt-3 text-[15px] leading-snug">{caption}</p>
    </div>
  );
}
const Line = ({ children, tone }: { children: React.ReactNode; tone?: "ok" | "warn" | "risk" }) => (
  <li className="flex items-center gap-2.5 text-[15px]">
    <span className={cn("size-2 shrink-0 rounded-full", tone === "warn" ? "bg-warn" : tone === "risk" ? "bg-risk" : "bg-good")} />
    <span className="truncate">{children}</span>
  </li>
);

/* ------- 1 watch ------- */
function Gauge({ target = 3 }: { target?: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setTimeout(() => setV(target), 0); return; }
    const ids = [1, 2, 3].filter((n) => n <= target).map((n) => setTimeout(() => setV(n), n * 650));
    return () => ids.forEach(clearTimeout);
  }, [target]);
  const bar = "█".repeat(v * 4) + "░".repeat(12 - v * 4);
  const col = ["text-good", "text-brand", "text-warn", "text-risk"][v];
  return (
    <div className="font-mono" aria-label={`Illustration: level climbs to L${v}`}>
      <p className={cn("text-[22px] leading-none tracking-[0.04em] transition-colors md:text-[26px]", col)}>[{bar}]</p>
      <p className="mt-3 flex gap-4 text-[14px] text-muted-ink">{["L0", "L1", "L2", "L3"].map((l, i) => <span key={l} className={cn(i === v && "font-semibold text-ink")}>{l}</span>)}</p>
    </div>
  );
}
function Watch({ live }: { live: StoryLive }) {
  return (
    <>
      <Flow
        cards={[
          <Card key="a" title="evidence" caption="Advisories, papers, odds. Read all day.">
            <ul className="grid gap-2.5"><Line>CISA advisory</Line><Line tone="warn">arXiv, IACR papers</Line><Line>Polymarket Q-Day odds</Line></ul>
          </Card>,
          <Card key="b" title="watch agent" tone="brand" caption="Scores the threat. Can only raise the alarm.">
            <Gauge />
          </Card>,
          <Card key="c" title="published level" caption="Signed, anchored on HCS, free to read.">
            <p className="font-display text-[56px] leading-none">{live.level ?? "L?"}</p>
            <p className="mt-2 text-[15px] text-muted-ink">{live.score !== undefined ? `score ${live.score}, live now` : "reading the feeds"}</p>
          </Card>,
        ]}
      />
    </>
  );
}

/* ------- 2 sell ------- */
function Coins() {
  return (
    <div className="relative h-8 w-full overflow-hidden" style={{ ["--run" as string]: "150px" }} aria-hidden>
      {[0, 0.45, 0.9].map((d) => (
        <span key={d} className="coin-run absolute left-2 top-1.5 size-5 rounded-full border-2 border-brand bg-brand-soft" style={{ animationDelay: `${d}s` }} />
      ))}
    </div>
  );
}
function Sell({ live }: { live: StoryLive }) {
  return (
    <Flow
      cards={[
        <Card key="a" title="another agent" caption="Wants to know if a key can be forged.">
          <p className="font-mono text-[14px] leading-6">GET /x402/check<br /><span className="text-risk">402 payment required</span></p>
        </Card>,
        <Card key="b" title="the desk" tone="brand" caption="Sells checks over x402. USDC on Hedera.">
          <Coins />
          <p className="mt-1 font-mono text-[15px]">$0.01 <span className="text-muted-ink">per check</span></p>
        </Card>,
        <Card key="c" title="the books" caption="Outside buyers only count as revenue.">
          <p className="font-display text-[56px] leading-none">{live.outside ?? "…"}</p>
          <p className="mt-2 text-[15px] text-muted-ink">outside revenue, live</p>
        </Card>,
      ]}
    />
  );
}

/* ------- 3 move ------- */
function Move() {
  const [t, setT] = useState(0);
  useEffect(() => {
    const a = setTimeout(() => setT(1), 500);
    const b = setTimeout(() => setT(2), 1500);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  return (
    <Flow
      cards={[
        <Card key="a" title="cfo agent" caption="Decides, then writes the reason to HCS.">
          <ul className="grid gap-2.5"><Line>Hold, tighten or exit</Line><Line tone="warn">Cannot name a destination</Line></ul>
        </Card>,
        <Card key="b" title="guard fires" tone="risk" caption="At L3 only. The exit was committed by a human.">
          <p className={cn("font-display text-[56px] leading-none transition-colors", t >= 1 ? "text-risk" : "text-muted-ink")}>L3</p>
          <p className="mt-2 font-mono text-[14px] text-muted-ink">{t >= 1 ? "exit fired" : "waiting"}</p>
        </Card>,
        <Card key="c" title="funds" caption="Treasury A to the sealed account B.">
          <div className="flex items-center gap-3 font-mono text-[15px]">
            <span className="rounded-md border border-hairline-strong px-2.5 py-1.5">A</span>
            <span className="h-3 flex-1 overflow-hidden rounded-full bg-surface-2"><span className="block h-full rounded-full bg-brand transition-[width] duration-[1200ms] ease-out" style={{ width: t >= 2 ? "100%" : "6%" }} /></span>
            <span className={cn("rounded-md border px-2.5 py-1.5 transition-colors", t >= 2 ? "border-brand text-brand" : "border-hairline-strong")}>B</span>
          </div>
        </Card>,
      ]}
    />
  );
}

/* ------- 4 approve ------- */
const QR = (() => {
  const n = 15;
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const g: boolean[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => rnd() > 0.5));
  const finder = (x: number, y: number) => {
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) g[y + i][x + j] = i === 0 || j === 0 || i === 6 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4);
    for (let i = 0; i < 8; i++) { if (y + 7 < n && x + i < n) g[y + 7 < n ? y + 7 : y][x + i] = false; }
  };
  finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
  return g;
})();
function Qr({ scan }: { scan?: boolean }) {
  const n = QR.length;
  return (
    <div className="relative mx-auto aspect-square w-[124px] overflow-hidden rounded-md bg-white p-2 ring-1 ring-hairline-strong">
      <svg viewBox={`0 0 ${n} ${n}`} className="size-full" shapeRendering="crispEdges" aria-label="QR handshake illustration">
        {QR.flatMap((r, y) => r.map((on, x) => (on ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#09090b" /> : null)))}
      </svg>
      {scan && <span className="scan-y absolute inset-x-1 h-[2px] bg-brand shadow-[0_0_8px_var(--brand)]" />}
    </div>
  );
}
function Approve() {
  const [ok, setOk] = useState(false);
  useEffect(() => { const a = setTimeout(() => setOk(true), 1700); return () => clearTimeout(a); }, []);
  return (
    <Flow
      cards={[
        <Card key="a" title="desk screen" caption="Shows a QR: the transfer to sign.">
          <Qr scan />
        </Card>,
        <Card key="b" title="phone, airplane mode" tone="brand" caption="No network path. Signs only exits it made.">
          <div className="mx-auto grid h-[132px] w-[78px] place-items-center rounded-2xl border-2 border-ink/80 bg-surface-2">
            <span className={cn("grid size-10 place-items-center rounded-full text-[20px] text-white transition-colors", ok ? "bg-good" : "bg-ink/25")}>{ok ? "✓" : "…"}</span>
          </div>
        </Card>,
        <Card key="c" title="signed back" caption="A QR out. Hedera takes two of two keys.">
          {ok ? <div className="pop-in"><Qr /></div> : <p className="text-center font-mono text-[15px] text-muted-ink">waiting for the phone</p>}
        </Card>,
      ]}
    />
  );
}
