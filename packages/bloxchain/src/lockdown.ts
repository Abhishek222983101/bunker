// P5.10: tighten-only lockdown of one vault: remove the routine target from the whitelist and revoke the requester.
// REVIEWER, OWNER, BROADCASTER and RECOVERY are never touched. The guard only forwards what the owner signed.
import type { MetaTransaction } from "@bloxchain/sdk";
import type { Address } from "viem";
import type { VaultCtx } from "./meta.ts";
import { guardReader } from "./meta.ts";
import { guardUnwhitelistActions, guardWhitelistActions, restoreRequesterActions, revokeRequesterActions } from "./roles.ts";
import { ownerBatch, ownerBatchSigned, submitBatch, type Outcome, type Wallet } from "./requests.ts";

type Defs = { guard: Address; rbac: Address };
export type LockdownBlob = { v: 1; vault: Address; drill: boolean; signedAt: string; ownerNonce: string; deadline: string; guard: MetaTransaction; role: MetaTransaction };

const enc = (c: VaultCtx, defs: Defs) => ({ pub: c.pub, rbacDef: defs.rbac, guardDef: defs.guard });

/** Mode A (owner script): sign with fresh nonces and submit immediately. */
export async function lockdownNow(c: VaultCtx, o: { owner: Wallet; broadcaster: Wallet; defs: Defs; requester: Address; tokens: Address[] }): Promise<{ guard: Outcome; role: Outcome }> {
  const e = enc(c, o.defs);
  const guard = await ownerBatch(c, "guard", guardUnwhitelistActions(e, o.tokens), o);
  const role = await ownerBatch(c, "role", revokeRequesterActions(e, o.requester), o);
  return { guard, role };
}

/** Mode B: the owner signs both batches now (nonce n and n+1). The guard broadcasts them later with broadcastLockdown. */
export async function presignLockdown(c: VaultCtx, o: { owner: Wallet; defs: Defs; requester: Address; tokens: Address[]; ttlSec?: number; drill?: boolean }): Promise<LockdownBlob> {
  const e = enc(c, o.defs);
  const n = await guardReader(c).getSignerNonce(o.owner.address);
  const ttlSec = o.ttlSec ?? 6 * 3600;
  const guard = await ownerBatchSigned(c, "guard", guardUnwhitelistActions(e, o.tokens), { ...o, ttlSec, nonce: n });
  const role = await ownerBatchSigned(c, "role", revokeRequesterActions(e, o.requester), { ...o, ttlSec, nonce: n + 1n });
  return { v: 1, vault: c.vault, drill: o.drill ?? true, signedAt: new Date().toISOString(), ownerNonce: n.toString(), deadline: guard.params.deadline.toString(), guard, role };
}

/** The guard calls this with a stored blob. The vault itself rejects a stale or invalid signature. */
export async function broadcastLockdown(c: VaultCtx, blob: LockdownBlob, broadcaster: Wallet): Promise<{ guard: Outcome; role: Outcome }> {
  const guard = await submitBatch(c, "guard", blob.guard, broadcaster);
  const role = await submitBatch(c, "role", blob.role, broadcaster);
  return { guard, role };
}

/** Owner-only: undo a lockdown on a demo vault (re-whitelist the token, re-add the requester). Never callable by an agent. */
export async function rearm(c: VaultCtx, o: { owner: Wallet; broadcaster: Wallet; defs: Defs; requester: Address; tokens: Address[] }) {
  const e = enc(c, o.defs);
  const guard = await ownerBatch(c, "guard", guardWhitelistActions(e, o.tokens), o);
  const role = await ownerBatch(c, "role", restoreRequesterActions(e, o.requester), o);
  return { guard, role };
}

// bigint-safe JSON for storing a blob (encrypt it before it touches disk or a database).
const rep = (_: string, v: unknown) => (typeof v === "bigint" ? { $b: v.toString() } : v);
const rev = (_: string, v: unknown) => (v && typeof v === "object" && "$b" in (v as object) ? BigInt((v as { $b: string }).$b) : v);
export const encodeBlob = (b: LockdownBlob): string => JSON.stringify(b, rep);
export const decodeBlob = (s: string): LockdownBlob => JSON.parse(s, rev) as LockdownBlob;
