"use client";
import { LEVELS, ago, type ThreatData } from "@/lib/ui/live";
import { LevelGlyph } from "@/components/site/ThreatChip";
import { DataTag } from "@/components/kit";
import { cn } from "@/lib/utils";

/** Four segments, the current one lit, an animated marker, and the score under it. Live data only. */
export function ThreatGauge({ data, stale, className }: { data?: ThreatData; stale?: boolean; className?: string }) {
  const c = data?.current;
  if (!c) return <div className={cn("h-52 animate-pulse rounded-lg bg-surface-2", className)} aria-hidden />;
  const l = LEVELS[c.level];
  return (
    <div role={c.level === 3 ? "alert" : "status"} aria-live="polite" className={cn("rounded-lg border bg-surface p-5", className)} style={{ borderColor: `color-mix(in oklab, ${l.color} 40%, transparent)` }}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] text-muted-foreground">Threat level now</p>
          <p className="mt-1 flex items-center gap-2.5 font-display text-[56px] leading-none" style={{ color: l.color }}>
            <LevelGlyph n={c.level} className="size-7" /> {l.code}
          </p>
          <p className="mt-1 text-[17px] font-medium" style={{ color: l.color }}>{l.label}{c.drill ? " (drill)" : ""}</p>
        </div>
        <DataTag kind={c.drill ? "drill" : "live"} at={c.as_of} stale={stale} />
      </div>
      <div className="mt-5 grid grid-cols-4 gap-1.5" aria-hidden>
        {LEVELS.map((x) => (
          <div key={x.n} className="relative">
            <div className={cn("h-3 transition-[background-color,opacity] duration-[600ms]", x.n <= c.level ? "opacity-100" : "bg-hairline-strong opacity-100")} style={x.n <= c.level ? { background: x.color } : undefined} />
            <p className={cn("mt-1.5 font-mono text-[11.5px]", x.n === c.level ? "font-semibold text-ink" : "text-muted-foreground")}>{x.code}</p>
            {x.n === c.level && <span className="absolute -top-1.5 left-0 text-[10px] leading-none" style={{ color: x.color }}>▼</span>}
          </div>
        ))}
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-hairline pt-4 text-[13px]">
        <div><dt className="text-muted-foreground">Score</dt><dd className="tabular mt-0.5 font-mono text-[15px]">{c.score}</dd></div>
        <div><dt className="text-muted-foreground">Evidence</dt><dd className="tabular mt-0.5 font-mono text-[15px]">{c.sources.length}</dd></div>
        <div><dt className="text-muted-foreground">Scored</dt><dd className="mt-0.5 text-[14px]">{ago(c.as_of)}</dd></div>
      </dl>
      <p className="mt-4 text-[13.5px] leading-6 text-muted-foreground">{l.does}</p>
    </div>
  );
}
