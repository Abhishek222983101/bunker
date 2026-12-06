// The served threat level: the latest scored row, unless an unexpired drill overrides it (labelled drill:true).
import { and, desc, eq } from "drizzle-orm";
import { db, threatLevels } from "@bunker/db";
import { LEVEL_LABELS } from "@bunker/core";

export async function currentThreat() {
  const d = db();
  const [[real], [drill]] = await Promise.all([
    d.select().from(threatLevels).where(eq(threatLevels.drill, false)).orderBy(desc(threatLevels.createdAt)).limit(1),
    d.select().from(threatLevels).where(and(eq(threatLevels.drill, true))).orderBy(desc(threatLevels.createdAt)).limit(1),
  ]);
  const drillLive = drill && Date.parse((drill.terms as { expires_at?: string }).expires_at ?? "") > Date.now() ? drill : null;
  const row = drillLive ?? real;
  if (!row) return null;
  const signed = row.envelope as { payload?: Record<string, unknown>; envelope?: unknown } | null;
  return {
    level: row.level, label: LEVEL_LABELS[row.level] ?? "unknown", score: row.score, terms: row.terms, reasons: row.reasons,
    sources: (signed?.payload?.sources as unknown[]) ?? [], market: signed?.payload?.market ?? null,
    drill: !!drillLive, bootstrap: !!(row.terms as { bootstrap?: boolean })?.bootstrap,
    envelope: signed?.envelope ?? null, payload: signed?.payload ?? null, hcs_seq: row.hcsSeq ?? null,
    as_of: row.createdAt.toISOString(), real_level: drillLive && real ? real.level : undefined,
  };
}
