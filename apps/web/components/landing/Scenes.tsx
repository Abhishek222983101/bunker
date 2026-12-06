"use client";

/* The animated "example" panels used by How it works (landing and /how). Each scene is a short log that stamps in line by
   line. Built as rows (tag + text) rather than character grids, so it wraps cleanly at 390 px. */
import { useCallback, useState } from "react";
import { cn } from "@/lib/utils";
import { LEVELS, useLive, type ThreatData } from "@/lib/ui/live";

type Tone = "plain" | "good" | "warn" | "risk" | "signal" | "muted";
type Row = { who: string; text: string; tone?: Tone; big?: boolean };

const TONE: Record<Tone, string> = { plain: "text-foreground", good: "text-good", warn: "text-warn", risk: "text-risk", signal: "text-signal", muted: "text-muted-foreground" };

export function SceneFrame({ title, rows, replayKey, className }: { title: string; rows: Row[]; replayKey: string | number; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-lg border border-hairline-strong bg-surface", className)}>
      <div className="flex items-center justify-between border-b border-hairline px-4 py-2.5">
        <span className="font-mono text-[11.5px] text-muted-foreground">{title}</span>
        <span className="flex gap-1" aria-hidden><i className="size-1.5 rounded-full bg-hairline-strong" /><i className="size-1.5 rounded-full bg-hairline-strong" /><i className="size-1.5 rounded-full bg-hairline-strong" /></span>
      </div>
      <ol key={replayKey} className="grid gap-0 p-3 font-mono text-[12.5px] leading-5 md:p-4 md:text-[13px]">
        {rows.map((r, i) => (
          <li key={i} className="fade-up grid grid-cols-[64px_minmax(0,1fr)] gap-3 border-b border-dashed border-hairline py-2 last:border-b-0 md:grid-cols-[76px_minmax(0,1fr)]" style={{ animationDelay: `${120 + i * 330}ms` }}>
            <span className="text-muted-foreground">{r.who}</span>
            <span className={cn("min-w-0 break-words", TONE[r.tone ?? "plain"], r.big && "text-[15px] font-semibold")}>{r.text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function useScenes() {
  const { data } = useLive<ThreatData>("/api/data/threat", 30000);
  const c = data?.current;
  const lvl = c ? LEVELS[c.level] : null;
  const watch: Row[] = [
    ...(c?.sources.slice(0, 3).map((s) => ({ who: s.source, text: s.title.length > 64 ? s.title.slice(0, 62) + "…" : s.title, tone: (s.severity >= 2 ? "warn" : "muted") as Tone })) ?? [{ who: "feeds", text: "reading…", tone: "muted" as Tone }]),
    ...(c?.market ? [{ who: "market", text: `Polymarket: ${(c.market.probability * 100).toFixed(1)}% a quantum computer breaks Bitcoin by end-2027`, tone: "muted" as Tone }] : []),
    { who: "score", text: c ? `${c.score} from news ${c.terms.news}, market ${c.terms.market}, official ${c.terms.official}` : "…", tone: "plain" },
    { who: "level", text: c ? `${lvl!.code} ${lvl!.label}, signed ML-DSA-65 + SLH-DSA, HCS threat #${c.hcs_seq ?? "?"}` : "…", tone: c && c.level >= 2 ? "warn" : "signal", big: true },
  ];
  const sell: Row[] = [
    { who: "agent", text: "GET /api/x402/check?target=0.0.429274", tone: "plain" },
    { who: "bunker", text: "402 Payment Required: 0.01 USDC on hedera:testnet", tone: "warn" },
    { who: "agent", text: "signs the payment; the Blocky402 facilitator pays the fee, no HBAR needed", tone: "muted" },
    { who: "bunker", text: "200: grade F. One ED25519 key can mint or burn supply.", tone: "risk", big: true },
    { who: "bunker", text: "report signed ML-DSA-65, countersigned SLH-DSA, anchored on HCS reports", tone: "good" },
  ];
  const move: Row[] = LEVELS.map((l) => ({
    who: l.code,
    text: `${l.label}: ${l.does}`,
    tone: (c && c.level === l.n ? (l.n >= 2 ? "warn" : l.n === 1 ? "signal" : "good") : "muted") as Tone,
    big: !!c && c.level === l.n,
  }));
  const approve: Row[] = [
    { who: "laptop", text: "shows one QR: “Move vault funds to sealed-1”", tone: "plain" },
    { who: "phone", text: "airplane mode. The page may not make network calls (connect-src 'none')", tone: "muted" },
    { who: "phone", text: "decodes the transaction itself. Destination is an exit I created: yes", tone: "good" },
    { who: "you", text: "hold to approve", tone: "signal", big: true },
    { who: "phone", text: "animated QR, 11.3 KB: ECDSA 64 B, ML-DSA 3,309 B, SLH-DSA 7,856 B", tone: "plain" },
    { who: "laptop", text: "verified 3 of 3. The guard fires the schedule.", tone: "good" },
  ];
  return { watch, sell, move, approve, titles: ["watch · live evidence", "sell · one paid call", "move · what each level does", "approve · offline phone"] };
}

export function Scene({ step, className }: { step: number; className?: string }) {
  const s = useScenes();
  const rows = [s.watch, s.sell, s.move, s.approve][step];
  return <SceneFrame title={s.titles[step]} rows={rows} replayKey={`${step}-${rows.length}`} className={className} />;
}

/** Mounts its children the first time they scroll into view so the stamp-in is seen. */
export function WhenSeen({ children, className, minH }: { children: React.ReactNode; className?: string; minH?: number }) {
  const [seen, setSeen] = useState(false);
  const ref = useCallback((node: HTMLElement | null) => {
    if (!node) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: "0px 0px -15% 0px" });
    io.observe(node);
  }, []);
  return <div ref={ref} className={className} style={minH ? { minHeight: minH } : undefined}>{seen ? children : null}</div>;
}
