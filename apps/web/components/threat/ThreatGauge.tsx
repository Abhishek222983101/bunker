"use client";
import { LEVELS, ago, type ThreatData } from "@/lib/ui/live";
import { DataTag } from "@/components/kit";
import { cn } from "@/lib/utils";

const CX = 200, CY = 190, R = 150, W = 26;
const pt = (deg: number, r: number) => [CX + r * Math.cos((Math.PI * deg) / 180), CY - r * Math.sin((Math.PI * deg) / 180)];
/** Segment n spans 180 - 45n down to 180 - 45(n+1) degrees (left to right), with a small gap. */
function arc(n: number, gap = 1.6) {
  const a0 = 180 - 45 * n - gap, a1 = 180 - 45 * (n + 1) + gap;
  const [x0, y0] = pt(a0, R), [x1, y1] = pt(a1, R), [x2, y2] = pt(a1, R - W), [x3, y3] = pt(a0, R - W);
  return `M${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${R - W} ${R - W} 0 0 0 ${x3} ${y3}Z`;
}

/** Animated SVG gauge: four arc segments L0 to L3, a needle that swings to the current one, the score in the middle. Live data only. */
export function ThreatGauge({ data, stale, className }: { data?: ThreatData; stale?: boolean; className?: string }) {
  const c = data?.current;
  if (!c) return <div className={cn("h-72 animate-pulse rounded-[2px] bg-surface-2", className)} aria-hidden />;
  const l = LEVELS[c.level];
  const needleDeg = 180 - 45 * c.level - 22.5; // centre of the active segment
  const [nx, ny] = pt(0, R - W - 14);
  return (
    <div role={c.level === 3 ? "alert" : "status"} aria-live="polite" className={cn("flex flex-col items-center", className)}>
      <div className="flex w-full items-center justify-between gap-3">
        <span className="font-mono text-[13px] uppercase tracking-[0.08em] text-muted-foreground">Threat level now</span>
        <DataTag kind={c.drill ? "drill" : "live"} at={c.as_of} stale={stale} />
      </div>
      <svg viewBox="0 0 400 235" className="mt-2 w-full max-w-[560px]" role="img" aria-label={`Threat level ${l.code}, ${l.label}, score ${c.score}`}>
        {LEVELS.map((x) => (
          <path key={x.n} d={arc(x.n)} fill={x.n === c.level ? x.color : "var(--hairline-strong)"} opacity={x.n === c.level ? 1 : x.n < c.level ? 0.45 : 1} style={{ transition: "fill 600ms" }} />
        ))}
        {LEVELS.map((x) => {
          const [tx, ty] = pt(180 - 45 * x.n - 22.5, R + 17);
          return <text key={x.n} x={tx} y={ty + 4} textAnchor="middle" className={cn("font-mono text-[13px]", x.n === c.level ? "fill-ink font-semibold" : "fill-muted-foreground")}>{x.code}</text>;
        })}
        <g style={{ transformOrigin: `${CX}px ${CY}px`, transform: `rotate(${-(needleDeg - 0)}deg)`, animation: "bk-needle 1.1s var(--ease) both" }}>
          <line x1={CX} y1={CY} x2={nx} y2={ny} stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
        </g>
        <circle cx={CX} cy={CY} r="9" fill="var(--ink)" />
        <circle cx={CX} cy={CY} r="3.5" fill="var(--surface)" />
      </svg>
      <style>{`@keyframes bk-needle { from { transform: rotate(-180deg); } }`}</style>
      <p className="mt-1 font-display text-[88px] leading-none md:text-[120px]" style={{ color: l.color }}>{l.code}</p>
      <p className="mt-1 text-[24px] font-medium" style={{ color: l.color }}>{l.label}{c.drill ? " (drill)" : ""}</p>
      <dl className="mt-6 grid w-full max-w-[520px] grid-cols-3 gap-3 border-t border-hairline pt-5 text-center">
        <div><dt className="text-[14px] text-muted-foreground">Score</dt><dd className="tabular mt-1 font-mono text-[28px] leading-none">{c.score}</dd></div>
        <div><dt className="text-[14px] text-muted-foreground">Evidence</dt><dd className="tabular mt-1 font-mono text-[28px] leading-none">{c.sources.length}</dd></div>
        <div><dt className="text-[14px] text-muted-foreground">Scored</dt><dd className="mt-1 text-[17px] leading-[28px]">{ago(c.as_of)}</dd></div>
      </dl>
    </div>
  );
}
