// Turns /api/data/books into nodes, edges and payment events for the live economy map. Pure, no React.
export type Line = {
  ts: string; account: string; agent: string | null; category: string; direction: "in" | "out"; asset: string; amount: string;
  counterparty: string | null; counterparty_class: string | null; tx: string; link: string;
};
export type Books = {
  totals: { outside_revenue: number; ours_revenue: number; costs: { inference: number; data: number; network: number; defi: number }; jobs: { paid: number; outside: number }; profit: number; margin_per_job: number };
  balances: { agent: string; id: string | null }[];
  counterparties: { account: string; class: string; label: string | null }[];
  lines: Line[];
  as_of: string;
};

export type Kind = "outside" | "ours" | "supplier" | "infra";
/** group: which column / block the node sits in. order: row index inside the group. */
export type Group = "outside" | "owner" | "bunker" | "pay" | "reserve";
export type NodeDef = { id: string; label: string; sub: string; kind: Kind; group: Group; order: number };
export type EvKind = "revenue" | "cost" | "swap" | "vault" | "internal" | "ours";
export type Ev = { key: string; from: string; to: string; kind: EvKind; ts: number; usd: number | null; text: string; category: string; link: string; fromLabel: string; toLabel: string };

export const ACC = {
  rhizo: "0.0.11716689", scout: "0.0.11747187", vault: "0.0.11758134", sealed1: "0.0.11758135", sealed2: "0.0.11758139",
  whbar: "0.0.15057", koyuri: "0.0.11708160", alienx: "0.0.11644776", usdc: "0.0.429274",
} as const;

const KNOWN: Record<string, string> = { [ACC.koyuri]: "koyuri's auditor", [ACC.alienx]: "AlienX" };
export const short = (a: string) => a.replace(/^0\.0\./, "0.0.​");

export function buildNodes(b: Books | undefined): NodeDef[] {
  const outside = (b?.counterparties ?? []).filter((c) => c.class === "outside").map((c) => c.account);
  for (const a of [ACC.koyuri, ACC.alienx]) if (!outside.includes(a)) outside.push(a);
  // known teams first so the story reads top to bottom
  outside.sort((a, c) => Number(c in KNOWN) - Number(a in KNOWN));
  const nodes: NodeDef[] = outside.map((a, i) => ({ id: a, label: KNOWN[a] ?? "Outside agent", sub: a, kind: "outside" as const, group: "outside" as const, order: i }));
  nodes.push(
    { id: "owner", label: "Our test buyer", sub: "ours · not revenue", kind: "ours", group: "owner", order: 0 },
    // order inside Bunker is chosen so the three paid edges to Rhizo and the swap edge never cross
    { id: "watch", label: "watch", sub: "reads threats", kind: "ours", group: "bunker", order: 0 },
    { id: "desk", label: "desk", sub: "sells checks", kind: "ours", group: "bunker", order: 1 },
    { id: "cfo", label: "cfo", sub: "decides, swaps", kind: "ours", group: "bunker", order: 2 },
    { id: "guard", label: "guard", sub: "locks, rotates", kind: "ours", group: "bunker", order: 3 },
    { id: ACC.scout, label: "Scoutbook", sub: "data feed", kind: "supplier", group: "pay", order: 0 },
    { id: ACC.rhizo, label: "Rhizo", sub: "inference", kind: "supplier", group: "pay", order: 1 },
    { id: ACC.whbar, label: "SaucerSwap", sub: "WHBAR swaps", kind: "supplier", group: "pay", order: 2 },
    { id: ACC.vault, label: "Hedera vault", sub: "2 of 2 keys", kind: "infra", group: "reserve", order: 0 },
    { id: "sealed", label: "Sealed exits", sub: "never signed", kind: "infra", group: "reserve", order: 1 },
  );
  return nodes;
}

export function buildEvents(b: Books | undefined, nodes: NodeDef[]): Ev[] {
  if (!b) return [];
  const agentOf = new Map(b.balances.filter((x) => x.id).map((x) => [x.id as string, x.agent]));
  const ids = new Set(nodes.map((n) => n.id));
  const label = new Map(nodes.map((n) => [n.id, n.label]));
  const cls = new Map(b.counterparties.map((c) => [c.account, c.class]));
  const nodeFor = (acc: string | null, cat: string): string | null => {
    if (!acc) return null;
    if (agentOf.has(acc)) return agentOf.get(acc)!;
    if (acc === ACC.sealed1 || acc === ACC.sealed2) return "sealed";
    if (cls.get(acc) === "ours" || cat === "seed") return "owner";
    if (ids.has(acc)) return acc;
    if (cls.get(acc) === "outside") return acc;
    return null;
  };
  const out: Ev[] = [];
  const seen = new Set<string>();
  for (const l of b.lines) {
    if (l.category === "cost.network") continue;
    const me = agentOf.get(l.account);
    const cp = nodeFor(l.counterparty, l.category);
    if (!me || !cp) continue;
    const [from, to] = l.direction === "in" ? [cp, me] : [me, cp];
    const key = `${l.tx}|${from}|${to}|${l.amount}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const n = Number(l.amount);
    const usd = l.asset === ACC.usdc ? n / 1e6 : null;
    const text = usd != null ? `$${usd.toFixed(usd < 0.01 ? 4 : 3)}` : l.asset === "HBAR" ? `${(n / 1e8).toFixed(2)} HBAR` : `${n.toLocaleString("en")} units`;
    const kind: EvKind = l.category === "revenue" ? (cls.get(l.counterparty ?? "") === "ours" ? "ours" : "revenue")
      : l.category.startsWith("cost") ? "cost" : l.category === "internal" ? "internal"
      : from === ACC.whbar || to === ACC.whbar ? "swap" : to === ACC.vault || to === "sealed" ? "vault" : l.category === "seed" ? "ours" : "internal";
    out.push({ key, from, to, kind, ts: Number(l.ts) * 1000, usd, text, category: l.category, link: l.link, fromLabel: label.get(from) ?? from, toLabel: label.get(to) ?? to });
  }
  return out.sort((a, c) => a.ts - c.ts);
}

// Three colours only: green = outside pays us, blue = ours, amber = we pay.
export const KIND_COLOR: Record<EvKind, string> = { revenue: "#3ddc97", cost: "#f2b441", swap: "#f2b441", vault: "#aab0c4", internal: "#6f86ff", ours: "#6f86ff" };
export const NODE_COLOR: Record<Kind, string> = { outside: "#3ddc97", ours: "#6f86ff", supplier: "#f2b441", infra: "#aab0c4" };
/** Short badge for the log: revenue / inference / data / swap / internal (+ ours, reserve). */
export function badgeOf(e: Ev): { label: string; color: string } {
  if (e.kind === "revenue") return { label: "revenue", color: KIND_COLOR.revenue };
  if (e.kind === "ours") return { label: "ours", color: KIND_COLOR.ours };
  if (e.kind === "swap") return { label: "swap", color: KIND_COLOR.swap };
  if (e.kind === "vault") return { label: "reserve", color: KIND_COLOR.vault };
  if (e.kind === "cost") return e.category === "cost.data" ? { label: "data", color: KIND_COLOR.cost } : { label: "inference", color: KIND_COLOR.cost };
  return { label: "internal", color: KIND_COLOR.internal };
}
