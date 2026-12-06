// Helpers other lanes call to write their records, signed by the agent's own Sepolia key. EAC on the resolver decides whether the write is
// allowed: watch may set only threat.level, guard only pq.status and pq.key. Nothing here widens a right.
import { eq } from "drizzle-orm";
import { db as makeDb, kv, type Db } from "@bunker/db";
import type { Hex } from "viem";
import { parentName } from "./config.ts";
import { resolverAbi } from "./abi.ts";
import { sepoliaPublic, sepoliaWallet } from "./clients.ts";
import { findResolver, clearEnsCache } from "./resolve/read.ts";
import { sepoliaSigner } from "./signers.ts";
import { send } from "./tx.ts";
import { dnsEncode } from "./util.ts";
import { KEY, PQ_STATUS, type PqStatus } from "./records/keys.ts";
import { writeEnsState } from "./state.ts";

/** Sets one text record on `<label>.<parent>` using the key of `agent` (label defaults to the agent, `watch-backup` passes `watch`). Returns the tx hash. */
export async function setRecord(agent: string, key: string, value: string, o: { label?: string; db?: Db } = {}): Promise<Hex> {
  const name = `${o.label ?? agent}.${parentName()}`;
  const pub = sepoliaPublic();
  const resolver = await findResolver(pub, name);
  if (!resolver) throw new Error(`${name} has no resolver`);
  const wallet = sepoliaWallet(await sepoliaSigner(agent, o.db));
  const { hash } = await send(wallet, pub, { address: resolver, abi: resolverAbi, functionName: "setText", args: [dnsEncode(name), key, value], account: wallet.account!, chain: wallet.chain });
  clearEnsCache();
  return hash;
}

/** Guard's write of `pq.status` (validated against the draft's allowed values). */
export function setPqStatus(status: PqStatus, o: { db?: Db } = {}): Promise<Hex> {
  if (!PQ_STATUS.includes(status)) throw new Error(`unknown pq.status ${status}`);
  return setRecord("guard", KEY.pqStatus, status, o);
}

const PENDING = "ens_pending.threat.level";
export type PendingThreat = { level: number; seq: number; at: number };

/**
 * Writes the threat level the watch agent queued in kv (`ens_pending.threat.level`) to `watch.<parent>` as `threat.level`, then clears the queue.
 * Returns null when nothing is queued. `writer` is `watch` normally, or `watch-backup` once the owner has granted it the same setter (ENS-H5).
 */
export async function flushPendingThreat(o: { writer?: string; db?: Db } = {}): Promise<{ level: number; seq: number; tx: Hex } | null> {
  const database = o.db ?? makeDb();
  const [row] = await database.select().from(kv).where(eq(kv.key, PENDING));
  const pending = row?.value as PendingThreat | undefined;
  if (!pending) return null;
  const tx = await setRecord(o.writer ?? "watch", KEY.threatLevel, String(pending.level), { label: "watch", db: database });
  await writeEnsState(parentName(), (s) => ({ ...s, txs: { ...s.txs, "threat.level": tx, "threat.level.seq": String(pending.seq) } }), database);
  await database.delete(kv).where(eq(kv.key, PENDING));
  return { level: pending.level, seq: pending.seq, tx };
}

