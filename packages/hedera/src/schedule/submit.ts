// Server side: attach the phone's signature to the frozen ScheduleCreate, let desk sign as payer, execute (D35, D36).
import { PublicKey, ScheduleSignTransaction, Transaction, ScheduleCreateTransaction, type Client } from "@hiero-ledger/sdk";
import { Mirror, mirror as defaultMirror } from "../mirror/index.ts";

export type SubmittedSchedule = { scheduleId: string; txId: string };

/** sig is the 64-byte r||s from signHederaEcdsa over keccak256(bodyBytes). The payer (desk) signs through its client. */
export async function submitPhoneSigned(frozen: Uint8Array, phonePub: Uint8Array, sig: Uint8Array, payerClient: Client): Promise<SubmittedSchedule> {
  const tx = Transaction.fromBytes(frozen);
  if (!(tx instanceof ScheduleCreateTransaction)) throw new Error("not a ScheduleCreate");
  tx.addSignature(PublicKey.fromBytesECDSA(phonePub), sig);
  const resp = await tx.execute(payerClient);
  const receipt = await resp.getReceipt(payerClient);
  return { scheduleId: receipt.scheduleId!.toString(), txId: resp.transactionId.toString() };
}

/** Guard (or any signer in the KeyList) signs a pending schedule: if the threshold is met it executes. */
export async function signSchedule(scheduleId: string, client: Client): Promise<string> {
  const resp = await (await new ScheduleSignTransaction().setScheduleId(scheduleId).freezeWith(client)).execute(client);
  await resp.getReceipt(client);
  return resp.transactionId.toString();
}

export type ScheduleView = { executed: boolean; executedAt?: string; signatures: number; expiresAt?: string | null; deleted: boolean };

export async function readSchedule(scheduleId: string, m: Mirror = defaultMirror()): Promise<ScheduleView | null> {
  const s = await m.schedule(scheduleId);
  if (!s) return null;
  return { executed: !!s.executed_timestamp, executedAt: s.executed_timestamp ?? undefined, signatures: s.signatures.length, expiresAt: s.expiration_time, deleted: !!s.deleted };
}

/** Polls the mirror until the schedule shows (or times out). */
export async function waitForSchedule(scheduleId: string, until: (s: ScheduleView) => boolean = () => true, timeoutMs = 30_000, m: Mirror = defaultMirror()): Promise<ScheduleView> {
  const end = Date.now() + timeoutMs;
  for (;;) {
    const v = await readSchedule(scheduleId, m);
    if (v && until(v)) return v;
    if (Date.now() > end) throw new Error(`schedule ${scheduleId} not in the expected state after ${timeoutMs} ms`);
    await new Promise((r) => setTimeout(r, 1500));
  }
}
