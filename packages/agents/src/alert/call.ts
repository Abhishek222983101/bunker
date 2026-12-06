// P8.5: the L3 alert call. Dials OWNER_PHONE only (the number is read from the env, hashed in every log, never written anywhere).
// Caps (ledger = `calls` table): MAX_CALLS_TOTAL (default 10) in total and 3 per hour for owner alerts. A drill places a call only with the explicit `allowCall` flag.
// The Twilio env is LOCAL-ONLY (the laptop service); nothing in the web app imports this module.
import { createHash } from "node:crypto";
import { and, count, eq, gte } from "drizzle-orm";
import { calls, db as makeDb, type Db } from "@bunker/db";

export const DEFAULT_MAX_CALLS_TOTAL = 10;
export const MAX_CALLS_PER_HOUR = 3;

export const hashNumber = (n: string): string => createHash("sha256").update(`bunker/call/${n.trim()}`).digest("hex");
export const shortHash = (n: string): string => hashNumber(n).slice(0, 8);
const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const OWNER_SCRIPT = "This is Bunker. Threat level three. Your exit has fired and the vaults are locked. Open your key.";
export const JUDGE_SCRIPT = "This is a demonstration call from Bunker, requested on the judge console. At threat level three, the exit fires, the vault fleet locks, and the owner's phone rings like this. No action is needed. Goodbye.";

/** `<Play>` when an https clip URL is configured (ALERT_CLIP_URL, or ALERT_AUDIO_URL from .env.example), otherwise `<Say>`. */
export function twimlFor(script: string, clipUrl = process.env.ALERT_CLIP_URL || process.env.ALERT_AUDIO_URL): string {
  const inner = clipUrl && /^https:\/\//.test(clipUrl) ? `<Play>${xml(clipUrl)}</Play>` : `<Say voice="alice">${xml(script)}</Say>`;
  return `<Response>${inner}</Response>`;
}

export type Ledger = {
  total(): Promise<number>;
  since(ms: number, reason?: string): Promise<number>;
  byReason(reason: string): Promise<number>;
  hasHash(hash: string, reason?: string): Promise<boolean>;
  insert(row: { toHash: string; reason: string; status: string }): Promise<number>;
  setStatus(id: number, status: string): Promise<void>;
};

export function dbLedger(database: Db = makeDb()): Ledger {
  const n = async (q: Promise<Array<{ n: number }>>) => (await q)[0]?.n ?? 0;
  return {
    total: () => n(database.select({ n: count() }).from(calls)),
    since: (ms, reason) => n(database.select({ n: count() }).from(calls).where(and(gte(calls.createdAt, new Date(Date.now() - ms)), reason ? eq(calls.reason, reason) : undefined))),
    byReason: (reason) => n(database.select({ n: count() }).from(calls).where(eq(calls.reason, reason))),
    hasHash: async (hash, reason) => (await n(database.select({ n: count() }).from(calls).where(and(eq(calls.toHash, hash), reason ? eq(calls.reason, reason) : undefined)))) > 0,
    insert: async (row) => (await database.insert(calls).values(row).returning({ id: calls.id }))[0]!.id,
    setStatus: async (id, status) => { await database.update(calls).set({ status }).where(eq(calls.id, id)); },
  };
}

/** In-memory ledger for tests (no database, no network). */
export function memoryLedger(): Ledger & { rows: Array<{ id: number; toHash: string; reason: string; status: string; at: number }> } {
  const rows: Array<{ id: number; toHash: string; reason: string; status: string; at: number }> = [];
  return {
    rows,
    total: async () => rows.length,
    since: async (ms, reason) => rows.filter((r) => Date.now() - r.at < ms && (!reason || r.reason === reason)).length,
    byReason: async (reason) => rows.filter((r) => r.reason === reason).length,
    hasHash: async (h, reason) => rows.some((r) => r.toHash === h && (!reason || r.reason === reason)),
    insert: async (row) => { const id = rows.length + 1; rows.push({ ...row, id, at: Date.now() }); return id; },
    setStatus: async (id, status) => { const r = rows.find((x) => x.id === id); if (r) r.status = status; },
  };
}

export type CallOutcome =
  | { placed: true; status: string; sidHash: string; toHash: string; at: string }
  | { placed: false; reason: "disabled" | "not_configured" | "cap_total" | "cap_hour" | "dry_run" | "failed"; detail: string; toHash?: string };

export type Dialer = (o: { to: string; from: string; twiml: string }) => Promise<{ sid: string; status: string }>;

/** The real Twilio dialer. Dynamic import keeps twilio out of every bundle that does not call it. */
export const twilioDialer: Dialer = async ({ to, from, twiml }) => {
  const sid = process.env.TWILIO_ACCOUNT_SID, token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) throw new Error("twilio credentials are not set in this process (local-only)");
  const { default: twilio } = await import("twilio");
  const c = await twilio(sid, token).calls.create({ to, from, twiml, timeout: 30 });
  return { sid: c.sid, status: c.status };
};

export const maxCallsTotal = () => Math.max(0, Number(process.env.MAX_CALLS_TOTAL || DEFAULT_MAX_CALLS_TOTAL) || DEFAULT_MAX_CALLS_TOTAL);

/** Shared by the owner alert and the judge call: check caps, reserve a ledger row BEFORE dialing, dial, record the outcome. */
export async function dial(o: { to: string; reason: string; script: string; hourly?: boolean; dryRun?: boolean; ledger?: Ledger; dialer?: Dialer; from?: string }): Promise<CallOutcome> {
  const ledger = o.ledger ?? dbLedger();
  const toHash = hashNumber(o.to);
  const from = o.from ?? process.env.TWILIO_FROM;
  if (!from && !o.dryRun) return { placed: false, reason: "not_configured", detail: "TWILIO_FROM is not set in this process", toHash };
  if ((await ledger.total()) >= maxCallsTotal()) return { placed: false, reason: "cap_total", detail: `the total cap of ${maxCallsTotal()} calls is used`, toHash };
  if (o.hourly && (await ledger.since(3600_000)) >= MAX_CALLS_PER_HOUR) return { placed: false, reason: "cap_hour", detail: `${MAX_CALLS_PER_HOUR} calls per hour reached`, toHash };
  if (o.dryRun) return { placed: false, reason: "dry_run", detail: `would dial ${shortHash(o.to)}… (${o.reason}); caps ok`, toHash };
  const id = await ledger.insert({ toHash, reason: o.reason, status: "initiated" });
  try {
    const r = await (o.dialer ?? twilioDialer)({ to: o.to, from: from!, twiml: twimlFor(o.script) });
    await ledger.setStatus(id, r.status);
    return { placed: true, status: r.status, sidHash: createHash("sha256").update(r.sid).digest("hex").slice(0, 12), toHash, at: new Date().toISOString() };
  } catch (e) {
    await ledger.setStatus(id, "failed");
    return { placed: false, reason: "failed", detail: (e instanceof Error ? e.message : String(e)).replace(/\+?\d{8,}/g, "<number>"), toHash };
  }
}

/** The L3 alert: dials OWNER_PHONE only. `allowCall` must be passed explicitly by a drill (the CLI's `--call`). */
export async function callOwner(o: { drill: boolean; allowCall?: boolean; dryRun?: boolean; ledger?: Ledger; dialer?: Dialer }): Promise<CallOutcome> {
  const to = process.env.OWNER_PHONE;
  if (!to) return { placed: false, reason: "not_configured", detail: "OWNER_PHONE is not set in this process" };
  if (o.drill && !o.allowCall) return { placed: false, reason: "disabled", detail: "drill without --call: no call is placed", toHash: hashNumber(to) };
  return dial({ to, reason: o.drill ? "drill-l3" : "l3", script: OWNER_SCRIPT, hourly: true, dryRun: o.dryRun, ledger: o.ledger, dialer: o.dialer });
}
