// Server: verify the phone's response (P6.5) then submit the ScheduleCreate with the phone's signature, paid by desk.
import { eq } from "drizzle-orm";
import { ceremonies, schedules, db as makeDb, type Db } from "@bunker/db";
import { asAgent, hashscan, readRegistry, publishEnvelope } from "@bunker/hedera";
import { loadCtx } from "./profile";
import { loadJudgePairing } from "./judge";
import { broadcastReview, recoverEvm } from "./blox";
import { fromHex, toHex } from "@bunker/core";
import { submitPhoneSigned, waitForSchedule } from "../../../../packages/hedera/src/schedule/index.ts";
import { decodeResponse, RequestError, type CeremonyRequest } from "./payload";
import { describeSchedule } from "./decode";
import { verifyResponse, type Verified } from "./verify";

export type SubmitResult =
  | { ok: true; status: "onchain"; scheduleId: string; txId: string; blox?: { status: string; op: string }; links: { schedule: string; tx: string; hcs?: string }; signatures: number; pending: boolean; verified: Verified }
  | { ok: false; status: "expired" | "rejected" | "denied" | "failed" | "unknown" | "done"; error: string; verified?: Verified };

const strip = (v: Verified) => ({ ...v, envelope: undefined });

/** PE.5: wake the agent thread that asked for this ceremony. A request without a thread id (or a runtime without resumeThread) is just recorded. */
async function resumeAsker(row: { id: string; request: unknown }, payload: Record<string, unknown>) {
  const threadId = (row.request as { threadId?: string }).threadId;
  if (!threadId) return;
  try {
    // Queue the resume for the always-on worker (picks it up within ~3 s); resuming a graph inside a serverless request is fragile.
    const mod = (await import("../../../../packages/agents/src/runtime/runs")) as { queueResume?: (t: string, p: unknown) => Promise<void>; resumeThread?: (t: string, p: unknown) => Promise<unknown> };
    if (mod.queueResume) await mod.queueResume(threadId, { ceremonyId: row.id, ...payload });
    else await mod.resumeThread?.(threadId, { ceremonyId: row.id, ...payload });
  } catch { /* the ceremony stands on its own; the agent can poll the ceremony row */ }
}

export async function submitResponse(id: string, frame: Uint8Array, database: Db = makeDb()): Promise<SubmitResult> {
  const [row] = await database.select().from(ceremonies).where(eq(ceremonies.id, id));
  if (!row) return { ok: false, status: "unknown", error: "unknown ceremony" };
  if (row.status !== "shown" && row.status !== "requested") return { ok: false, status: "done", error: `ceremony is already ${row.status}` };
  const req = row.request as CeremonyRequest & { memo: string; vault: string; amount: string; toLabel: string; drill?: boolean; profile?: "real" | "test"; judge?: boolean; judgeSession?: string };
  if (Date.now() > req.exp) {
    await database.update(ceremonies).set({ status: "expired" }).where(eq(ceremonies.id, id));
    return { ok: false, status: "expired", error: "The transaction window passed. Request a new one." };
  }
  let resp;
  try { resp = decodeResponse(frame); } catch (e) { return { ok: false, status: "rejected", error: e instanceof RequestError ? e.message : "unreadable response" }; }
  if (resp.decision === "deny") {
    await database.update(ceremonies).set({ status: "denied" }).where(eq(ceremonies.id, id));
    return { ok: false, status: "denied", error: "The phone denied this request." };
  }
  const pairing = req.judge && req.judgeSession ? await loadJudgePairing(req.judgeSession, database) : (await loadCtx(database, req.profile ?? "real")).pairing;
  if (req.kind === "blox.review") {
    const digest = fromHex(req.body_hex);
    const want = (pairing.evm_reviewer ?? "").toLowerCase();
    const verified = verifyResponse(resp, { requestHash: row.requestHash, bodyBytes: digest, pairing, ecdsa: (sig) => !!want && recoverEvm(digest, sig)?.toLowerCase() === want });
    if (!verified.ok) {
      await database.update(ceremonies).set({ status: "rejected", phoneSig: { reasons: verified.reasons, sizes: verified.sizes } }).where(eq(ceremonies.id, id));
      return { ok: false, status: "rejected", error: verified.reasons.join("; ") || "verification failed", verified: strip(verified) };
    }
    try {
      const out = await broadcastReview(row, resp.secpSig, database);
      const op = (row.request as { op: string }).op;
      const links = { schedule: out.link, tx: out.link };
      await database.update(ceremonies).set({ status: "onchain", phoneSig: { secp256k1: toHex(resp.secpSig), sizes: verified.sizes }, attestation: verified.envelope ?? null, chainRefs: { tx: out.hash, status: out.status, links } }).where(eq(ceremonies.id, id));
      await resumeAsker(row, { status: "onchain", kind: req.kind, tx: out.hash, outcome: out.status });
      return { ok: true, status: "onchain", scheduleId: "", txId: out.hash, blox: { status: out.status, op }, links, signatures: 1, pending: false, verified: strip(verified) };
    } catch (e) {
      await database.update(ceremonies).set({ status: "failed", chainRefs: { error: e instanceof Error ? e.message.slice(0, 300) : "failed" } }).where(eq(ceremonies.id, id));
      return { ok: false, status: "failed", error: e instanceof Error ? e.message : "broadcast failed", verified: strip(verified) };
    }
  }
  const frozen = fromHex(req.body_hex);
  const view = describeSchedule(frozen);
  const verified = verifyResponse(resp, { requestHash: row.requestHash, bodyBytes: view.bodyBytes, pairing });
  if (!verified.ok) {
    await database.update(ceremonies).set({ status: "rejected", phoneSig: { reasons: verified.reasons, sizes: verified.sizes } }).where(eq(ceremonies.id, id));
    return { ok: false, status: "rejected", error: verified.reasons.join("; ") || "verification failed", verified: strip(verified) };
  }
  const desk = await asAgent("desk", database);
  try {
    const sub = await submitPhoneSigned(frozen, fromHex(pairing.secp256k1_pub), resp.secpSig, desk.client);
    const sched = await waitForSchedule(sub.scheduleId, () => true, 30_000).catch(() => null);
    await database.insert(schedules).values({
      scheduleId: sub.scheduleId, purpose: req.kind === "proposal" ? "proposal" : "exit", memo: req.memo,
      inner: { from: view.simple?.from, to: req.toLabel, toAlias: view.simple?.to, tinybar: view.simple?.tinybar.toString(), drill: req.drill, ...(req.judge ? { judge: true, label: "JUDGE SANDBOX" } : {}) },
      status: "pending", createdTx: sub.txId,
    }).onConflictDoNothing();
    // Anchor the ceremony on HCS (guard posts to the `ceremony` topic).
    let hcs: { topicId: string; seq: number; txId: string } | undefined;
    try {
      const reg = await readRegistry(database);
      const topic = reg.topics.ceremony?.id;
      if (topic && verified.envelope) {
        const guard = await asAgent("guard", database);
        try {
          hcs = await publishEnvelope(guard.client, topic, verified.envelope, { x: { sched: sub.scheduleId, kind: req.kind, req: row.requestHash.slice(0, 16), ...(req.judge ? { judge: true, label: "JUDGE SANDBOX" } : {}) } });
        } finally { guard.client.close(); }
      }
    } catch { /* anchoring is best effort; the schedule is already on chain */ }
    const links = { schedule: hashscan.schedule(sub.scheduleId), tx: hashscan.tx(sub.txId), hcs: hcs ? hashscan.message(hcs.topicId, hcs.seq) : undefined };
    await database.update(ceremonies).set({
      status: "onchain",
      phoneSig: { secp256k1: toHex(resp.secpSig), pub: pairing.secp256k1_pub, sizes: verified.sizes },
      attestation: verified.envelope ?? null,
      chainRefs: { scheduleId: sub.scheduleId, txId: sub.txId, hcs, links, ...(req.judge ? { judge: true } : {}) },
    }).where(eq(ceremonies.id, id));
    await resumeAsker(row, { status: "onchain", kind: req.kind, scheduleId: sub.scheduleId, tx: sub.txId });
    return { ok: true, status: "onchain", scheduleId: sub.scheduleId, txId: sub.txId, links, signatures: sched?.signatures ?? 0, pending: !sched?.executed, verified: strip(verified) };
  } catch (e) {
    await database.update(ceremonies).set({ status: "failed", chainRefs: { error: e instanceof Error ? e.message.slice(0, 300) : "failed" } }).where(eq(ceremonies.id, id));
    return { ok: false, status: "failed", error: e instanceof Error ? e.message : "submit failed", verified: strip(verified) };
  } finally {
    desk.client.close();
  }
}
