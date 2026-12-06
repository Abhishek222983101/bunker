// Watchlist product (PE.6): $0.05 per account per 24 h. The watch agent re-checks each active account on every run and
// pushes an alert over HCS (the threat topic, signed by watch's key) when its grade or the threat level changes.
// No webhooks, so there is no SSRF path: the buyer reads the topic (or GET /api/data/agents/watchlist?account=).
import { and, eq, gt } from "drizzle-orm";
import { kv, watchlist, type Db } from "@bunker/db";
import { asAgent, publish, readRegistry } from "@bunker/hedera";
import { runCheck } from "../desk/check/index.ts";

export const WATCHLIST_PRICE = 50_000n; // USDC micro, per account per 24 h
export const WATCH_TTL_MS = 24 * 3600_000;
const MAX_PER_RUN = 15;

export async function addToWatchlist(db: Db, a: { account: string; payer: string; paymentId?: number | null }) {
  const now = Date.now();
  const [live] = await db.select().from(watchlist).where(and(eq(watchlist.account, a.account), eq(watchlist.payer, a.payer), gt(watchlist.expiresAt, new Date(now)))).limit(1);
  if (live) { // renew: another 24 h on top of what is left
    const expiresAt = new Date(live.expiresAt.getTime() + WATCH_TTL_MS);
    await db.update(watchlist).set({ expiresAt }).where(eq(watchlist.id, live.id));
    return { id: live.id, expiresAt, renewed: true };
  }
  const expiresAt = new Date(now + WATCH_TTL_MS);
  const [row] = await db.insert(watchlist).values({ account: a.account, payer: a.payer, paymentId: a.paymentId ?? null, expiresAt }).returning({ id: watchlist.id });
  return { id: row!.id, expiresAt, renewed: false };
}

export type Alert = { at: string; account: string; why: "baseline" | "grade_changed" | "threat_level_changed"; grade: string; prevGrade: string | null; level: number; hcs?: { topic: string; seq: number } };

/** Re-checks active accounts; alerts on change. Never throws for one bad account. */
export async function monitorWatchlist(db: Db, level: number): Promise<{ active: number; alerts: number }> {
  const rows = await db.select().from(watchlist).where(gt(watchlist.expiresAt, new Date())).limit(MAX_PER_RUN);
  let alerts = 0;
  if (!rows.length) return { active: 0, alerts };
  const reg = await readRegistry(db);
  const topic = reg.topics.threat?.id;
  const watch = await asAgent("watch", db);
  try {
    for (const row of rows) {
      try {
        const rep = await runCheck(row.account);
        const [lv] = await db.select().from(kv).where(eq(kv.key, `watchlist.level.${row.id}`));
        const prevLevel = (lv?.value as { level?: number } | undefined)?.level;
        const why: Alert["why"] | null = row.lastGrade === null ? "baseline" : rep.grade !== row.lastGrade ? "grade_changed" : prevLevel !== undefined && prevLevel !== level ? "threat_level_changed" : null;
        if (!why) continue;
        const alert: Alert = { at: new Date().toISOString(), account: row.account, why, grade: rep.grade, prevGrade: row.lastGrade, level };
        if (topic) {
          const msg = { v: 1, t: "alert", x: { a: row.account, g: rep.grade, ...(row.lastGrade ? { p: row.lastGrade } : {}), l: level, w: why } };
          const pub = await publish(watch.client, topic, new TextEncoder().encode(JSON.stringify(msg)));
          alert.hcs = { topic: pub.topicId, seq: pub.seq };
        }
        await db.update(watchlist).set({ lastGrade: rep.grade, lastAlertAt: new Date() }).where(eq(watchlist.id, row.id));
        await db.insert(kv).values({ key: `watchlist.level.${row.id}`, value: { level } }).onConflictDoUpdate({ target: kv.key, set: { value: { level } } });
        const key = `watchlist.alerts.${row.account}`;
        const [old] = await db.select().from(kv).where(eq(kv.key, key));
        const list = [alert, ...(((old?.value as { alerts?: Alert[] } | undefined)?.alerts) ?? [])].slice(0, 20);
        await db.insert(kv).values({ key, value: { alerts: list } }).onConflictDoUpdate({ target: kv.key, set: { value: { alerts: list } } });
        alerts++;
      } catch (e) { console.warn(`[watchlist] ${row.account}: ${(e as Error).message.slice(0, 100)}`); }
    }
  } finally { watch.client.close(); }
  return { active: rows.length, alerts };
}
