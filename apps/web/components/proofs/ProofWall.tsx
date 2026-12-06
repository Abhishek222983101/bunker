"use client";
import { useMemo, useState } from "react";
import { Check, Circle } from "lucide-react";
import { ProofChip, Tabs, Stat } from "@/components/kit";
import { cn } from "@/lib/utils";

export type ProofRow = { id: string; title: string; url: string | null; chain: string | null; status: string; note?: string; links?: { label: string; url: string }[] };
const TRACKS: Record<string, string> = { G: "ETHGlobal rules", MPA: "Hedera: Most Profitable Agent", SDA: "Hedera: Smart DeFi Agent", ENS: "ENS", BLX: "Bloxchain" };
const trackOf = (id: string) => id.split("-")[0].replace(/^G\d+$/, "G");
const KIND: Record<string, string> = { Q: "Qualifier", X: "Extra", H: "Judged" };

export function ProofWall({ rows }: { rows: ProofRow[] }) {
  const [tab, setTab] = useState("all");
  const [show, setShow] = useState<"all" | "done" | "open">("all");
  const counts = useMemo(() => {
    const c: Record<string, { done: number; total: number }> = { all: { done: 0, total: 0 } };
    for (const r of rows) { const t = trackOf(r.id); c[t] ??= { done: 0, total: 0 }; c[t].total++; c.all.total++; if (r.status === "done") { c[t].done++; c.all.done++; } }
    return c;
  }, [rows]);
  const list = rows.filter((r) => (tab === "all" || trackOf(r.id) === tab) && (show === "all" || (show === "done") === (r.status === "done"))).sort((a, b) => Number(b.status === "done") - Number(a.status === "done"));
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Rows with a proof that opens" value={`${counts.all.done} / ${counts.all.total}`} sub="Everything else is shown and labelled not yet proven." />
        {Object.keys(TRACKS).slice(1).filter((k) => k !== "SDA").map((k) => <Stat key={k} label={TRACKS[k]} value={`${counts[k]?.done ?? 0} / ${counts[k]?.total ?? 0}`} />)}
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Tabs value={tab} onChange={setTab} tabs={[{ id: "all", label: "All" }, ...Object.entries(TRACKS).map(([id, label]) => ({ id, label: id === "G" ? "Rules" : id === "MPA" ? "Hedera MPA" : id === "SDA" ? "Hedera DeFi" : label, count: counts[id]?.total }))]} />
        <Tabs value={show} onChange={(v) => setShow(v as "all")} tabs={[{ id: "all", label: "Any status" }, { id: "done", label: "Proven" }, { id: "open", label: "Not yet" }]} />
      </div>
      <ul className="mt-5 overflow-hidden rounded-lg border border-hairline bg-surface">
        {list.map((r) => {
          const done = r.status === "done";
          const links = r.links?.length ? r.links : r.url ? [{ label: "Open", url: r.url }] : [];
          return (
            <li key={r.id} className="grid gap-x-5 gap-y-2 border-b border-hairline px-4 py-4 last:border-b-0 md:grid-cols-[96px_minmax(0,1fr)_minmax(0,1.1fr)]">
              <div className="flex items-center gap-2 font-mono text-[12.5px]">
                {done ? <Check className="size-4 text-good" strokeWidth={2.5} aria-label="proven" /> : <Circle className="size-3.5 text-muted-foreground" aria-label="not yet" />}
                {r.id}
              </div>
              <div className="min-w-0">
                <p className="text-[15px] leading-6">{r.title}</p>
                {r.note && <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">{r.note}</p>}
                {!done && <p className="mt-1 text-[12.5px] text-muted-foreground">Not yet proven{/^(MPA|SDA|ENS|BLX)-[QX]/.test(r.id) ? ` · ${KIND[r.id.split("-")[1][0]]} row` : ""}</p>}
              </div>
              <div className="flex flex-wrap content-start gap-1.5 md:justify-end">
                {links.slice(0, 6).map((l) => <ProofChip key={l.url} href={l.url} label={l.label.length > 34 ? l.label.slice(0, 32) + "…" : l.label} />)}
                {links.length > 6 && <span className="self-center text-[12px] text-muted-foreground">+{links.length - 6} more</span>}
              </div>
            </li>
          );
        })}
        {list.length === 0 && <li className={cn("px-4 py-8 text-center text-[14px] text-muted-foreground")}>No rows match this filter.</li>}
      </ul>
    </div>
  );
}
