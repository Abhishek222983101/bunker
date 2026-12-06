// Step implementations that need only Hedera + Neon (so the web routes and the laptop CLI share them). The Base and ENS steps live in scripts/demo.
import { and, desc, eq } from "drizzle-orm";
import { schedules, threatLevels, db as makeDb, type Db } from "@bunker/db";
import { hashscan, readRegistry, rotateKey } from "@bunker/hedera";
import { fireExit } from "./fire.ts";
import { tightenCaps } from "./caps.ts";
import type { StepOut } from "./drill-state.ts";

export const DRILL_ROTATE_AGENT = "desk" as const; // the guard is in the vault KeyList; desk's topic submit keys follow the rotation

export async function rotateStep(o: { db?: Db; agent?: "desk" | "watch" | "cfo"; force?: boolean } = {}): Promise<StepOut> {
  const r = await rotateKey(o.agent ?? DRILL_ROTATE_AGENT, { db: o.db, force: o.force ?? true });
  if (r.status !== "rotated") throw new Error(`rotation of ${r.agent} did not land: ${r.error ?? "unknown"}`);
  return {
    detail: `${r.agent} ${r.accountId}: key v${r.fromVersion} retired, v${r.toVersion} active${r.topicUpdates.length ? `; ${r.topicUpdates.length} topic submit key(s) follow` : ""}`,
    proofs: [{ label: "AccountUpdate (old and new key sign)", url: r.link! }, { label: `${r.agent} account`, url: hashscan.account(r.accountId) }, ...r.topicUpdates.map((t) => ({ label: "topic submit key follows", url: t.link }))],
  };
}

export async function tightenStep(o: { db?: Db; level: number; drill: boolean }): Promise<StepOut> {
  const caps = await tightenCaps({ level: o.level, reason: `L${o.level} ${o.drill ? "drill" : "threat"}: tighten CFO caps`, drill: o.drill, db: o.db });
  return { detail: `kv cfo.caps: multiplier ${caps.previous_multiplier} -> ${caps.multiplier}, rule ${caps.rule}${caps.expires_at ? ` (drill, lapses ${caps.expires_at.slice(11, 16)}Z)` : ""}` };
}

/** Fires the owner's pending phone-signed EXIT-1, or reports `needs_owner`. Never creates a destination. */
export async function exitStep(o: { db?: Db; ceremonyUrl?: string } = {}): Promise<StepOut> {
  const database = o.db ?? makeDb();
  const reg = await readRegistry(database);
  const vault = reg.accounts.vault?.id;
  const pending = (await database.select().from(schedules).where(and(eq(schedules.memo, "EXIT-1"), eq(schedules.status, "pending"), eq(schedules.purpose, "exit"))).orderBy(desc(schedules.createdAt)))
    .find((s) => (s.inner as { from?: string }).from === vault);
  if (!pending) return { status: "needs_owner", detail: `no phone-signed EXIT-1 is pending: the owner approves it on the phone at ${o.ceremonyUrl ?? "/ceremony"} (Exit to sealed-1, amount 50 to 100), then re-run this step`, proofs: o.ceremonyUrl ? [{ label: "Owner approves the exit", url: o.ceremonyUrl }] : [] };
  const tiny = Number((pending.inner as { tinybar?: string }).tinybar ?? 0) / 1e8;
  const r = await fireExit(pending.scheduleId, database);
  if (!r.executed) throw new Error(`guard signed (${r.fireTx}) but the schedule has not executed yet`);
  return { detail: `${tiny} HBAR vault ${vault} -> sealed-1, executed ${r.executedAt ?? ""}`, proofs: [{ label: "Exit schedule (phone + guard signed)", url: r.links.schedule }, { label: "Guard ScheduleSign", url: r.links.fireTx }] };
}

/** Writes a DRILL threat level (the real scored level keeps running underneath; the override expires). */
export async function setDrillLevel(level: number, o: { db?: Db; ttlMin?: number; note?: string } = {}): Promise<{ id: number; expires_at: string }> {
  const database = o.db ?? makeDb();
  const expires_at = new Date(Date.now() + (o.ttlMin ?? 10) * 60_000).toISOString();
  const [row] = await database.insert(threatLevels).values({ level, score: -1, drill: true, terms: { drill: true, expires_at, note: o.note ?? "drill" }, reasons: [`DRILL: ${o.note ?? "drill"}`] }).returning({ id: threatLevels.id });
  return { id: row!.id, expires_at };
}

export async function realLevel(database: Db = makeDb()): Promise<number | null> {
  const [r] = await database.select().from(threatLevels).where(eq(threatLevels.drill, false)).orderBy(desc(threatLevels.createdAt)).limit(1);
  return r?.level ?? null;
}
