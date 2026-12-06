// P1.6 spike (de-risks P6, decision D17): the offline phone signs a frozen ScheduleCreate body with @bunker/core signHederaEcdsa
// over keccak256(bodyBytes) — exactly as the PWA will. The schedule must stay PENDING until guard's ScheduleSign fires it.
// Also checks: (a) a 60-day expiry is accepted on testnet; (b) the ScheduleCreate payer's signature counts toward the
// schedule, so the payer must sit OUTSIDE the vault KeyList (guard as payer would fire the exit immediately).
import "../lib/env.ts";
import {
  AccountCreateTransaction, KeyList, Hbar, PublicKey, TransferTransaction, ScheduleCreateTransaction,
  ScheduleSignTransaction, AccountId, Timestamp, type Client, type PrivateKey,
} from "@hiero-ledger/sdk";
import { randomBytes } from "node:crypto";
import { db as makeDb } from "@bunker/db";
import { asAgent, mirror, hashscan } from "@bunker/hedera";
import { deriveSecp256k1, signHederaEcdsa } from "@bunker/core";

const db = makeDb();
const guard = await asAgent("guard", db);
const desk = await asAgent("desk", db);

// The "phone": a secp256k1 key derived the same way /key derives its approver key.
const phone = deriveSecp256k1(new Uint8Array(randomBytes(32)), "approver");
const phonePub = PublicKey.fromBytesECDSA(phone.publicKey);
const phoneSign = (bodyBytes: Uint8Array) => signHederaEcdsa(bodyBytes, phone.privateKey);

// 1) A temp 2-of-2 account {guard, phone}, funded 5 HBAR by desk.
const create = await new AccountCreateTransaction()
  .setKey(new KeyList([guard.key.publicKey, phonePub], 2))
  .setInitialBalance(new Hbar(5))
  .setAccountMemo("bunker:spike-2of2")
  .execute(desk.client);
const tempId = (await create.getReceipt(desk.client)).accountId!;
console.log(`temp 2-of-2 account ${tempId}  ${hashscan.account(tempId.toString())}`);

async function phoneSignedSchedule(payer: { client: Client; key: PrivateKey; accountId: string }, memo: string, expiry: Date | null) {
  const inner = new TransferTransaction()
    .addHbarTransfer(tempId, Hbar.fromTinybars(-100_000_000))
    .addHbarTransfer(AccountId.fromString(guard.accountId), Hbar.fromTinybars(100_000_000));
  const sc = new ScheduleCreateTransaction().setScheduledTransaction(inner).setScheduleMemo(memo).setWaitForExpiry(false);
  if (expiry) sc.setExpirationTime(Timestamp.fromDate(expiry));
  sc.setNodeAccountIds([AccountId.fromString("0.0.3")]).freezeWith(payer.client);
  const list = sc.signableNodeBodyBytesList;
  if (list.length !== 1) throw new Error(`expected 1 signable body, got ${list.length}`);
  const sig = phoneSign(list[0]!.signableTransactionBodyBytes); // 64-byte r||s, as the phone returns it
  sc.addSignature(phonePub, sig);
  const resp = await sc.execute(payer.client); // payer signature added by the client
  const receipt = await resp.getReceipt(payer.client);
  return { scheduleId: receipt.scheduleId!.toString(), txId: resp.transactionId.toString() };
}

async function status(id: string) {
  for (let i = 0; i < 15; i++) {
    const s = await mirror().schedule(id);
    if (s) return s;
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`schedule ${id} not on mirror`);
}

// 2) The real pattern: payer = desk (outside the KeyList), 60-day expiry.
const expiry = new Date(Date.now() + 60 * 24 * 3600 * 1000);
let longExpiry = true;
let a: { scheduleId: string; txId: string };
try {
  a = await phoneSignedSchedule(desk, "SPIKE-EXIT-1", expiry);
} catch (e) {
  longExpiry = false;
  console.log(`60-day expiry rejected: ${(e as Error).message}; retrying with the default expiry`);
  a = await phoneSignedSchedule(desk, "SPIKE-EXIT-1", null);
}
const s1 = await status(a.scheduleId);
const pending = !s1.executed_timestamp;
console.log(`schedule ${a.scheduleId} created (phone-signed body)  expiry=${s1.expiration_time}  ${pending ? "PENDING ✓" : "EXECUTED ✗ (unexpected)"}`);
console.log(`  ${hashscan.schedule(a.scheduleId)}`);

// 3) Guard fires it with ScheduleSign.
const fire = await (await new ScheduleSignTransaction().setScheduleId(a.scheduleId).freezeWith(guard.client)).execute(guard.client);
await fire.getReceipt(guard.client);
let executed = false;
for (let i = 0; i < 15 && !executed; i++) {
  executed = !!(await mirror().schedule(a.scheduleId))?.executed_timestamp;
  if (!executed) await new Promise((r) => setTimeout(r, 1000));
}
console.log(`ScheduleSign by guard → ${executed ? "EXECUTED ✓" : "still pending ✗"}  ${hashscan.tx(fire.transactionId.toString())}`);

// 4) Negative proof for the payer rule: guard as the ScheduleCreate payer + phone signature → executes at once.
const b = await phoneSignedSchedule(guard, "SPIKE-PAYER-RULE", null);
const s2 = await status(b.scheduleId);
const payerCounts = !!s2.executed_timestamp;
console.log(`payer-rule check: guard as payer → ${payerCounts ? "executed immediately (payer signature counts) ✓" : "pending"}  ${hashscan.schedule(b.scheduleId)}`);

const okAll = pending && executed;
console.log(okAll ? "\nSPIKE OK" : "\nSPIKE FAILED");
console.log(JSON.stringify({ tempAccount: tempId.toString(), schedule: a.scheduleId, createTx: a.txId, fireTx: fire.transactionId.toString(), longExpiry, payerCounts, payerRuleSchedule: b.scheduleId }));
guard.client.close(); desk.client.close();
process.exit(okAll ? 0 : 1);
