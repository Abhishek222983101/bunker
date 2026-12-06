import { Check, Circle } from "lucide-react";
import { ProofChip } from "@/components/kit";
import proofs from "@/content/proofs.json";

type Row = { id: string; title: string; url: string | null; chain: string | null; status: string };
const ALL = proofs as Row[];
const isBonus = (r: Row) => /-X1$/.test(r.id) && r.status === "planned" && /^(MPA|ENS)/.test(r.id);
const isVideo = (r: Row) => r.status === "planned" && /video|feedback/i.test(r.title);

export function CriteriaList({ prefixes, title }: { prefixes: string[]; title?: string }) {
  const rows = ALL.filter((r) => prefixes.some((p) => r.id.startsWith(p + "-")));
  const main = rows.filter((r) => !isBonus(r));
  const bonus = rows.filter(isBonus);
  const done = main.filter((r) => r.status === "done").length;
  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        {title && <h3 className="font-display text-[26px] leading-none md:text-[32px]">{title}</h3>}
        <p className="font-mono text-[12px] text-muted-foreground">{done} of {main.length} proven</p>
      </div>
      <ul className="divide-y divide-hairline rounded-sm border border-hairline bg-surface">
        {main.map((r) => {
          const ok = r.status === "done";
          const http = r.url?.startsWith("http") || r.url?.startsWith("/");
          return (
            <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-3">
              <span className={ok ? "text-good" : "text-muted-foreground"} aria-label={ok ? "proven" : "not yet"}>{ok ? <Check className="size-4" strokeWidth={2.5} /> : <Circle className="size-4" strokeWidth={1.5} />}</span>
              <span className="w-[64px] shrink-0 font-mono text-[11.5px] text-muted-foreground">{r.id}</span>
              <span className="min-w-0 flex-1 basis-[220px] text-[14px] leading-5">{r.title}</span>
              {ok && http && <ProofChip href={r.url!} />}
              {ok && !http && r.url && <span className="max-w-[360px] truncate font-mono text-[11.5px] text-muted-foreground" title={r.url}>{r.url}</span>}
              {!ok && <span className="rounded-sm border border-hairline-strong px-1.5 font-mono text-[11px] leading-5 text-muted-foreground">{isVideo(r) ? "in the demo video" : "planned"}</span>}
            </li>
          );
        })}
      </ul>
      {bonus.length > 0 && (
        <details className="mt-3 text-[13px] text-muted-foreground">
          <summary className="cursor-pointer select-none py-1">Bonus tracks we did not enter ({bonus.length})</summary>
          <ul className="mt-1 space-y-1">{bonus.map((r) => <li key={r.id}><span className="font-mono text-[11.5px]">{r.id}</span> {r.title}. Mainnet needs real money; Bunker is testnet only.</li>)}</ul>
        </details>
      )}
    </div>
  );
}
