"use client";
import Link from "next/link";
import { LEVELS, useLive, type ThreatData } from "@/lib/ui/live";
import { cn } from "@/lib/utils";

/** Level glyph: a different shape per level so status never relies on colour alone. */
export function LevelGlyph({ n, className }: { n: number; className?: string }) {
  const c = LEVELS[Math.max(0, Math.min(3, n))].color;
  return (
    <svg viewBox="0 0 12 12" className={cn("size-3", className)} aria-hidden>
      {n === 0 && <circle cx="6" cy="6" r="4.5" fill={c} />}
      {n === 1 && <path d="M6 1l5 5-5 5-5-5z" fill={c} />}
      {n === 2 && <path d="M6 1l5.5 10h-11z" fill={c} />}
      {n === 3 && <rect x="1.5" y="1.5" width="9" height="9" fill={c} />}
    </svg>
  );
}

export function ThreatChip({ className }: { className?: string }) {
  const { data, stale, loading, error } = useLive<ThreatData>("/api/data/threat", 30000);
  if (!data?.current && error) return <Link href="/threat" className={cn("inline-flex h-8 items-center rounded-sm border border-hairline-strong px-2.5 font-mono text-[12px] text-muted-foreground", className)}>level: retrying</Link>;
  if (loading || !data?.current) return <span className={cn("inline-flex h-8 w-20 animate-pulse rounded-sm bg-surface-2", className)} aria-hidden />;
  const c = data.current;
  const l = LEVELS[c.level] ?? LEVELS[0];
  return (
    <Link
      href="/threat"
      role={c.level === 3 ? "alert" : "status"}
      aria-live="polite"
      title={`Threat level ${l.code} ${l.label}. Open the evidence.`}
      className={cn("inline-flex h-8 items-center gap-1.5 rounded-sm border px-2.5 font-mono text-[12px] transition-colors hover:bg-surface-2", className)}
      style={{ borderColor: `color-mix(in oklab, ${l.color} 45%, transparent)`, color: l.color }}
    >
      <LevelGlyph n={c.level} />
      <span className="font-semibold">{l.code}</span>
      <span>{l.label}</span>
      {c.drill && <span className="rounded-[3px] border border-warn px-1 text-[10px] text-warn">DRILL</span>}
      {stale && <span className="text-warn">stale</span>}
    </Link>
  );
}
