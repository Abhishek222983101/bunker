// Liveness for /status and the GitHub watchdog: last watch tick, its age and outcome.
import { connection } from "next/server";
import { desc } from "drizzle-orm";
import { db, ticks, workerHeartbeats } from "@bunker/db";
import { json } from "@/lib/server/http";

export async function GET() {
  await connection();
  const [[t], [hb]] = await Promise.all([
    db().select().from(ticks).orderBy(desc(ticks.startedAt)).limit(1),
    db().select().from(workerHeartbeats).orderBy(desc(workerHeartbeats.at)).limit(1),
  ]);
  const age = (d?: Date | null) => (d ? Math.round((Date.now() - d.getTime()) / 1000) : null);
  return json({
    watch: t ? { last_tick: t.id, started: t.startedAt, finished: t.finishedAt, age_s: age(t.finishedAt ?? t.startedAt), error: t.error, steps: t.steps } : null,
    worker: hb ? { worker: hb.worker, age_s: age(hb.at) } : null,
    healthy: !!t && (age(t.finishedAt ?? t.startedAt) ?? 1e9) < 3 * 3600,
  }, { cache: 5 });
}
