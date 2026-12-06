// P8.7: the gated judge "call me". The web route only QUEUES a request (kv `judge.queue`): the number is AES-GCM sealed (KEY_ENCRYPTION_KEY) with a
// hash beside it, never stored raw, and is deleted when the laptop service dials it (`drill-run.ts --judge-calls`). Twilio never runs on Vercel.
import { timingSafeEqual, createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { db as makeDb, kv, type Db } from "@bunker/db";
import { decryptSecret, encryptSecret } from "@bunker/hedera";
import { JUDGE_SCRIPT, dial, hashNumber, maxCallsTotal, dbLedger, type CallOutcome, type Dialer, type Ledger } from "./call.ts";

export const JUDGE_MAX = 5;
export const JUDGE_QUEUE_KEY = "judge.queue";
export const E164 = /^\+[1-9]\d{7,14}$/;
export type JudgeEntry = { id: string; hash: string; enc: string; at: string };

export type KvLike = { get(key: string): Promise<unknown>; set(key: string, value: unknown): Promise<void> };
export const dbKv = (database: Db = makeDb()): KvLike => ({
  get: async (key) => (await database.select().from(kv).where(eq(kv.key, key)))[0]?.value,
  set: async (key, value) => { await database.insert(kv).values({ key, value }).onConflictDoUpdate({ target: kv.key, set: { value } }); },
});

const sha = (s: string) => createHash("sha256").update(s).digest();
export const codeOk = (given: string, expected = process.env.JUDGE_CODE): boolean => !!expected && !!given && timingSafeEqual(sha(given), sha(expected));
const aad = (id: string) => `bunker/judge-call/${id}`;

export type QueueResult = { ok: true; position: number; hash8: string } | { ok: false; status: 400 | 401 | 409 | 429 | 503; code: string; detail: string };

/** Validates and queues one judge call. Fails closed when JUDGE_CODE is unset. */
export async function queueJudgeCall(input: { code: string; number: string }, deps: { kv?: KvLike; ledger?: Ledger; expectedCode?: string; max?: number; now?: () => Date; ownerPhone?: string } = {}): Promise<QueueResult> {
  const expected = deps.expectedCode ?? process.env.JUDGE_CODE;
  if (!expected) return { ok: false, status: 503, code: "not_configured", detail: "judge calls are not enabled" };
  if (!codeOk(input.code, expected)) return { ok: false, status: 401, code: "bad_code", detail: "the judge code is wrong" };
  const number = (input.number ?? "").replace(/[\s()-]/g, "");
  if (!E164.test(number)) return { ok: false, status: 400, code: "bad_number", detail: "use international format, for example +14155550123" };
  const owner = deps.ownerPhone ?? process.env.OWNER_PHONE;
  if (owner && number === owner.replace(/[\s()-]/g, "")) return { ok: false, status: 400, code: "bad_number", detail: "this number cannot be used here" };
  const store = deps.kv ?? dbKv(), ledger = deps.ledger ?? dbLedger(), max = deps.max ?? JUDGE_MAX;
  const hash = hashNumber(number);
  const queue = ((await store.get(JUDGE_QUEUE_KEY)) as JudgeEntry[] | undefined) ?? [];
  if (queue.some((e) => e.hash === hash) || (await ledger.hasHash(hash, "judge"))) return { ok: false, status: 409, code: "already_requested", detail: "one call per number" };
  if (queue.length + (await ledger.byReason("judge")) >= max) return { ok: false, status: 429, code: "judge_cap", detail: `all ${max} judge calls are used` };
  if (queue.length + (await ledger.total()) >= maxCallsTotal()) return { ok: false, status: 429, code: "global_cap", detail: "the total call budget is used" };
  const id = `j${(deps.now?.() ?? new Date()).getTime().toString(36)}${hash.slice(0, 6)}`;
  queue.push({ id, hash, enc: encryptSecret(Buffer.from(number), aad(id)), at: (deps.now?.() ?? new Date()).toISOString() });
  await store.set(JUDGE_QUEUE_KEY, queue);
  return { ok: true, position: queue.length, hash8: hash.slice(0, 8) };
}

export type JudgeDrain = { id: string; hash8: string; outcome: CallOutcome };

/** Dials every queued judge request (laptop only, `--judge-calls`), removing each entry as it is handled. */
export async function drainJudgeCalls(deps: { kv?: KvLike; ledger?: Ledger; dialer?: Dialer; dryRun?: boolean } = {}): Promise<JudgeDrain[]> {
  const store = deps.kv ?? dbKv();
  const queue = ((await store.get(JUDGE_QUEUE_KEY)) as JudgeEntry[] | undefined) ?? [];
  const out: JudgeDrain[] = [];
  let rest = [...queue];
  for (const e of queue) {
    const number = Buffer.from(decryptSecret(e.enc, aad(e.id))).toString();
    const outcome = await dial({ to: number, reason: "judge", script: JUDGE_SCRIPT, dryRun: deps.dryRun, ledger: deps.ledger, dialer: deps.dialer });
    out.push({ id: e.id, hash8: e.hash.slice(0, 8), outcome });
    if (outcome.placed || outcome.reason === "failed") { rest = rest.filter((x) => x.id !== e.id); if (!deps.dryRun) await store.set(JUDGE_QUEUE_KEY, rest); }
    if (!outcome.placed && (outcome.reason === "cap_total")) break;
  }
  return out;
}
