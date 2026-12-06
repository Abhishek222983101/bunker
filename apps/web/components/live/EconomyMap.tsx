/* eslint-disable react-hooks/refs, react-hooks/purity -- imperative rAF animation: coins live in refs and are drawn each frame by design */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { KIND_COLOR, NODE_COLOR, type Ev, type NodeDef } from "./economy";

/*
 * Flat three-column flow: Outside agents (pay us) -> Bunker -> We pay.
 * Wide screens: SVG viewBox 1000 wide, edges are gentle horizontal S-curves between adjacent columns only.
 * Narrow screens: the same blocks stacked vertically; edges show for the focused node and for coins in flight.
 */
type Rect = { x: number; y: number; w: number; h: number };
type Pt = { x: number; y: number };
type Placed = { n: NodeDef; r: Rect };
type Route = { p0: Pt; c1: Pt; c2: Pt; p3: Pt; d: string };

const CARD_H = 52;
const MAX_COINS = 3;
const COIN_MS = 1500;

type Layout = {
  W: number; H: number; vertical: boolean; pos: Map<string, Placed>;
  headers: { x: number; y: number; title: string; sub: string; color: string }[];
  bunker: Rect; strip: Rect; sep: Rect | null; connectors: { x: number; y: number; kind: "in" | "out" }[];
};

function layout(nodes: NodeDef[], vertical: boolean, width: number): Layout {
  const pos = new Map<string, Placed>();
  const by = (g: NodeDef["group"]) => nodes.filter((n) => n.group === g).sort((a, b) => a.order - b.order);
  const headers: Layout["headers"] = [];
  const connectors: Layout["connectors"] = [];
  const put = (n: NodeDef, r: Rect) => pos.set(n.id, { n, r });

  if (!vertical) {
    const W = 1000;
    const out = by("outside"), own = by("owner"), bun = by("bunker"), pay = by("pay"), res = by("reserve");
    headers.push({ x: 115, y: 16, title: "Outside agents", sub: "other teams, they pay us", color: NODE_COLOR.outside });
    headers.push({ x: 500, y: 16, title: "Bunker", sub: "our four agents", color: NODE_COLOR.ours });
    headers.push({ x: 885, y: 16, title: "We pay", sub: "suppliers and swaps", color: NODE_COLOR.supplier });
    const top = 60;
    out.forEach((n, i) => put(n, { x: 20, y: top + i * 64, w: 190, h: CARD_H }));
    const ownY = top + out.length * 64 + 22;
    own.forEach((n) => put(n, { x: 20, y: ownY, w: 190, h: CARD_H }));
    const bunker: Rect = { x: 330, y: 44, w: 340, h: 16 + bun.length * CARD_H + (bun.length - 1) * 30 + 16 };
    bun.forEach((n, i) => put(n, { x: 350, y: 60 + i * (CARD_H + 30), w: 300, h: CARD_H }));
    pay.forEach((n, i) => put(n, { x: 790, y: 60 + i * (CARD_H + 30), w: 190, h: CARD_H }));
    const strip: Rect = { x: 330, y: bunker.y + bunker.h + 18, w: 340, h: 112 };
    res.forEach((n, i) => put(n, { x: 350 + i * 158, y: strip.y + 56, w: 142, h: 44 }));
    const H = Math.max(strip.y + strip.h, ownY + CARD_H) + 14;
    return { W, H, vertical, pos, headers, bunker, strip, sep: own.length ? { x: 20, y: ownY - 12, w: 190, h: 0 } : null, connectors };
  }

  const W = Math.max(300, Math.round(width));
  const cardW = Math.min(W - 56, 460), x0 = 8;
  const out = by("outside"), own = by("owner"), bun = by("bunker"), pay = by("pay"), res = by("reserve");
  const step = CARD_H + 10;
  let y = 0;
  headers.push({ x: x0 + 2, y: y + 14, title: "Outside agents", sub: "other teams, they pay us", color: NODE_COLOR.outside });
  y += 36;
  out.forEach((n) => { put(n, { x: x0, y, w: cardW, h: CARD_H }); y += step; });
  let sep: Rect | null = null;
  if (own.length) { y += 6; sep = { x: x0, y: y - 8, w: cardW, h: 0 }; own.forEach((n) => { put(n, { x: x0, y, w: cardW, h: CARD_H }); y += step; }); }
  connectors.push({ x: x0 + 24, y: y, kind: "in" });
  y += 40;
  headers.push({ x: x0 + 2, y: y + 14, title: "Bunker", sub: "our four agents", color: NODE_COLOR.ours });
  y += 42;
  const bunker: Rect = { x: x0 - 4, y: y - 6, w: cardW + 8, h: bun.length * step + 2 };
  bun.forEach((n) => { put(n, { x: x0 + 2, y, w: cardW - 4, h: CARD_H }); y += step; });
  y += 8;
  const strip: Rect = { x: x0, y, w: cardW, h: 112 };
  const half = (cardW - 36) / 2;
  res.forEach((n, i) => put(n, { x: x0 + 12 + i * (half + 12), y: strip.y + 56, w: half, h: 44 }));
  y = strip.y + strip.h;
  connectors.push({ x: x0 + 24, y: y + 8, kind: "out" });
  y += 48;
  headers.push({ x: x0 + 2, y: y + 14, title: "We pay", sub: "suppliers and swaps", color: NODE_COLOR.supplier });
  y += 42;
  pay.forEach((n) => { put(n, { x: x0, y, w: cardW, h: CARD_H }); y += step; });
  return { W, H: y + 6, vertical, pos, headers, bunker, strip, sep, connectors };
}

const cubic = (r: Route, t: number): Pt => {
  const u = 1 - t;
  return {
    x: u * u * u * r.p0.x + 3 * u * u * t * r.c1.x + 3 * u * t * t * r.c2.x + t * t * t * r.p3.x,
    y: u * u * u * r.p0.y + 3 * u * u * t * r.c1.y + 3 * u * t * t * r.c2.y + t * t * t * r.p3.y,
  };
};
const mk = (p0: Pt, c1: Pt, c2: Pt, p3: Pt): Route => ({ p0, c1, c2, p3, d: `M${p0.x},${p0.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${p3.x},${p3.y}` });
const colOf = (g: NodeDef["group"]) => (g === "outside" || g === "owner" ? 0 : g === "bunker" ? 1 : g === "pay" ? 2 : 3);

function routeOf(lay: Layout, from: string, to: string): Route | null {
  const a = lay.pos.get(from), b = lay.pos.get(to);
  if (!a || !b || a.n.group === "reserve" || b.n.group === "reserve") return null;
  // owner seed transfers to other agents are not drawn (they stay in the log); only the test buyer -> desk edge is
  if ((from === "owner" && to !== "desk") || (to === "owner" && from !== "desk")) return null;
  const ay = a.r.y + a.r.h / 2, by = b.r.y + b.r.h / 2;
  if (lay.vertical) {
    const xr = (p: Placed) => p.r.x + p.r.w;
    const x0 = xr(a), x1 = xr(b), k = Math.min(34, 14 + Math.abs(by - ay) / 18);
    return mk({ x: x0, y: ay }, { x: x0 + k, y: ay }, { x: x1 + k, y: by }, { x: x1, y: by });
  }
  const ca = colOf(a.n.group), cb = colOf(b.n.group);
  if (ca !== cb) {
    const right = ca < cb;
    const p0 = { x: right ? a.r.x + a.r.w : a.r.x, y: ay }, p3 = { x: right ? b.r.x : b.r.x + b.r.w, y: by };
    const xm = (p0.x + p3.x) / 2;
    return mk(p0, { x: xm, y: ay }, { x: xm, y: by }, p3);
  }
  // same column: adjacent cards are joined by a straight vertical line, others by a bracket in the left gutter
  const down = by > ay;
  const adjacent = Math.abs(by - ay) < CARD_H + 40;
  if (adjacent) {
    const cx = a.r.x + a.r.w / 2;
    const p0 = { x: cx, y: down ? a.r.y + a.r.h : a.r.y }, p3 = { x: cx, y: down ? b.r.y : b.r.y + b.r.h };
    return mk(p0, p0, p3, p3);
  }
  const x = a.r.x;
  return mk({ x, y: ay }, { x: x - 24, y: ay }, { x: x - 24, y: by }, { x, y: by });
}

type Coin = { id: number; ev: Ev; t0: number; route: Route };
type Edge = { id: string; a: string; b: string; route: Route; kind: Ev["kind"]; count: number; usd: number; both: boolean; dir: string };

const usdTxt = (u: number) => `$${u.toFixed(u < 0.1 ? 3 : 2)}`;

export function EconomyMap({ nodes, events, onFly, replayKey, reduced, focus, onFocus }: {
  nodes: NodeDef[]; events: Ev[]; onFly?: (ev: Ev, fresh: boolean) => void; replayKey?: { key: string; n: number } | null; reduced: boolean;
  focus: string | null; onFocus: (id: string | null) => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<string | null>(null);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const vertical = width > 0 && width < 780;
  const lay = useMemo(() => layout(nodes, vertical, width), [nodes, vertical, width]);
  const layRef = useRef(lay); layRef.current = lay;

  const edges = useMemo(() => {
    const m = new Map<string, { a: string; b: string; kinds: Map<string, number>; dirs: Map<string, number>; count: number; usd: number }>();
    for (const e of events) {
      if (!lay.pos.has(e.from) || !lay.pos.has(e.to)) continue;
      const [a, b] = e.from < e.to ? [e.from, e.to] : [e.to, e.from];
      const k = `${a}|${b}`;
      const cur = m.get(k) ?? { a, b, kinds: new Map(), dirs: new Map(), count: 0, usd: 0 };
      cur.count++; cur.usd += e.usd ?? 0;
      cur.kinds.set(e.kind, (cur.kinds.get(e.kind) ?? 0) + 1);
      const dk = `${e.from}>${e.to}`;
      cur.dirs.set(dk, (cur.dirs.get(dk) ?? 0) + 1);
      m.set(k, cur);
    }
    const top = (x: Map<string, number>) => [...x.entries()].sort((p, q) => q[1] - p[1])[0][0];
    const out: Edge[] = [];
    for (const [id, v] of m) {
      const dir = top(v.dirs);
      const [from, to] = dir.split(">");
      const route = routeOf(lay, from, to);
      if (!route) continue;
      out.push({ id, a: v.a, b: v.b, route, kind: top(v.kinds) as Ev["kind"], count: v.count, usd: v.usd, both: v.dirs.size > 1, dir });
    }
    return out;
  }, [events, lay]);

  const perNode = useMemo(() => {
    const m = new Map<string, { n: number; usd: number }>();
    for (const e of events) for (const id of [e.from, e.to]) { const c = m.get(id) ?? { n: 0, usd: 0 }; c.n++; c.usd += e.usd ?? 0; m.set(id, c); }
    return m;
  }, [events]);
  const flows = useMemo(() => {
    const f = { in: { n: 0, usd: 0 }, out: { n: 0, usd: 0 } };
    for (const e of events) {
      if (e.kind === "revenue") { f.in.n++; f.in.usd += e.usd ?? 0; }
      else if (e.kind === "cost" || e.kind === "swap") { f.out.n++; f.out.usd += e.usd ?? 0; }
    }
    return f;
  }, [events]);

  const eff = hover ?? focus;
  const neighbours = useMemo(() => {
    const s = new Set<string>();
    if (eff) for (const e of edges) { if (e.a === eff) s.add(e.b); if (e.b === eff) s.add(e.a); }
    return s;
  }, [edges, eff]);

  const coins = useRef<Coin[]>([]);
  const queue = useRef<{ ev: Ev; fresh: boolean }[]>([]);
  const lastLaunch = useRef(0);
  const pulses = useRef(new Map<string, number>());
  const nextId = useRef(1);
  const [, setFrame] = useState(0);
  const evRef = useRef(events); evRef.current = events;
  const flyCb = useRef(onFly); flyCb.current = onFly;

  const launch = (ev: Ev, fresh: boolean) => {
    flyCb.current?.(ev, fresh);
    const route = routeOf(layRef.current, ev.from, ev.to);
    if (!route || reduced) { pulses.current.set(ev.to, performance.now()); setFrame((f) => f + 1); return; }
    coins.current.push({ id: nextId.current++, ev, t0: performance.now(), route });
  };
  const fly = (ev: Ev, fresh = false, urgent = false) => {
    if (!layRef.current.pos.has(ev.from) || !layRef.current.pos.has(ev.to)) return;
    if (reduced) { launch(ev, fresh); return; }
    if (urgent) queue.current.unshift({ ev, fresh }); else queue.current.push({ ev, fresh });
    if (queue.current.length > 14) { const i = queue.current.findIndex((q) => !q.fresh); queue.current.splice(i < 0 ? 0 : i, 1); }
  };
  const flyRef = useRef(fly); flyRef.current = fly;
  const launchRef = useRef(launch); launchRef.current = launch;

  // Replay the last 12 once, then fly anything new the moment it appears; when idle, loop a slow replay of the recent ones.
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!events.length) return;
    if (seen.current === null) {
      seen.current = new Set(events.map((e) => e.key));
      events.slice(-12).forEach((e) => flyRef.current(e, false));
      return;
    }
    const fresh = events.filter((e) => !seen.current!.has(e.key));
    fresh.forEach((e) => { seen.current!.add(e.key); flyRef.current(e, true); });
  }, [events]);
  useEffect(() => {
    const t = setInterval(() => {
      if (coins.current.length || queue.current.length) return;
      const list = evRef.current.slice(-14);
      if (list.length) flyRef.current(list[Math.floor(Math.random() * list.length)], false);
    }, 4200);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!replayKey) return;
    const ev = evRef.current.find((e) => e.key === replayKey.key);
    if (ev) flyRef.current(ev, false, true);
  }, [replayKey]);

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const loop = () => {
      const now = performance.now();
      coins.current = coins.current.filter((c) => {
        const done = now - c.t0 >= COIN_MS;
        if (done) pulses.current.set(c.ev.to, now);
        return !done;
      });
      while (coins.current.length < MAX_COINS && queue.current.length && now - lastLaunch.current > 380) {
        const q = queue.current.shift()!;
        lastLaunch.current = now;
        launchRef.current(q.ev, q.fresh);
      }
      setFrame((f) => (f + 1) % 1e9);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  const now = typeof performance === "undefined" ? 0 : performance.now();
  const flying = new Set(coins.current.map((c) => `${[c.ev.from, c.ev.to].sort().join("|")}`));
  const markers = [...new Set(Object.values(KIND_COLOR))];

  return (
    <div ref={wrap} className="w-full">
      {width > 0 && (
        <svg viewBox={`0 0 ${lay.W} ${lay.H}`} className="block h-auto w-full select-none" role="group" aria-label="Map of the agent economy. Outside agents pay Bunker, Bunker pays its suppliers. Select a node to filter the log to it.">
          <defs>
            {markers.map((c) => (
              <marker key={c} id={`ah-${c.slice(1)}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M1 1 L9 5 L1 9 Z" fill={c} />
              </marker>
            ))}
            <radialGradient id="coin-glow"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset=".35" stopColor="currentColor" stopOpacity=".5" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></radialGradient>
          </defs>
          <style>{`.edge{stroke-dasharray:4 6;animation:edge-flow 1.6s linear infinite}@keyframes edge-flow{to{stroke-dashoffset:-20}}@media (prefers-reduced-motion:reduce){.edge{animation:none}}
.nd{cursor:pointer;outline:none;transition:opacity .18s}.nd .box{transition:stroke-width .12s,fill .12s}.nd:hover .box{stroke-width:2}.nd:focus-visible .box{stroke:#fff;stroke-width:2.5}
.ed,.pill{transition:opacity .18s}`}</style>

          {/* column headers */}
          {lay.headers.map((h) => (
            <g key={h.title}>
              <text x={h.x} y={h.y} textAnchor={vertical ? "start" : "middle"} fontSize="13" fontWeight="600" fill={h.color} letterSpacing=".02em">{h.title}</text>
              <text x={h.x} y={h.y + 15} textAnchor={vertical ? "start" : "middle"} fontSize="11" fill="#fff" fillOpacity=".5">{h.sub}</text>
            </g>
          ))}

          {/* Bunker group */}
          <rect x={lay.bunker.x} y={lay.bunker.y} width={lay.bunker.w} height={lay.bunker.h} rx="12" fill="#fff" fillOpacity=".025" stroke={NODE_COLOR.ours} strokeOpacity=".4" />
          {/* Reserve strip */}
          <g>
            <rect x={lay.strip.x} y={lay.strip.y} width={lay.strip.w} height={lay.strip.h} rx="10" fill="none" stroke="#fff" strokeOpacity=".16" strokeDasharray="3 4" />
            <text x={lay.strip.x + 12} y={lay.strip.y + 19} fontSize="12" fontWeight="600" fill="#fff" fillOpacity=".8">Reserve</text>
            <text x={lay.strip.x + 12} y={lay.strip.y + 34} fontSize="10.5" fill="#fff" fillOpacity=".5">vault 2-of-2 → sealed exits,</text>
            <text x={lay.strip.x + 12} y={lay.strip.y + 47} fontSize="10.5" fill="#fff" fillOpacity=".5">moves only via the ceremony</text>
          </g>
          {lay.sep && <line x1={lay.sep.x} x2={lay.sep.x + lay.sep.w} y1={lay.sep.y} y2={lay.sep.y} stroke="#fff" strokeOpacity=".18" strokeDasharray="2 5" />}

          {/* edges: one thin line per pair, between neighbouring blocks only */}
          {edges.map((e) => {
            const col = KIND_COLOR[e.kind];
            const rel = eff ? e.a === eff || e.b === eff : true;
            const live = flying.has(e.id);
            if (vertical && !(eff && rel) && !live) return null;
            const op = rel ? (vertical ? 0.9 : 0.6) : 0.08;
            const ext = !vertical && colOf(lay.pos.get(e.a)!.n.group) !== colOf(lay.pos.get(e.b)!.n.group);
            const fromId = e.dir.split(">")[0];
            const leftGap = ext && Math.min(colOf(lay.pos.get(e.a)!.n.group), colOf(lay.pos.get(e.b)!.n.group)) === 0;
            const t = leftGap ? (colOf(lay.pos.get(fromId)!.n.group) === 0 ? 0.42 : 0.58) : 0.5; // left gap: sit nearer the spread-out sources
            const mid = cubic(e.route, t);
            const txt = e.both ? `×${e.count} ⇄` : `×${e.count}${e.usd ? ` · ${usdTxt(e.usd)}` : ""}`;
            const pw = txt.length * 6.2 + 16;
            return (
              <g key={e.id}>
                <path d={e.route.d} fill="none" stroke={col} strokeOpacity={op} strokeWidth={eff && rel ? 2 : 1.4} className={`ed ${rel ? "edge" : ""}`} markerEnd={`url(#ah-${col.slice(1)})`} />
                {ext && (
                  <g className="pill" opacity={rel ? 1 : 0.12} pointerEvents="none">
                    <rect x={mid.x - pw / 2} y={mid.y - 9} width={pw} height="18" rx="9" fill="#0b0d14" stroke={col} strokeOpacity=".7" />
                    <text x={mid.x} y={mid.y + 3.6} textAnchor="middle" fontSize="10.5" fill={col} fontFamily="var(--font-plex-mono), monospace">{txt}</text>
                  </g>
                )}
              </g>
            );
          })}

          {/* section connectors on narrow screens */}
          {vertical && lay.connectors.map((c) => {
            const f = c.kind === "in" ? flows.in : flows.out;
            const col = c.kind === "in" ? KIND_COLOR.revenue : KIND_COLOR.cost;
            return (
              <g key={c.kind}>
                <line x1={c.x} x2={c.x} y1={c.y + 2} y2={c.y + 28} stroke={col} strokeOpacity=".6" strokeWidth="1.4" markerEnd={`url(#ah-${col.slice(1)})`} />
                <text x={c.x + 12} y={c.y + 19} fontSize="11" fill={col} fontFamily="var(--font-plex-mono), monospace">{c.kind === "in" ? "paid us" : "we pay"} ×{f.n}{f.usd ? ` · ${usdTxt(f.usd)}` : ""}</text>
              </g>
            );
          })}

          {/* nodes */}
          {[...lay.pos.values()].map(({ n, r }) => {
            const col = NODE_COLOR[n.kind];
            const owner = n.group === "owner";
            const on = eff === n.id;
            const dim = !!eff && !on && !neighbours.has(n.id);
            const pt = pulses.current.get(n.id);
            const p = pt ? Math.min(1, (now - pt) / 900) : 1;
            const cnt = perNode.get(n.id);
            const small = n.group === "reserve";
            return (
              <g
                key={n.id} className="nd" role="button" tabIndex={0} aria-pressed={focus === n.id}
                aria-label={`${n.label}, ${n.sub}${cnt ? `, ${cnt.n} payments` : ""}. ${focus === n.id ? "Press to clear filter." : "Press to filter the log."}`}
                opacity={dim ? 0.3 : owner ? 0.7 : 1}
                onMouseEnter={() => setHover(n.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(n.id)} onBlur={() => setHover(null)}
                onClick={() => onFocus(focus === n.id ? null : n.id)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onFocus(focus === n.id ? null : n.id); } }}
              >
                <rect className="box" x={r.x} y={r.y} width={r.w} height={r.h} rx="9" fill={on ? col : "#0c0e16"} fillOpacity={on ? 0.14 : 1} stroke={col} strokeOpacity={on ? 1 : 0.65} strokeWidth={on ? 2 : 1.2} strokeDasharray={owner ? "4 4" : undefined} />
                <rect x={r.x} y={r.y + 10} width="3.5" height={r.h - 20} rx="1.7" fill={col} fillOpacity={owner ? 0.5 : 0.9} />
                <text x={r.x + 16} y={r.y + (small ? 19 : 22)} fontSize={small ? 13 : 14.5} fontWeight="500" fill="#fff" fillOpacity=".95">{n.label}</text>
                <text x={r.x + 16} y={r.y + (small ? 35 : 39)} fontSize="10.5" fill="#fff" fillOpacity=".5" fontFamily="var(--font-plex-mono), monospace">{n.sub}</text>
                {vertical && !small && cnt && <text x={r.x + r.w - 12} y={r.y + 31} textAnchor="end" fontSize="11" fill={col} fontFamily="var(--font-plex-mono), monospace">×{cnt.n}</text>}
                {p < 1 && <rect x={r.x - p * 6} y={r.y - p * 6} width={r.w + p * 12} height={r.h + p * 12} rx={9 + p * 4} fill="none" stroke={col} strokeOpacity={0.8 * (1 - p)} strokeWidth="2" />}
              </g>
            );
          })}

          {/* coins: at most three at once */}
          {coins.current.map((c) => {
            const col = KIND_COLOR[c.ev.kind];
            const t = Math.min(1, (now - c.t0) / COIN_MS);
            const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            const pts = [0, 1, 2, 3].map((k) => cubic(c.route, Math.max(0, e - k * 0.03)));
            return (
              <g key={c.id} style={{ color: col }} pointerEvents="none">
                {pts.slice(1).map((p, k) => <circle key={k} cx={p.x} cy={p.y} r={4.4 - k * 0.9} fill={col} fillOpacity={0.45 - k * 0.12} />)}
                <circle cx={pts[0].x} cy={pts[0].y} r="15" fill="url(#coin-glow)" />
                <circle cx={pts[0].x} cy={pts[0].y} r="6.4" fill={col} stroke="#fff" strokeOpacity=".85" strokeWidth="1.2" />
                <text x={pts[0].x} y={pts[0].y + 3} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#05060a">$</text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
