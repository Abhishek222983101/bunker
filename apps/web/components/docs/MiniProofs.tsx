"use client";
import Link from "next/link";
import proofs from "@/content/proofs.json";
import { Stat } from "@/components/kit";

export function MiniProofs() {
  const by: Record<string, [number, number]> = {};
  for (const r of proofs) { const t = r.id.split("-")[0].replace(/^G\d+$/, "G"); by[t] ??= [0, 0]; by[t][1]++; if (r.status === "done") by[t][0]++; }
  const tot = proofs.filter((r) => r.status === "done").length;
  const names: Record<string, string> = { G: "Rules", MPA: "Hedera MPA", SDA: "Hedera DeFi", ENS: "ENS", BLX: "Bloxchain" };
  return (
    <div className="not-prose my-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat label="Proven rows" value={`${tot} / ${proofs.length}`} href="/proofs" />
        {Object.entries(by).map(([k, [d, t]]) => <Stat key={k} label={names[k] ?? k} value={`${d} / ${t}`} href="/proofs" />)}
      </div>
      <p className="mt-3 text-[13px] text-muted-foreground">Counts come from the proof table bundled with this build. <Link href="/proofs" className="text-signal underline underline-offset-4">Open the proof wall</Link>.</p>
    </div>
  );
}
