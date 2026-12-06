// Free public view of the threat level for the UI and the HCS anchor's link (the paid feed adds the signed envelope).
import { connection } from "next/server";
import { desc } from "drizzle-orm";
import { db, threatLevels, threatItems } from "@bunker/db";
import { currentThreat } from "@/lib/server/threat";
import { json } from "@/lib/server/http";

export async function GET() {
  await connection();
  const [cur, history, items] = await Promise.all([
    currentThreat(),
    db().select({ level: threatLevels.level, score: threatLevels.score, drill: threatLevels.drill, seq: threatLevels.hcsSeq, at: threatLevels.createdAt }).from(threatLevels).orderBy(desc(threatLevels.createdAt)).limit(50),
    db().select({ source: threatItems.source, title: threatItems.title, url: threatItems.url, severity: threatItems.severity, family: threatItems.family, why: threatItems.summary, published: threatItems.publishedAt, paid: threatItems.llmPaymentTx }).from(threatItems).orderBy(desc(threatItems.severity), desc(threatItems.publishedAt)).limit(30),
  ]);
  return json({ current: cur ? { ...cur, envelope: undefined, payload: undefined } : null, history, items }, { cache: 10 });
}
