// getActiveKey(agent): the mirror node is the source of truth for which key is live (ARCH §12.7).
// Picks the stored key whose public key matches the account's live key and repairs statuses after a crash.
import { PrivateKey } from "@hiero-ledger/sdk";
import type { Mirror } from "../mirror/client.ts";
import type { KeyStore, StoredKey } from "./store.ts";

export type Reconciled = { active: StoredKey; repaired: Array<{ id: number; from: string; to: string }> };

/** Pure decision: given stored rows and the live public key, what each row's status should be. */
export function reconcileStatuses(rows: StoredKey[], livePub: string): { activeId: number | null; changes: Array<{ id: number; from: string; to: string }> } {
  const live = livePub.toLowerCase();
  const match = rows.find((r) => r.publicKey.toLowerCase() === live);
  if (!match) return { activeId: null, changes: [] };
  const changes: Array<{ id: number; from: string; to: string }> = [];
  for (const r of rows) {
    let want = r.status;
    if (r.id === match.id) want = "active";
    else if (r.version < match.version) want = "retired";           // superseded (kept for the drill)
    else if (r.status === "active" || r.status === "pending") want = "failed"; // newer key never reached the chain
    if (want !== r.status) changes.push({ id: r.id, from: r.status, to: want });
  }
  return { activeId: match.id, changes };
}

const cache = new Map<string, { at: number; key: PrivateKey; accountId: string; version: number }>();

export async function getActiveKey(agent: string, deps: { store: KeyStore; mirror: Mirror; ttlMs?: number }): Promise<{ key: PrivateKey; accountId: string; version: number }> {
  const hit = cache.get(agent);
  if (hit && Date.now() - hit.at < (deps.ttlMs ?? 60_000)) return hit;
  const rows = await deps.store.list(agent, "hedera");
  const accountId = rows.find((r) => r.accountId)?.accountId;
  if (!accountId) throw new Error(`no Hedera account recorded for agent ${agent}`);
  const acct = await deps.mirror.account(accountId);
  const livePub = acct?.key?.key;
  if (!livePub) throw new Error(`mirror shows no key for ${accountId}`);
  const { activeId, changes } = reconcileStatuses(rows, livePub);
  if (activeId === null) throw new Error(`live key of ${accountId} matches no stored key for ${agent}`);
  for (const c of changes) await deps.store.setStatus(c.id, c.to as StoredKey["status"]);
  const row = rows.find((r) => r.id === activeId)!;
  const entry = { at: Date.now(), key: deps.store.unseal(row), accountId, version: row.version };
  cache.set(agent, entry);
  return entry;
}

export const forgetActiveKey = (agent?: string) => (agent ? cache.delete(agent) : cache.clear());
