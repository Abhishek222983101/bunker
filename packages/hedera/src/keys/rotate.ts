// P8.1 / ARCH §12.7: rotate an agent's Hedera key in place (AccountUpdate, same account id). Generates v+1 as `pending`, signs the update with
// the old key (operator) and the new key, then lets the mirror node decide which key is live. The old key is kept as `retired` (the drill's attacker uses it).
// Topic submit keys follow the rotation (the guard is the topic admin, P1.4). The guard itself is never rotated here: its key sits in the vault KeyList.
import { AccountUpdateTransaction, PrivateKey, TopicId, TopicUpdateTransaction } from "@hiero-ledger/sdk";
import { eq } from "drizzle-orm";
import { db as makeDb, kv, type Db } from "@bunker/db";
import { getClient } from "../client.ts";
import { TOPIC_POSTER, hashscan, type AgentName } from "../constants.ts";
import { mirror as defaultMirror, type Mirror } from "../mirror/client.ts";
import { readRegistry } from "../registry.ts";
import { forgetActiveKey, getActiveKey } from "./active.ts";
import { KeyStore } from "./store.ts";

export const ROTATE_MIN_INTERVAL_MS = 6 * 3600_000; // L1: once per 6 h per agent

export type RotateResult = {
  agent: AgentName; accountId: string; fromVersion: number; toVersion: number; txId: string | null; link: string | null;
  status: "rotated" | "failed"; oldPublicKey: string; newPublicKey: string; topicUpdates: Array<{ topic: string; txId: string; link: string }>; error?: string;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const lastKey = (agent: string) => `rotation.last.${agent}`;

export async function rotateKey(agent: AgentName, o: { db?: Db; mirror?: Mirror; force?: boolean } = {}): Promise<RotateResult> {
  if (agent === "guard") throw new Error("the guard key is in the vault KeyList and is the topic admin; it is rotated by a ceremony, not here");
  const database = o.db ?? makeDb();
  const m = o.mirror ?? defaultMirror();
  const store = new KeyStore(database);
  if (!o.force) {
    const [row] = await database.select().from(kv).where(eq(kv.key, lastKey(agent)));
    const at = Date.parse((row?.value as { at?: string } | undefined)?.at ?? "");
    if (at && Date.now() - at < ROTATE_MIN_INTERVAL_MS) throw new Error(`${agent} was rotated ${Math.round((Date.now() - at) / 60_000)} min ago; L1 allows one rotation per 6 h`);
  }
  forgetActiveKey(agent);
  const old = await getActiveKey(agent, { store, mirror: m, ttlMs: 0 });
  const next = PrivateKey.generateECDSA();
  const pending = await store.put(agent, next, { status: "pending", accountId: old.accountId }); // crash-safe: stored before any chain change
  const client = getClient(old.accountId, old.key);
  const base = { agent, accountId: old.accountId, fromVersion: old.version, toVersion: pending.version, oldPublicKey: old.key.publicKey.toStringRaw(), newPublicKey: next.publicKey.toStringRaw() };
  let txId: string | null = null, error: string | undefined;
  try {
    const tx = await new AccountUpdateTransaction().setAccountId(old.accountId).setKey(next.publicKey).freezeWith(client).sign(next);
    const resp = await tx.execute(client);
    txId = resp.transactionId.toString();
    await resp.getReceipt(client);
  } catch (e) { error = e instanceof Error ? e.message : String(e); }
  finally { client.close(); }
  // Reconcile from the mirror node (the source of truth): wait for the new key to show, or conclude the update did not land.
  let live = "";
  for (let i = 0; i < (error ? 1 : 12); i++) {
    live = ((await m.account(old.accountId))?.key?.key ?? "").toLowerCase();
    if (live === base.newPublicKey.toLowerCase()) break;
    await sleep(1500);
  }
  forgetActiveKey(agent);
  if (live !== base.newPublicKey.toLowerCase()) {
    await store.setStatus(pending.id, "failed");
    return { ...base, txId, link: txId ? hashscan.tx(txId) : null, status: "failed", topicUpdates: [], error: error ?? "mirror still shows the old key" };
  }
  await store.setStatus(pending.id, "active", old.accountId);
  const prev = (await store.list(agent, "hedera")).find((r) => r.version === old.version);
  if (prev) await store.setStatus(prev.id, "retired");
  const topicUpdates: RotateResult["topicUpdates"] = [];
  const reg = await readRegistry(database);
  const guardRows = await store.list("guard", "hedera");
  const guardRow = guardRows.find((r) => r.status === "active");
  const guardAcct = guardRow?.accountId;
  if (guardRow && guardAcct) {
    const gc = getClient(guardAcct, store.unseal(guardRow));
    try {
      for (const [topic, poster] of Object.entries(TOPIC_POSTER)) {
        const id = reg.topics[topic as keyof typeof reg.topics]?.id;
        if (poster !== agent || !id) continue;
        const resp = await new TopicUpdateTransaction().setTopicId(TopicId.fromString(id)).setSubmitKey(next.publicKey).execute(gc);
        await resp.getReceipt(gc);
        topicUpdates.push({ topic: id, txId: resp.transactionId.toString(), link: hashscan.tx(resp.transactionId.toString()) });
      }
    } finally { gc.close(); }
  }
  await database.insert(kv).values({ key: lastKey(agent), value: { at: new Date().toISOString(), version: pending.version, txId } }).onConflictDoUpdate({ target: kv.key, set: { value: { at: new Date().toISOString(), version: pending.version, txId } } });
  return { ...base, txId, link: txId ? hashscan.tx(txId) : null, status: "rotated", topicUpdates };
}
