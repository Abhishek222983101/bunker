// P7.6: the CFO reads watch's threat level from HCS (mirror), not from the DB. Top-level `t:"threat"` anchors carry `l`.
import { decodeAnchor, hashscan, mirror, type Anchor } from "@bunker/hedera";

export type HcsLevel = { level: 0 | 1 | 2 | 3; seq: number; at: string; url: string; topic: string; drill: boolean; anchorHash: string };

/** Newest threat anchor on the topic. `drill: "only"` returns the newest drill message, `"exclude"` skips drill ones (default). */
export async function readThreatFromHcs(topic: string, opts: { drill?: "exclude" | "only" | "any"; scan?: number } = {}): Promise<HcsLevel | null> {
  const mode = opts.drill ?? "exclude";
  for await (const m of mirror().topicMessages(topic, { order: "desc", max: opts.scan ?? 40 })) {
    const a: Anchor | null = decodeAnchor(m.message);
    if (!a || a.t !== "threat" || typeof a.l !== "number") continue;
    if (mode === "exclude" && a.d) continue;
    if (mode === "only" && !a.d) continue;
    const ms = Math.floor(Number(m.consensus_timestamp.split(".")[0]) * 1000);
    return { level: Math.min(3, Math.max(0, a.l)) as HcsLevel["level"], seq: m.sequence_number, at: new Date(ms).toISOString(), url: hashscan.message(topic, m.sequence_number), topic, drill: Boolean(a.d), anchorHash: a.h };
  }
  return null;
}
