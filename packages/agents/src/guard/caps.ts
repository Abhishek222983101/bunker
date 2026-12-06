// L2: tighten the CFO's spending caps. Writes kv `cfo.caps`, TIGHTEN-ONLY: the multiplier can only fall (or stay) while a record is live,
// and every change bumps the rule version. The CFO lane reads it: effective cap = committed cap x `multiplier`. A drill record carries
// `expires_at`; after it the CFO is back to its committed caps (the owner's own limits, never looser than those).
import { eq } from "drizzle-orm";
import { db as makeDb, kv, type Db } from "@bunker/db";

export const CAPS_KEY = "cfo.caps";
export type CfoCaps = { version: number; rule: string; multiplier: number; level: number; reason: string; drill: boolean; set_at: string; expires_at?: string; previous_multiplier: number };

export async function readCaps(database: Db = makeDb()): Promise<CfoCaps | null> {
  const [row] = await database.select().from(kv).where(eq(kv.key, CAPS_KEY));
  return (row?.value as CfoCaps | undefined) ?? null;
}

const live = (c: CfoCaps | null, now: number) => !!c && (!c.expires_at || Date.parse(c.expires_at) > now);

/** `to` is the requested multiplier in (0, 1]; the result is min(current live multiplier, to). Never loosens. */
export async function tightenCaps(o: { to?: number; level: number; reason: string; drill: boolean; ttlMin?: number; db?: Db; now?: number }): Promise<CfoCaps> {
  const database = o.db ?? makeDb();
  const now = o.now ?? Date.now();
  const to = o.to ?? 0.5;
  if (!(to > 0 && to <= 1)) throw new Error("multiplier must be in (0, 1]");
  const cur = await readCaps(database);
  const prevMult = live(cur, now) ? cur!.multiplier : 1;
  const next: CfoCaps = {
    version: (cur?.version ?? 0) + 1, rule: `cfo-caps v${(cur?.version ?? 0) + 1}`, multiplier: Math.min(prevMult, to), level: o.level, reason: o.reason, drill: o.drill,
    set_at: new Date(now).toISOString(), ...(o.drill ? { expires_at: new Date(now + (o.ttlMin ?? 30) * 60_000).toISOString() } : {}), previous_multiplier: prevMult,
  };
  await database.insert(kv).values({ key: CAPS_KEY, value: next }).onConflictDoUpdate({ target: kv.key, set: { value: next } });
  return next;
}
