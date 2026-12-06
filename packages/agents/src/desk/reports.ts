// Signed, anchored, paid reports (Check and Notary). Framework-free: the web route and the worker share it.
import { ulid } from "ulid";
import { eq } from "drizzle-orm";
import { buildEnvelope, countersignSlh, type Envelope } from "@bunker/core";
import { db as makeDb, payments, reports, type Db } from "@bunker/db";
import { asAgent, currentPqKeys, publishEnvelope, readRegistry, USDC } from "@bunker/hedera";

export type SignedReport<T> = T & { report_id: string; envelope: Envelope; verify_url: string };

/** ML-DSA-65 now (3 ms); SLH-DSA is countersigned in the background (`slh_dsa_sha2_128s: {pending}` until then). */
export async function signReport<T extends object>(kind: "report" | "notary", payload: T, origin: string, database: Db = makeDb()): Promise<SignedReport<T>> {
  const keys = await currentPqKeys(database, "desk");
  const report_id = ulid();
  const envelope = buildEnvelope(kind, payload, keys, { signer: "desk", slh: "defer" });
  return { ...payload, report_id, envelope, verify_url: `${origin}/api/r/reports/${report_id}` };
}

export type PaidSettlement = { route: string; tx: string; payer: string; payTo: string; amount: bigint };

/** After settlement: books row (idempotent on the payment tx), report row, SLH countersign, HCS anchor. */
export async function recordPaidReport(
  r: { kind: "check" | "notary"; target: string; targetKind: string; grade?: string | null; payload: object; signed: SignedReport<object> },
  s: PaidSettlement,
  database: Db = makeDb(),
) {
  const [pay] = await database.insert(payments).values({ route: s.route, payer: s.payer, payTo: s.payTo, asset: USDC.id, amount: s.amount, paymentTxId: s.tx, status: "settled", responseRef: r.signed.report_id })
    .onConflictDoNothing({ target: payments.paymentTxId }).returning({ id: payments.id });
  if (!pay) return; // duplicate delivery of the same settlement
  await database.insert(reports).values({
    id: r.signed.report_id, kind: r.kind, target: r.target, targetKind: r.targetKind, grade: r.grade ?? null,
    body: r.payload, payloadSha384: r.signed.envelope.payload_sha384, envelope: r.signed.envelope, slhStatus: "pending", paymentId: pay.id,
  });
  const keys = await currentPqKeys(database, "desk");
  const full = countersignSlh(r.signed.envelope, keys);
  const reg = await readRegistry(database);
  const desk = await asAgent("desk", database);
  try {
    const pub = await publishEnvelope(desk.client, reg.topics.reports!.id, full, { url: r.signed.verify_url, x: { tgt: r.target.slice(0, 64), ...(r.grade ? { g: r.grade } : {}), pay: s.tx } });
    const anchored: Envelope = { ...full, anchors: { ...full.anchors, hcs: { topic: pub.topicId, seq: pub.seq, ts: new Date().toISOString() } } };
    await database.update(reports).set({ envelope: anchored, slhStatus: "signed", hcsSeq: pub.seq }).where(eq(reports.id, r.signed.report_id));
  } finally {
    desk.client.close();
  }
}

/** Books row for a paid route with no report (Threat). Idempotent on the payment tx. */
export async function recordPayment(s: PaidSettlement, responseRef: string | null = null, database: Db = makeDb()) {
  await database.insert(payments).values({ route: s.route, payer: s.payer, payTo: s.payTo, asset: USDC.id, amount: s.amount, paymentTxId: s.tx, status: "settled", responseRef })
    .onConflictDoNothing({ target: payments.paymentTxId });
}
