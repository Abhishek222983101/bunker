// Judge mode (lane J): every judge gets an isolated JUDGE SANDBOX on Hedera testnet that mirrors the real design.
//   vault   = new account, key = 2-of-2 KeyList [guard, the judge phone's secp256k1 key], funded 0.5 HBAR by cfo (never the owner key)
//   exit    = the judge phone's own sealed-1 hollow account (derived from the judge's seed; clearly not the owner's real exit)
// The judge can never choose the amount or the destination: both are fixed here, server-side (the rule "no one picks the exit at fire time").
//
// LIMITS (documented in docs/04-build/lanes/ceremony.md):
//   - JUDGE_CODE on every judge API call (Authorization: Bearer <code> or header x-judge-code), constant-time compare, never logged
//   - 1 sandbox per session id, MAX_SANDBOXES (12) in total (kv rows `judge.sandbox.<session>`)
//   - per-IP rate limits (rate_limits table), fixed amount 0.1 HBAR, 3-minute request window (same as the owner flow)
import { createHash, timingSafeEqual } from "node:crypto";
import { and, eq, like } from "drizzle-orm";
import { kv, schedules, ceremonies, db as makeDb, type Db } from "@bunker/db";
import { asAgent, hashscan, mirror, publishEnvelope, readRegistry } from "@bunker/hedera";
import { createSealed, createVault } from "../../../../packages/hedera/src/vault/index.ts";
import { fireExit } from "../../../../packages/agents/src/guard/fire";
import { pairingSchema } from "@/lib/ur/pairing-schema";
import { createRequest, type CreatedRequest } from "./request";
import type { Pairing } from "./verify";
import type { Ctx } from "./profile";
import type { Envelope } from "@bunker/core";

export const MAX_SANDBOXES = 12;
export const VAULT_FUND_TINYBAR = 50_000_000n; // 0.5 HBAR
export const DEST_FUND_TINYBAR = 10_000_000n; // 0.1 HBAR, opens the hollow exit account
export const EXIT_TINYBAR = 10_000_000n; // 0.1 HBAR, fixed
export const JUDGE_MEMO = "JUDGE-SANDBOX EXIT";
export const SESSION_RE = /^[A-Za-z0-9_-]{16,64}$/;

const sha = (s: string) => createHash("sha256").update(s).digest();
export const judgeCodeOk = (given: string, expected = process.env.JUDGE_CODE): boolean => !!expected && !!given && timingSafeEqual(sha(given), sha(expected));

/** The code from `Authorization: Bearer <code>` or `x-judge-code`. Never logged. */
export function judgeCodeFrom(req: Request): string {
  const h = req.headers.get("x-judge-code");
  if (h) return h;
  return req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
}

export type Sandbox = {
  label: "JUDGE SANDBOX";
  vault: string; vaultTx: string; destId: string; destEvm: string; destTx: string;
  ceremonyId?: string; scheduleId?: string; fireTx?: string; executed?: boolean; createdAt: string;
};
type Slot = { state: "creating" } | (Sandbox & { state: "ready" });

const skey = (sid: string) => `judge.sandbox.${sid}`;
const pkey = (sid: string) => `judge.pairing.${sid}`;

export async function loadJudgePairing(sid: string, database: Db = makeDb()): Promise<Pairing> {
  const [row] = await database.select().from(kv).where(eq(kv.key, pkey(sid)));
  if (!row) throw new Error("no judge pairing for this session");
  return row.value as Pairing;
}

export async function storeJudgePairing(sid: string, body: unknown, database: Db = makeDb()): Promise<{ ok: true; key_id: string } | { ok: false; error: string }> {
  const parsed = pairingSchema.safeParse(body);
  if (!parsed.success) return { ok: false, error: "invalid pairing: " + parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  const [existing] = await database.select().from(kv).where(eq(kv.key, skey(sid)));
  if (existing && (existing.value as Slot).state === "ready") return { ok: false, error: "this session already has a sandbox vault; its phone is fixed" };
  await database.insert(kv).values({ key: pkey(sid), value: parsed.data }).onConflictDoUpdate({ target: kv.key, set: { value: parsed.data } });
  return { ok: true, key_id: parsed.data.key_id };
}

export async function getSandbox(sid: string, database: Db = makeDb()): Promise<Sandbox | null> {
  const [row] = await database.select().from(kv).where(eq(kv.key, skey(sid)));
  const v = row?.value as Slot | undefined;
  return v && v.state === "ready" ? v : null;
}
const saveSandbox = (sid: string, sb: Sandbox, database: Db) =>
  database.update(kv).set({ value: { ...sb, state: "ready" } }).where(eq(kv.key, skey(sid)));

export type Created = { ok: true; sandbox: Sandbox; links: { vault: string; dest: string } } | { ok: false; status: 404 | 409 | 429 | 500; error: string };

/** Creates the sandbox vault (idempotent per session). */
export async function createSandbox(sid: string, database: Db = makeDb()): Promise<Created> {
  const links = (s: Sandbox) => ({ vault: hashscan.account(s.vault), dest: hashscan.account(s.destId) });
  const have = await getSandbox(sid, database);
  if (have) return { ok: true, sandbox: have, links: links(have) };
  const [pr] = await database.select().from(kv).where(eq(kv.key, pkey(sid)));
  if (!pr) return { ok: false, status: 404, error: "pair a phone first" };
  const pairing = pr.value as Pairing & { sealed: [string, string] };

  const taken = await database.select({ key: kv.key }).from(kv).where(like(kv.key, "judge.sandbox.%"));
  if (taken.length >= MAX_SANDBOXES) return { ok: false, status: 429, error: `all ${MAX_SANDBOXES} judge sandboxes are in use` };
  const ins = await database.insert(kv).values({ key: skey(sid), value: { state: "creating" } }).onConflictDoNothing().returning({ key: kv.key });
  if (!ins.length) return { ok: false, status: 409, error: "your sandbox is being created; retry in a few seconds" };
  const recount = await database.select({ key: kv.key }).from(kv).where(like(kv.key, "judge.sandbox.%"));
  if (recount.length > MAX_SANDBOXES) { await database.delete(kv).where(eq(kv.key, skey(sid))); return { ok: false, status: 429, error: `all ${MAX_SANDBOXES} judge sandboxes are in use` }; }

  const guard = await asAgent("guard", database);
  const cfo = await asAgent("cfo", database); // the funder the setup scripts use; the owner key is never on the server
  try {
    const funder = { client: cfo.client, accountId: cfo.accountId };
    const v = await createVault(funder, guard.key.publicKey, pairing.secp256k1_pub, VAULT_FUND_TINYBAR, "bunker:JUDGE SANDBOX vault");
    const destTx = await createSealed(funder, pairing.sealed[0], DEST_FUND_TINYBAR, "JUDGE SANDBOX sealed-judge");
    let destId = "";
    for (let i = 0; i < 12 && !destId; i++) {
      await new Promise((r) => setTimeout(r, 2500));
      destId = (await mirror().account(pairing.sealed[0].toLowerCase()))?.account ?? "";
    }
    if (!destId) throw new Error("the sandbox exit account is not on the mirror yet; retry");
    const sb: Sandbox = { label: "JUDGE SANDBOX", vault: v.vaultId, vaultTx: v.txId, destId, destEvm: pairing.sealed[0], destTx, createdAt: new Date().toISOString() };
    await saveSandbox(sid, sb, database);
    return { ok: true, sandbox: sb, links: links(sb) };
  } catch (e) {
    await database.delete(kv).where(and(eq(kv.key, skey(sid))));
    return { ok: false, status: 500, error: e instanceof Error ? e.message.slice(0, 200) : "could not create the sandbox" };
  } finally {
    guard.client.close(); cfo.client.close();
  }
}

/** A judge exit request: amount, destination and memo are fixed here. */
export async function createJudgeRequest(sid: string, database: Db = makeDb()): Promise<{ created: CreatedRequest; bodyBytesHex: string } | { error: string; status: 404 }> {
  const sb = await getSandbox(sid, database);
  if (!sb) return { error: "create your sandbox first", status: 404 };
  const pairing = await loadJudgePairing(sid, database);
  const reg = await readRegistry(database);
  const ctx: Ctx = { vault: sb.vault, sealed1: { id: sb.destId, evm: sb.destEvm }, cfo: reg.accounts.cfo?.id, pairing, label: "real" };
  const created = await createRequest({ kind: "exit.commit", amountTinybar: EXIT_TINYBAR, memo: JUDGE_MEMO, drill: true, judge: { session: sid, ctx } }, database);
  const { describeSchedule } = await import("./decode");
  const { fromHex, toHex } = await import("@bunker/core");
  const bodyBytesHex = toHex(describeSchedule(fromHex(created.request.body_hex)).bodyBytes);
  await database.update(kv).set({ value: { ...sb, state: "ready", ceremonyId: created.id } }).where(eq(kv.key, skey(sid)));
  return { created, bodyBytesHex };
}

export async function ownsCeremony(sid: string, ceremonyId: string, database: Db = makeDb()): Promise<boolean> {
  const [row] = await database.select().from(ceremonies).where(eq(ceremonies.id, ceremonyId));
  const r = row?.request as { judge?: boolean; judgeSession?: string } | undefined;
  return !!r?.judge && r.judgeSession === sid;
}

export async function rememberSchedule(sid: string, scheduleId: string, database: Db = makeDb()) {
  const sb = await getSandbox(sid, database);
  if (sb) await saveSandbox(sid, { ...sb, scheduleId }, database);
}

/** "Fire as a drill": guard ScheduleSign on this session's own schedule only; recorded drill + judge on HCS. */
export async function fireJudge(sid: string, database: Db = makeDb()) {
  const sb = await getSandbox(sid, database);
  if (!sb?.scheduleId) throw new Error("approve an exit first: there is no pending sandbox schedule");
  if (sb.executed) throw new Error("this sandbox exit already executed");
  const [sch] = await database.select().from(schedules).where(eq(schedules.scheduleId, sb.scheduleId));
  if (!(sch?.inner as { judge?: boolean } | undefined)?.judge) throw new Error("not a judge sandbox schedule");
  const r = await fireExit(sb.scheduleId, database);
  await database.update(schedules).set({ inner: { ...(sch!.inner as object), drill: true, judge: true, label: "JUDGE SANDBOX" } }).where(eq(schedules.scheduleId, sb.scheduleId));
  let hcs: string | undefined;
  try {
    const [cer] = sb.ceremonyId ? await database.select().from(ceremonies).where(eq(ceremonies.id, sb.ceremonyId)) : [];
    const env = cer?.attestation as Envelope | null | undefined;
    const topic = (await readRegistry(database)).topics.ceremony?.id;
    if (topic && env) {
      const guard = await asAgent("guard", database);
      try {
        const p = await publishEnvelope(guard.client, topic, { ...env, drill: true }, { x: { sched: sb.scheduleId, kind: "exit.fired", drill: true, judge: true, label: "JUDGE SANDBOX" } });
        hcs = hashscan.message(p.topicId, p.seq);
      } finally { guard.client.close(); }
    }
  } catch { /* the execution is already on chain; the record is best effort */ }
  await saveSandbox(sid, { ...sb, fireTx: r.fireTx, executed: r.executed }, database);
  return { ...r, hcs, drill: true, judge: true, destination: hashscan.account(sb.destId) };
}
