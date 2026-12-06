import { CornerFrame } from "@/components/ui/CornerFrame";

export type FNode = { id: string; x: number; y: number; label: string; sub?: string; tone?: "ours" | "outside" | "chain" | "supplier" | "bad" };
export type FEdge = { from: string; to: string; label?: string; tone?: "bad" | "good" | "plain"; dur?: number };
const TONE = { ours: "#6f86ff", outside: "#3ddc97", chain: "#aab0c4", supplier: "#f2b441", bad: "#ff6a5c" };
const ETONE = { plain: "#9fb0ff", good: "#3ddc97", bad: "#ff6a5c" };

/** Animated integration diagram: dashed flowing arrows with a travelling dot. Server-safe SVG; motion stops under reduced-motion. */
export function FlowDiagram({ nodes, edges, label, h = 300, caption }: { nodes: FNode[]; edges: FEdge[]; label: string; h?: number; caption?: string }) {
  const at = (id: string) => nodes.find((n) => n.id === id)!;
  return (
    <CornerFrame tone="dark" label={label} className="rounded-sm">
      <div className="overflow-x-auto px-2 pb-2 pt-9">
        <svg viewBox={`0 0 900 ${h}`} className="block h-auto w-full min-w-[720px]" role="img" aria-label={caption ?? label}>
          <style>{`.fd{stroke-dasharray:5 7;animation:fd-flow 1.3s linear infinite}@keyframes fd-flow{to{stroke-dashoffset:-24}}@media (prefers-reduced-motion:reduce){.fd{animation:none}.fd-dot{display:none}}`}</style>
          <defs>
            {(["plain", "good", "bad"] as const).map((k) => (
              <marker key={k} id={`fa-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1 L9 5 L1 9" fill="none" stroke={ETONE[k]} strokeWidth="1.6" /></marker>
            ))}
          </defs>
          {edges.map((e, i) => {
            const a = at(e.from), b = at(e.to), t = e.tone ?? "plain";
            const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
            const x1 = a.x + (dx / d) * 52, y1 = a.y + (dy / d) * 26, x2 = b.x - (dx / d) * 56, y2 = b.y - (dy / d) * 30;
            const id = `fp-${label.replace(/\W/g, "")}-${i}`;
            return (
              <g key={i}>
                <path id={id} d={`M${x1},${y1} L${x2},${y2}`} stroke={ETONE[t]} strokeOpacity=".75" strokeWidth="1.5" fill="none" className="fd" markerEnd={`url(#fa-${t})`} />
                <circle r="4.5" fill={ETONE[t]} className="fd-dot"><animateMotion dur={`${e.dur ?? 2.6 + (i % 3) * 0.4}s`} repeatCount="indefinite" begin={`${(i % 4) * 0.5}s`}><mpath href={`#${id}`} /></animateMotion></circle>
                {e.label && <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 9} textAnchor="middle" fontSize="11" fill={ETONE[t]} fontFamily="var(--font-plex-mono), monospace">{e.label}</text>}
              </g>
            );
          })}
          {nodes.map((n) => (
            <g key={n.id}>
              <rect x={n.x - 50} y={n.y - 24} width="100" height="48" rx="6" fill="#0c0e16" stroke={TONE[n.tone ?? "chain"]} strokeWidth="1.4" />
              <text x={n.x} y={n.y - (n.sub ? 2 : -4)} textAnchor="middle" fontSize="12.5" fontWeight="500" fill="#fff">{n.label}</text>
              {n.sub && <text x={n.x} y={n.y + 13} textAnchor="middle" fontSize="9.5" fill="#fff" fillOpacity=".5" fontFamily="var(--font-plex-mono), monospace">{n.sub}</text>}
            </g>
          ))}
        </svg>
      </div>
    </CornerFrame>
  );
}
