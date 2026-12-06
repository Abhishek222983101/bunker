"use client";
// Local stand-ins for lane A's CornerFrame / DotGrid: a dotted panel with four corner brackets (tradeonmeridian-style).
import type { CSSProperties, ReactNode } from "react";

export function CornerPanel({ children, className = "", dots = true, tone, style, "data-testid": testid }: { children: ReactNode; className?: string; dots?: boolean; tone?: "blue" | "good" | "risk"; style?: CSSProperties; "data-testid"?: string }) {
  return (
    <div className={`cx-panel ${dots ? "cx-dots" : ""} ${className}`} data-tone={tone} style={style} data-testid={testid}>
      <i className="cx-c tl" aria-hidden /><i className="cx-c tr" aria-hidden /><i className="cx-c bl" aria-hidden /><i className="cx-c br" aria-hidden />
      {children}
    </div>
  );
}

/** A decorative QR-like glyph. `seed` changes the pattern; `live` re-rolls it so it looks like an animated code. */
export function QrGlyph({ seed = 1, size = 96, live = false, tick = 0 }: { seed?: number; size?: number; live?: boolean; tick?: number }) {
  const n = 13;
  const s = live ? seed + tick * 7919 : seed;
  const cells: boolean[] = [];
  let x = (s * 2654435761) >>> 0 || 1;
  for (let i = 0; i < n * n; i++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; cells.push((x & 3) > 0 && (x & 7) !== 0); }
  const finder = (cx: number, cy: number) => cx < 4 && cy < 4 || cx > n - 5 && cy < 4 || cx < 4 && cy > n - 5;
  return (
    <svg viewBox={`0 0 ${n} ${n}`} width={size} height={size} shapeRendering="crispEdges" aria-hidden style={{ background: "#fff", borderRadius: 4 }}>
      {cells.map((on, i) => { const cx = i % n, cy = Math.floor(i / n); return on && !finder(cx, cy) ? <rect key={i} x={cx} y={cy} width="1" height="1" fill="#09090b" /> : null; })}
      {[[0, 0], [n - 3, 0], [0, n - 3]].map(([fx, fy]) => (
        <g key={`${fx}${fy}`}><rect x={fx} y={fy} width="3" height="3" fill="#09090b" /><rect x={fx! + 0.5} y={fy! + 0.5} width="2" height="2" fill="#fff" /><rect x={fx! + 1} y={fy! + 1} width="1" height="1" fill="#09090b" /></g>
      ))}
    </svg>
  );
}

export function Airplane({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
    </svg>
  );
}

export const HASH = { schedule: "0.0.11759370", scheduleUrl: "https://hashscan.io/testnet/schedule/0.0.11759370", hcsUrl: "https://hashscan.io/testnet/topic/0.0.11757074/message/8", fireUrl: "https://hashscan.io/testnet/transaction/0.0.11757057%401796540481.125409714", pending: "0.0.11761510", pendingUrl: "https://hashscan.io/testnet/schedule/0.0.11761510" };
