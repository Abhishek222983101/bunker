"use client";
import { useMemo, useState } from "react";
import { Check, Circle, Film } from "lucide-react";
import { Chip, Frame } from "@/components/check/vis";
import { BONUS_NOT_ENTERED, TRACKS, stateOf, trackOf, type ProofState } from "@/content/proof-display";
import { cn } from "@/lib/utils";

export type ProofRow = { id: string; title: string; url: string | null; chain: string | null; status: string; note?: string; links?: { label: string; url: string }[] };
const KIND: Record<string, string> = { Q: "Qualifier", X: "Extra", H: "Judged" };
const SPONSOR_TONE: Record<string, string> = { Hedera: "border-ink/60 text-ink", ENS: "border-signal/60 text-signal", Bloxchain: "border-warn/60 text-warn", ETHGlobal: "border-hairline-strong text-muted-foreground" };

function Badge({ s }: { s: ProofState }) {
  if (s === "proven") return <span className="inline-flex items-center gap-1.5 rounded-[3px] border border-good/50 bg-good-soft px-2.5 py-1 font-mono text-[13px] font-semibold text-good"><Check className="size-4" strokeWidth={3} /> proven</span>;
  if (s === "video") return <span className="inline-flex items-center gap-1.5 rounded-[3px] border border-hairline-strong bg-surface-2 px-2.5 py-1 font-mono text-[13px] text-muted-ink"><Film className="size-4" /> in the demo video / at submission</span>;
  return <span className="inline-flex items-center gap-1.5 rounded-[3px] border border-warn/50 bg-warn-soft px-2.5 py-1 font-mono text-[13px] text-warn"><Circle className="size-3.5" /> not yet proven</span>;
}

export function ProofWall({ rows }: { rows: ProofRow[] }) {
  const [tab, setTab] = useState("all");
  const [show, setShow] = useState<"all" | ProofState>("all");
  const entered = useMemo(() => rows.filter((r) => stateOf(r.id, r.status) !== "bonus"), [rows]);
  const bonus = rows.filter((r) => stateOf(r.id, r.status) === "bonus");
  const counts = useMemo(() => {
    const c: Record<string, { proven: number; video: number; open: number; total: number }> = {};
    for (const r of entered) {
      const st = stateOf(r.id, r.status);
      for (const k of [trackOf(r.id), "all"]) { c[k] ??= { proven: 0, video: 0, open: 0, total: 0 }; c[k].total++; if (st === "proven" || st === "video" || st === "open") c[k][st]++; }
    }
    return c;
  }, [entered]);
  const order: Record<ProofState, number> = { proven: 0, video: 1, open: 2, bonus: 3 };
  const list = entered.filter((r) => (tab === "all" || trackOf(r.id) === tab) && (show === "all" || stateOf(r.id, r.status) === show)).sort((a, b) => order[stateOf(a.id, a.status)] - order[stateOf(b.id, b.status)]);
  const all = counts.all ?? { proven: 0, video: 0, open: 0, total: 0 };

  const chipCls = (on: boolean) => cn("min-h-11 rounded-[3px] border px-4 text-[15px] transition-colors", on ? "border-ink bg-ink text-bg" : "border-hairline-strong bg-surface hover:border-ink/50");
  return (
    <div>
      <Frame label="entered tracks, bonus excluded">
        <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
          <div><p className="tabular font-display text-[72px] leading-none md:text-[104px]">{all.proven}<span className="text-muted-foreground"> / {all.total}</span></p><p className="mt-2 text-[17px]">rows with a proof that opens</p></div>
          <div className="pb-2 text-[16px] leading-7 text-muted-foreground"><b className="font-medium text-ink">{all.video}</b> more in the demo video or at submission<br /><b className="font-medium text-ink">{all.open}</b> not yet proven</div>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-5">
          {TRACKS.map((t) => { const c = counts[t.id] ?? { proven: 0, video: 0, open: 0, total: 0 }; return (
            <button key={t.id} onClick={() => setTab(t.id)} className="rounded-[3px] border border-hairline-strong bg-surface p-4 text-left transition-colors hover:border-ink/50">
              <span className={cn("rounded-[3px] border px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase", SPONSOR_TONE[t.sponsor])}>{t.sponsor}</span>
              <p className="mt-2 text-[15px] font-medium leading-5">{t.label}</p>
              <p className="tabular mt-1 font-display text-[40px] leading-none">{c.proven}<span className="text-[24px] text-muted-foreground"> / {c.total}</span></p>
              {c.video > 0 && <p className="mt-1.5 text-[13px] text-muted-foreground">{c.video} in video</p>}
            </button>
          ); })}
        </div>
      </Frame>

      <div className="mt-10 grid gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Track">
          <button role="tab" aria-selected={tab === "all"} className={chipCls(tab === "all")} onClick={() => setTab("all")}>All tracks <span className="font-mono text-[12px] opacity-60">{all.total}</span></button>
          {TRACKS.map((t) => <button key={t.id} role="tab" aria-selected={tab === t.id} className={chipCls(tab === t.id)} onClick={() => setTab(t.id)}>{t.label} <span className="font-mono text-[12px] opacity-60">{counts[t.id]?.total ?? 0}</span></button>)}
        </div>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Status">
          {([["all", "Any status"], ["proven", "Proven"], ["video", "In the video"], ["open", "Not yet"]] as const).map(([id, l]) => <button key={id} role="tab" aria-selected={show === id} className={chipCls(show === id)} onClick={() => setShow(id as "all")}>{l}</button>)}
        </div>
      </div>

      <ul className="mt-6 overflow-hidden rounded-[2px] border border-hairline-strong bg-surface">
        {list.map((r) => {
          const st = stateOf(r.id, r.status), tr = TRACKS.find((t) => t.id === trackOf(r.id));
          const links = r.links?.length ? r.links : r.url && /^https?:\/\//.test(r.url) ? [{ label: "Open", url: r.url }] : [];
          return (
            <li key={r.id} className="grid gap-x-6 gap-y-3 border-b border-hairline px-4 py-5 last:border-b-0 md:grid-cols-[120px_minmax(0,1fr)_minmax(0,1fr)] md:px-6">
              <div className="flex items-start gap-3 md:flex-col md:gap-2">
                <span className="font-mono text-[17px] font-medium">{r.id}</span>
                {tr && <span className={cn("rounded-[3px] border px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase", SPONSOR_TONE[tr.sponsor])}>{tr.sponsor}</span>}
              </div>
              <div className="min-w-0">
                <p className="text-[17px] leading-7">{r.title}</p>
                {r.note && <p className="mt-1 text-[14.5px] leading-6 text-muted-foreground">{r.note}</p>}
                <div className="mt-2.5 flex flex-wrap items-center gap-2"><Badge s={st} />{/^(MPA|SDA|ENS|BLX)-[QXH]/.test(r.id) && <span className="font-mono text-[12.5px] text-muted-foreground">{KIND[r.id.split("-")[1][0]]} row</span>}</div>
              </div>
              <div className="flex flex-wrap content-start gap-2 md:justify-end">
                {links.slice(0, 4).map((l) => <Chip key={l.url} href={l.url} label={l.label.length > 30 ? l.label.slice(0, 28) + "…" : l.label} />)}
                {links.length > 4 && <span className="self-center text-[13.5px] text-muted-foreground">+{links.length - 4} more</span>}
                {r.url && !links.length && <span className="max-w-full self-center text-[14px] leading-5 text-muted-foreground">{r.url.length > 90 ? r.url.slice(0, 88) + "…" : r.url}</span>}
              </div>
            </li>
          );
        })}
        {list.length === 0 && <li className="px-4 py-10 text-center text-[16px] text-muted-foreground">No rows match this filter.</li>}
      </ul>

      {bonus.length > 0 && (
        <details className="mt-8 rounded-[2px] border border-hairline-strong bg-surface-2/50 px-5 py-4">
          <summary className="cursor-pointer text-[16px] font-medium">Bonus tracks not entered ({bonus.length})</summary>
          <ul className="mt-3 grid gap-2 text-[15px] leading-6 text-muted-foreground">
            {bonus.map((r) => <li key={r.id}><span className="font-mono text-ink">{r.id}</span> {r.title}. {BONUS_NOT_ENTERED[r.id]}</li>)}
          </ul>
        </details>
      )}
    </div>
  );
}
