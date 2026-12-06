"use client";
/**
 * Shared visual layer for the product pages: dotted-grid frames with corner brackets,
 * mono labels and dashed-arrow flows. Local copy (lane D); swap to components/ui/{CornerFrame,DotGrid} when stable.
 */
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

export const dots: CSSProperties = {
  backgroundImage: "radial-gradient(circle, rgb(9 9 11 / 0.16) 1px, transparent 1.2px)",
  backgroundSize: "16px 16px",
};
export const dotsDark: CSSProperties = {
  backgroundImage: "radial-gradient(circle, rgb(255 255 255 / 0.13) 1px, transparent 1.2px)",
  backgroundSize: "16px 16px",
};

export function Brackets({ className, color = "currentColor" }: { className?: string; color?: string }) {
  const c = "pointer-events-none absolute size-3.5";
  const s = { borderColor: color } as CSSProperties;
  return (
    <span className={cn("contents text-ink/50", className)} aria-hidden>
      <i className={cn(c, "left-0 top-0 border-l-2 border-t-2")} style={s} />
      <i className={cn(c, "right-0 top-0 border-r-2 border-t-2")} style={s} />
      <i className={cn(c, "bottom-0 left-0 border-b-2 border-l-2")} style={s} />
      <i className={cn(c, "bottom-0 right-0 border-b-2 border-r-2")} style={s} />
    </span>
  );
}

/** Dotted panel with corner brackets and an optional `[ label ]`. */
export function Frame({ label, children, className, dark, grid = true, pad = true, right }: { label?: string; children: ReactNode; className?: string; dark?: boolean; grid?: boolean; pad?: boolean; right?: ReactNode }) {
  return (
    <div
      className={cn("relative min-w-0 rounded-[2px] border", dark ? "border-white/15 bg-[#0b0c10] text-[#e7e8ee]" : "border-hairline-strong bg-surface", pad && "p-5 pt-9 md:p-8 md:pt-11", className)}
      style={grid ? (dark ? dotsDark : dots) : undefined}
    >
      <Brackets color={dark ? "rgb(255 255 255 / 0.55)" : "rgb(9 9 11 / 0.55)"} />
      {label && <span className={cn("absolute left-4 top-3 font-mono text-[12px] tracking-[0.02em]", dark ? "text-white/50" : "text-muted-foreground")}>[ {label} ]</span>}
      {right && <span className="absolute right-4 top-2.5">{right}</span>}
      {children}
    </div>
  );
}

/** A flow node: a small solid card that sits on a dotted frame. */
export function Node({ title, children, tone, className, active }: { title?: ReactNode; children?: ReactNode; tone?: "good" | "risk" | "warn" | "brand"; className?: string; active?: boolean }) {
  const t = { good: "border-good/50", risk: "border-risk/50", warn: "border-warn/50", brand: "border-signal/60" }[tone ?? "brand"];
  return (
    <div className={cn("min-w-0 rounded-[3px] border bg-surface p-4 shadow-[0_1px_0_rgb(9_9_11/0.04)]", tone ? t : "border-hairline-strong", active && "ring-2 ring-signal/30", className)}>
      {title && <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-muted-foreground">{title}</p>}
      {children}
    </div>
  );
}

/** Dashed arrow joining flow nodes. Horizontal on wide screens, vertical on phones. */
export function Arrow({ className, animate = true }: { className?: string; animate?: boolean }) {
  return (
    <span className={cn("flex shrink-0 items-center justify-center text-ink/55", className)} aria-hidden>
      <svg viewBox="0 0 44 14" className="hidden h-3.5 w-11 md:block"><line x1="1" y1="7" x2="36" y2="7" stroke="currentColor" strokeWidth="1.6" strokeDasharray="4 3" className={animate ? "dash-flow" : ""} /><path d="M34 2l7 5-7 5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
      <svg viewBox="0 0 14 36" className="h-9 w-3.5 md:hidden"><line x1="7" y1="1" x2="7" y2="28" stroke="currentColor" strokeWidth="1.6" strokeDasharray="4 3" className={animate ? "dash-flow" : ""} /><path d="M2 26l5 7 5-7" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
    </span>
  );
}

export function Flow({ children, className }: { children: ReactNode[]; className?: string }) {
  const kids = children.filter(Boolean);
  return (
    <div className={cn("flex flex-col items-stretch gap-2 md:flex-row md:items-stretch md:gap-3", className)}>
      {kids.map((k, i) => (
        <div key={i} className="contents">
          {k}
          {i < kids.length - 1 && <Arrow className="md:self-center" />}
        </div>
      ))}
    </div>
  );
}

/** Page-local keyframes (kept here so lane A's globals.css stays untouched). */
export function VisStyles() {
  return (
    <style>{`
      @keyframes bk-dash { to { stroke-dashoffset: -14; } }
      .dash-flow { animation: bk-dash 1.1s linear infinite; }
      @keyframes bk-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
      .bk-grow { transform-origin: left; animation: bk-grow 700ms var(--ease) both; }
      @keyframes bk-type { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
      @keyframes bk-pulse { 0%,100% { opacity: 1; } 50% { opacity: .35; } }
      .bk-pulse { animation: bk-pulse 1.4s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) { .dash-flow, .bk-grow, .bk-pulse { animation: none; } }
    `}</style>
  );
}

export function Big({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("tabular font-display text-[56px] leading-none tracking-[-0.02em] md:text-[84px]", className)}>{children}</p>;
}

/** Section heading used inside pages: big serif, one line of sub. */
export function Head({ children, sub, className }: { children: ReactNode; sub?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-7 md:mb-9", className)}>
      <h2 className="font-display text-[34px] leading-[1.02] text-balance md:text-[52px]">{children}</h2>
      {sub && <p className="mt-3 max-w-[56ch] text-[17px] leading-7 text-muted-foreground">{sub}</p>}
    </div>
  );
}

/** Large, easy-to-find proof chip (the kit's ProofChip is 11.5 px). */
export function Chip({ href, label, kind, className }: { href: string; label: string; kind?: string; className?: string }) {
  const ext = !href.startsWith("/");
  const cls = cn("group inline-flex min-h-11 max-w-full items-center gap-2.5 rounded-[3px] border-2 border-stamp/60 bg-surface px-3.5 font-mono text-[14px] font-medium leading-5 text-stamp transition-colors hover:border-stamp hover:bg-brand-soft", className);
  const inner = (
    <>
      <span className="size-2 shrink-0 rounded-full bg-stamp" aria-hidden />
      <span className="min-w-0 truncate">{label}</span>
      {kind && <span className="shrink-0 text-[12px] font-normal text-muted-foreground">{kind}</span>}
      <span aria-hidden className="shrink-0 transition-transform group-hover:translate-x-0.5">↗</span>
    </>
  );
  return ext ? <a href={href} target="_blank" rel="noreferrer" className={cls}>{inner}</a> : <a href={href} className={cls}>{inner}</a>;
}

/** Drop-in for kit Panel with bigger type, brackets and a status tone. */
export function Card({ title, right, children, className, tone, pad = true }: { title?: ReactNode; right?: ReactNode; children: ReactNode; className?: string; tone?: "tint" | "good" | "warn" | "risk"; pad?: boolean }) {
  const t = tone === "good" ? "bg-good-soft" : tone === "warn" ? "bg-warn-soft" : tone === "risk" ? "bg-risk-soft" : tone ? "bg-brand-soft" : "bg-surface";
  return (
    <div className={cn("relative min-w-0 rounded-[2px] border border-hairline-strong", t, className)}>
      <Brackets color="rgb(9 9 11 / 0.45)" />
      {(title || right) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-3.5">
          <p className="text-[17px] font-medium">{title}</p>
          {right}
        </div>
      )}
      <div className={cn(pad && "p-5 md:p-6")}>{children}</div>
    </div>
  );
}
