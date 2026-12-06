// P6.6: the guard fires a pre-committed schedule. It can only ScheduleSign what a human already signed; it never builds a destination.
import { and, desc, eq } from "drizzle-orm";
import { schedules, db as makeDb, type Db } from "@bunker/db";
import { asAgent, hashscan } from "@bunker/hedera";
import { readSchedule, signSchedule, waitForSchedule } from "../../../hedera/src/schedule/index.ts";

export type FireResult = { scheduleId: string; fireTx: string; executed: boolean; executedAt?: string; links: { schedule: string; fireTx: string } };

/** `which` is a memo ("EXIT-1") or a schedule id ("0.0.…"). Refuses anything not pending in our own `schedules` table. */
export async function fireExit(which: string, database: Db = makeDb()): Promise<FireResult> {
  const isId = /^0\.0\.\d+$/.test(which);
  const [row] = await database.select().from(schedules)
    .where(isId ? eq(schedules.scheduleId, which) : and(eq(schedules.memo, which), eq(schedules.status, "pending")))
    .orderBy(desc(schedules.createdAt)).limit(1);
  if (!row) throw new Error(`no pending committed schedule for ${which}`);
  if (row.status !== "pending") throw new Error(`schedule ${row.scheduleId} is ${row.status}, not pending`);
  const live = await readSchedule(row.scheduleId);
  if (!live || live.deleted) throw new Error(`schedule ${row.scheduleId} is not live on the mirror`);
  if (live.executed) throw new Error(`schedule ${row.scheduleId} already executed`);
  const guard = await asAgent("guard", database);
  try {
    const fireTx = await signSchedule(row.scheduleId, guard.client);
    const after = await waitForSchedule(row.scheduleId, (s) => s.executed, 30_000).catch(() => null);
    const executed = !!after?.executed;
    if (executed) await database.update(schedules).set({ status: "executed", executedTx: fireTx }).where(eq(schedules.scheduleId, row.scheduleId));
    return { scheduleId: row.scheduleId, fireTx, executed, executedAt: after?.executedAt, links: { schedule: hashscan.schedule(row.scheduleId), fireTx: hashscan.tx(fireTx) } };
  } finally {
    guard.client.close();
  }
}
