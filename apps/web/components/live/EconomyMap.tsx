/* eslint-disable react-hooks/refs, react-hooks/purity -- imperative rAF animation: coins live in refs and are drawn each frame by design */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { KIND_COLOR, NODE_COLOR, type Ev, type NodeDef } from "./economy";

/*
 * Perspective map of the agent economy. World coords: x in [-1,1], z in [0,1] (0 = far, 1 = near).
 * A small projection puts far nodes higher, smaller and narrower, so the plane reads as 3-D while labels stay flat.
 */
const W = 1000, H = 600;
const depth = (z: number) => 0.6 + 0.4 * z;
const proj = (x: number, z: number) => ({ x: 500 + x * 450 * depth(z), y: 80 + 420 * z, s: depth(z) });

type Pt = { x: number; y: number };
const ctrl = (a: Pt, b: Pt): Pt => {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 26 - d * 0.2 };
};
const quad = (a: Pt, c: Pt, b: Pt, t: number): Pt => ({
  x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * c.x + t * t * b.x,
  y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * c.y + t * t * b.y,
});

type Coin = { id: number; ev: Ev; t0: number; dur: number };
export type MapHandle = { fly: (ev: Ev) => void };

export function EconomyMap({ nodes, events, onFly, replayKey, reduced }: {
  nodes: NodeDef[]; events: Ev[]; onFly?: (ev: Ev, fresh: boolean) => void; replayKey?: { key: string; n: number } | null; reduced: boolean;
}) {
  const pos = useMemo(() => new Map(nodes.map((n) => [n.id, { ...proj(n.x, n.z), n }])), [nodes]);
  const edges = useMemo(() => {
    const m = new Map<string, { from: string; to: string; kind: Ev["kind"]; count: number; usd: number }>();
    for (const e of events) {
      const k = `${e.from}>${e.to}`;
      const cur = m.get(k) ?? { from: e.from, to: e.to, kind: e.kind, count: 0, usd: 0 };
      cur.count++; cur.usd += e.usd ?? 0;
      m.set(k, cur);
    }
    return [...m.values()].filter((e) => pos.has(e.from) && pos.has(e.to));
  }, [events, pos]);

  const coins = useRef<Coin[]>([]);
  const pulses = useRef(new Map<string, number>());
  const nextId = useRef(1);
  const [, setFrame] = useState(0);
  const evRef = useRef(events); evRef.current = events;
  const flyCb = useRef(onFly); flyCb.current = onFly;

  const fly = (ev: Ev, fresh = false) => {
    if (!pos.has(ev.from) || !pos.has(ev.to)) return;
    flyCb.current?.(ev, fresh);
    if (reduced) { pulses.current.set(ev.to, performance.now()); setFrame((f) => f + 1); return; }
    coins.current.push({ id: nextId.current++, ev, t0: performance.now(), dur: 1700 });
  };
  const flyRef = useRef(fly); flyRef.current = fly;

  // Replay the last 40 once, then fly anything new the moment it appears; between polls, loop a slow replay of the recent ones.
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!events.length) return;
    if (seen.current === null) {
      seen.current = new Set(events.map((e) => e.key));
      const last = events.slice(-40);
      last.forEach((e, i) => setTimeout(() => flyRef.current(e, false), 400 + i * 480));
      return;
    }
    const fresh = events.filter((e) => !seen.current!.has(e.key));
    fresh.forEach((e, i) => { seen.current!.add(e.key); setTimeout(() => flyRef.current(e, true), i * 700); });
  }, [events]);
  useEffect(() => {
    const t = setInterval(() => {
      const list = evRef.current.slice(-14);
      if (list.length) flyRef.current(list[Math.floor(Math.random() * list.length)], false);
    }, 3600);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!replayKey) return;
    const ev = evRef.current.find((e) => e.key === replayKey.key);
    if (ev) flyRef.current(ev, false);
  }, [replayKey]);

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const loop = () => {
      const now = performance.now();
      coins.current = coins.current.filter((c) => {
        const done = now - c.t0 >= c.dur;
        if (done) pulses.current.set(c.ev.to, now);
        return !done;
      });
      setFrame((f) => (f + 1) % 1e9);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  const now = typeof performance === "undefined" ? 0 : performance.now();
  const gridZ = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
  const gridX = [-1, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1];
  const near = proj(0, 1), far = proj(0, 0);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full min-w-[760px]" role="img" aria-label="Map of the agent economy: outside agents pay our desk, our agents pay suppliers, swap on SaucerSwap and fund a vault.">
      <defs>
        {(Object.keys(KIND_COLOR) as Ev["kind"][]).map((k) => (
          <marker key={k} id={`ah-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M1 1 L9 5 L1 9" fill="none" stroke={KIND_COLOR[k]} strokeWidth="1.6" />
          </marker>
        ))}
        <radialGradient id="coin-glow"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset=".35" stopColor="currentColor" stopOpacity=".55" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></radialGradient>
        <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity=".05" /></linearGradient>
      </defs>
      <style>{`.edge{stroke-dasharray:5 7;animation:edge-flow 1.4s linear infinite}@keyframes edge-flow{to{stroke-dashoffset:-24}}@media (prefers-reduced-motion:reduce){.edge{animation:none}}`}</style>

      {/* floor plane */}
      <polygon points={`${proj(-1.05, 0).x},${far.y} ${proj(1.05, 0).x},${far.y} ${proj(1.05, 1).x},${near.y} ${proj(-1.05, 1).x},${near.y}`} fill="url(#floor)" />
      <g stroke="#fff" strokeOpacity=".16" strokeDasharray="1 5" strokeLinecap="round">
        {gridZ.map((z) => <line key={z} x1={proj(-1.05, z).x} y1={proj(0, z).y} x2={proj(1.05, z).x} y2={proj(0, z).y} />)}
        {gridX.map((x) => <line key={x} x1={proj(x, 0).x} y1={far.y} x2={proj(x, 1).x} y2={near.y} />)}
      </g>

      {/* edges: dashed arrows, only where a real payment exists */}
      {edges.map((e) => {
        const a = pos.get(e.from)!, b = pos.get(e.to)!;
        const c = ctrl(a, b);
        const col = KIND_COLOR[e.kind];
        const m = quad(a, c, b, 0.5);
        const ra = 20 * a.s, rb = 22 * b.s;
        const ang = (p: Pt, q: Pt) => Math.atan2(q.y - p.y, q.x - p.x);
        const a0 = ang(a, c), a1 = ang(c, b);
        const start = { x: a.x + Math.cos(a0) * ra, y: a.y - 8 * a.s + Math.sin(a0) * ra * 0.6 };
        const end = { x: b.x - Math.cos(a1) * (rb + 6), y: b.y - 8 * b.s - Math.sin(a1) * rb * 0.6 };
        return (
          <g key={`${e.from}>${e.to}`}>
            <path d={`M${start.x},${start.y} Q${c.x},${c.y - 8} ${end.x},${end.y}`} fill="none" stroke={col} strokeOpacity=".55" strokeWidth={1 + Math.min(1.6, Math.log2(e.count + 1) * 0.4)} className="edge" markerEnd={`url(#ah-${e.kind})`} />
            {e.count > 1 && <text x={m.x} y={m.y - 10} textAnchor="middle" fontSize="10" fill={col} fillOpacity=".9" fontFamily="var(--font-plex-mono), monospace">x{e.count}{e.usd ? ` · $${e.usd.toFixed(e.usd < 0.1 ? 3 : 2)}` : ""}</text>}
          </g>
        );
      })}

      {/* nodes */}
      {[...pos.values()].sort((a, b) => a.y - b.y).map(({ x, y, s, n }) => {
        const col = NODE_COLOR[n.kind];
        const r = 25 * s;
        const pt = pulses.current.get(n.id);
        const p = pt ? Math.min(1, (now - pt) / 900) : 1;
        return (
          <g key={n.id}>
            <ellipse cx={x} cy={y + 4 * s} rx={r * 1.5} ry={r * 0.52} fill={col} fillOpacity=".12" />
            <ellipse cx={x} cy={y + 2 * s} rx={r * 1.05} ry={r * 0.36} fill="#05060a" stroke={col} strokeOpacity=".7" />
            <rect x={x - r * 0.9} y={y - 16 * s} width={r * 1.8} height={r * 1.2} rx={r * 0.35} fill="#0c0e16" stroke={col} strokeWidth="1.4" />
            <circle cx={x} cy={y - 16 * s + r * 0.6} r={r * 0.22} fill={col} />
            {p < 1 && <ellipse cx={x} cy={y + 2 * s} rx={r * (1 + p * 1.6)} ry={r * 0.36 * (1 + p * 1.6)} fill="none" stroke={col} strokeOpacity={0.8 * (1 - p)} strokeWidth="2" />}
            <text x={x} y={y + 22 * s + 8} textAnchor="middle" fontSize="13.5" fill="#fff" fillOpacity=".92" fontWeight="500">{n.label}</text>
            <text x={x} y={y + 22 * s + 22} textAnchor="middle" fontSize="10" fill="#fff" fillOpacity=".5" fontFamily="var(--font-plex-mono), monospace">{n.sub}</text>
          </g>
        );
      })}

      {/* coins with glow trails */}
      {coins.current.map((c) => {
        const a = pos.get(c.ev.from), b = pos.get(c.ev.to);
        if (!a || !b) return null;
        const cc = ctrl(a, b);
        const col = KIND_COLOR[c.ev.kind];
        const t = Math.min(1, (now - c.t0) / c.dur);
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const lift = (p: Pt) => ({ x: p.x, y: p.y - 14 });
        const pts = [0, 1, 2, 3, 4, 5, 6].map((k) => lift(quad(a, cc, b, Math.max(0, e - k * 0.028))));
        return (
          <g key={c.id} style={{ color: col }}>
            {pts.slice(1).map((p, k) => <circle key={k} cx={p.x} cy={p.y} r={4.4 - k * 0.55} fill={col} fillOpacity={0.5 - k * 0.07} />)}
            <circle cx={pts[0].x} cy={pts[0].y} r="15" fill="url(#coin-glow)" />
            <circle cx={pts[0].x} cy={pts[0].y} r="6.2" fill={col} stroke="#fff" strokeOpacity=".85" strokeWidth="1.2" />
            <text x={pts[0].x} y={pts[0].y + 3} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#05060a">$</text>
          </g>
        );
      })}
    </svg>
  );
}
