"use client";
import { ThreatGauge } from "@/components/threat/ThreatGauge";
import { useLive, type ThreatData } from "@/lib/ui/live";
import { ApiReference } from "./ApiReference";
import { MiniProofs } from "./MiniProofs";

export function LiveBlock({ name }: { name: string }) {
  if (name === "threat") return <LiveThreat />;
  if (name === "api") return <ApiReference />;
  if (name === "proofs") return <MiniProofs />;
  return null;
}
function LiveThreat() {
  const { data, stale } = useLive<ThreatData>("/api/data/threat", 20000);
  return <div className="not-prose my-6 max-w-[460px]"><ThreatGauge data={data} stale={stale} /></div>;
}
