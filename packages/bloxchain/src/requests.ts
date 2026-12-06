// P5.7 - P5.9: routine payment, withdrawal request, rejected attempts, review-before-settle. All state is read back from chain.
import {
  TxAction, explainError, readInnerOutcomes, txIdFromReceipt, txStatusName, GAS_ENVELOPE,
  GUARD_CONTROLLER_FUNCTION_SELECTORS as G,
  type InnerTxOutcome, type MetaTransaction, type RoleConfigAction, type GuardConfigAction,
} from "@bloxchain/sdk";
import { decodeAbiParameters, type Address, type Hex, type PublicClient, type TransactionReceipt, type WalletClient } from "viem";
import { guardReader, rbacReader, buildNewMeta, buildExistingMeta, signMeta, attachSignature, transferParams, reviewMeta, ROUTINE, BATCH, type VaultCtx } from "./meta.ts";
import { ERC20_TRANSFER_OPERATION, TRANSFER } from "./roles.ts";
import { roleConfigBatchExecutionParams, guardConfigBatchExecutionParams } from "@bloxchain/sdk";

export type Wallet = { wallet: WalletClient; address: Address };
export type Outcome = { hash: Hex; receipt: TransactionReceipt; inner: InnerTxOutcome[]; txId?: bigint; status?: string };

const GAS = { routine: 1_500_000n, request: 1_000_000n, review: 1_500_000n, rejected: 1_000_000n, guardBatch: 3_000_000n, roleBatch: 7_000_000n };
const INNER_GAS = 300_000n; // inner USDC.transfer budget

async function settle(c: VaultCtx, hash: Hex, opts: { failOnCancelled?: boolean } = {}): Promise<Outcome> {
  const receipt = await c.pub.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`tx ${hash} reverted on-chain`);
  const inner = readInnerOutcomes(receipt, { address: c.vault });
  const bad = inner.find((o) => o.status === 6 || (o.status === 4 && opts.failOnCancelled));
  if (bad) throw new Error(`inner ${bad.statusName} for tx ${bad.txId} in ${hash}`);
  const last = inner[inner.length - 1];
  return { hash, receipt, inner, ...(last ? { txId: last.txId, status: last.statusName } : {}) };
}

/** P5.7: the requester signs a transfer; the broadcaster submits; the inner record must be COMPLETED. */
export async function routineTransfer(c: VaultCtx, o: { requester: Wallet; broadcaster: Wallet; usdc: Address; to: Address; amount: bigint }): Promise<Outcome> {
  const unsigned = await buildNewMeta(c, { ...ROUTINE, signer: o.requester.address, target: o.usdc, gasLimit: INNER_GAS, executionParams: transferParams(o.to, o.amount) });
  const signed = await signMeta(c, unsigned, o.requester.wallet);
  const r = await guardReader(c, o.broadcaster.wallet).requestAndApproveExecution(signed, { from: o.broadcaster.address, gas: GAS.routine });
  const out = await settle(c, r.hash);
  if (out.status !== "COMPLETED") throw new Error(`routine transfer ended ${out.status}`);
  return out;
}

/** A withdrawal enters the timelock: PENDING. Returns the new txId. */
export async function requestWithdrawal(c: VaultCtx, o: { requester: Wallet; usdc: Address; to: Address; amount: bigint }): Promise<Outcome> {
  const r = await guardReader(c, o.requester.wallet).executeWithTimeLock(o.usdc, 0n, TRANSFER, transferParams(o.to, o.amount), INNER_GAS, ERC20_TRANSFER_OPERATION, { from: o.requester.address, gas: GAS.request });
  const out = await settle(c, r.hash);
  const txId = txIdFromReceipt(out.receipt, { address: c.vault });
  if (txId === undefined) throw new Error("no txId in receipt");
  const rec = await guardReader(c).getTransaction(txId);
  if (rec.status !== 1) throw new Error(`expected PENDING, got ${txStatusName(rec.status)}`);
  return { ...out, txId, status: "PENDING" };
}

export const statusOf = async (c: VaultCtx, txId: bigint) => txStatusName((await guardReader(c).getTransaction(txId)).status);

export type Rejected = { hash: Hex; receipt: TransactionReceipt; revert: string; args: Record<string, unknown> };

/** Sends a call that must revert, MINED on-chain: names the revert with a strict pre-flight, then re-sends with simulationMode "skip". */
export async function expectRevert(c: VaultCtx, attempt: (mode: "strict" | "skip") => Promise<{ hash: Hex }>): Promise<Rejected> {
  let revert = "unknown", args: Record<string, unknown> = {};
  try { await attempt("strict"); } catch (e) { const x = explainError(e); revert = x.errorName; args = x.args; }
  const { hash } = await attempt("skip");
  const receipt = await c.pub.waitForTransactionReceipt({ hash });
  if (receipt.status === "success") throw new Error(`expected a revert but ${hash} succeeded`);
  return { hash, receipt, revert, args };
}

/** P5.8a (headline): the requester tries to approve its own PENDING withdrawal -> NoPermission. */
export const selfApprove = (c: VaultCtx, o: { requester: Wallet; txId: bigint }) =>
  expectRevert(c, (mode) => guardReader(c, o.requester.wallet).approveTimeLockExecution(o.txId, { from: o.requester.address, simulationMode: mode, gas: GAS.rejected }));

/** P5.8b: the requester signs a transfer on a token that is not whitelisted; the broadcaster submits -> TargetNotWhitelisted. */
export async function nonWhitelistedTransfer(c: VaultCtx, o: { requester: Wallet; broadcaster: Wallet; token: Address; to: Address; amount: bigint }) {
  const unsigned = await buildNewMeta(c, { ...ROUTINE, signer: o.requester.address, target: o.token, gasLimit: INNER_GAS, executionParams: transferParams(o.to, o.amount) });
  const signed = await signMeta(c, unsigned, o.requester.wallet);
  return expectRevert(c, (mode) => guardReader(c, o.broadcaster.wallet).requestAndApproveExecution(signed, { from: o.broadcaster.address, simulationMode: mode, gas: GAS.rejected }));
}

/** P5.9: the reviewer signs meta-cancel or meta-approve for a PENDING request; the broadcaster submits. */
export async function review(c: VaultCtx, o: { kind: "approve" | "cancel"; txId: bigint; reviewer: Wallet; broadcaster: Wallet }): Promise<Outcome> {
  const signed = await signMeta(c, await reviewMeta(c, o.txId, o.reviewer.address, o.kind), o.reviewer.wallet);
  return submitReview(c, { kind: o.kind, signed, broadcaster: o.broadcaster });
}

/** Broadcast half of a review: also what P6.7 calls with a phone-signed meta-tx (see attachSignature). */
export async function submitReview(c: VaultCtx, o: { kind: "approve" | "cancel"; signed: MetaTransaction; broadcaster: Wallet }): Promise<Outcome> {
  const g = guardReader(c, o.broadcaster.wallet);
  const opts = { from: o.broadcaster.address, gas: GAS.review };
  const r = o.kind === "approve" ? await g.approveTimeLockExecutionWithMetaTx(o.signed, opts) : await g.cancelTimeLockExecutionWithMetaTx(o.signed, opts);
  const out = await settle(c, r.hash);
  const want = o.kind === "approve" ? "COMPLETED" : "CANCELLED";
  if (out.status !== want) throw new Error(`review ${o.kind} ended ${out.status}`);
  return out;
}

/** Owner batch: the owner signs (SIGN_META_REQUEST_AND_APPROVE on the batch handler), the broadcaster submits. `nonce` pre-signs ahead. */
export async function ownerBatchSigned(c: VaultCtx, kind: "guard" | "role", actions: (GuardConfigAction | RoleConfigAction)[], o: { owner: Wallet; defs: { guard: Address; rbac: Address }; ttlSec?: number; nonce?: bigint }): Promise<MetaTransaction> {
  const b = BATCH[kind];
  const executionParams = kind === "guard"
    ? guardConfigBatchExecutionParams(c.pub, o.defs.guard, actions as GuardConfigAction[])
    : roleConfigBatchExecutionParams(c.pub, o.defs.rbac, actions as RoleConfigAction[]);
  const unsigned = await buildNewMeta(c, {
    signer: o.owner.address, handlerSelector: b.handlerSelector, action: TxAction.SIGN_META_REQUEST_AND_APPROVE, target: c.vault,
    executionSelector: b.executionSelector, executionParams, operationType: b.operationType,
    gasLimit: kind === "guard" ? GAS_ENVELOPE.guardConfigBatch * 2n : 6_000_000n, ...(o.ttlSec ? { ttlSec: o.ttlSec } : {}), ...(o.nonce !== undefined ? { nonce: o.nonce } : {}),
  });
  return signMeta(c, unsigned, o.owner.wallet);
}

export async function submitBatch(c: VaultCtx, kind: "guard" | "role", signed: MetaTransaction, broadcaster: Wallet): Promise<Outcome> {
  const opts = { from: broadcaster.address, gas: kind === "guard" ? GAS.guardBatch : GAS.roleBatch };
  const r = kind === "guard"
    ? await guardReader(c, broadcaster.wallet).guardConfigBatchRequestAndApprove(signed, opts)
    : await rbacReader(c, broadcaster.wallet).roleConfigBatchRequestAndApprove(signed, opts);
  return settle(c, r.hash);
}

export const ownerBatch = async (c: VaultCtx, kind: "guard" | "role", actions: (GuardConfigAction | RoleConfigAction)[], o: { owner: Wallet; broadcaster: Wallet; defs: { guard: Address; rbac: Address } }) =>
  submitBatch(c, kind, await ownerBatchSigned(c, kind, actions, o), o.broadcaster);

export { attachSignature, buildExistingMeta, G };
export type { PublicClient };

/**
 * P6.7: the phone signed `phoneRequest(...).digest` raw (65-byte r||s||v hex). The laptop keeps the SAME unsigned meta-tx
 * (encodeMeta/decodeMeta), attaches the signature and broadcasts. The vault verifies with ecrecover, so a wrong digest reverts.
 */
export async function submitPhoneSignature(c: VaultCtx, o: { kind: "approve" | "cancel"; unsigned: MetaTransaction; signature: Hex; broadcaster: Wallet }): Promise<Outcome> {
  const signed = await attachSignature(c, o.unsigned, o.signature);
  return submitReview(c, { kind: o.kind, signed, broadcaster: o.broadcaster });
}

export type PendingRequest = { txId: string; recipient?: Address; amountMicro?: string; releaseTime?: string };

/** PENDING requests in the vault's time lock (views are permissioned: `c.readAs` must hold a role). Newest first. */
export async function listPending(c: VaultCtx): Promise<PendingRequest[]> {
  const g = guardReader(c);
  const ids = await g.getPendingTransactions();
  const out: PendingRequest[] = [];
  for (const id of ids) {
    const rec = await g.getTransaction(id);
    if (rec.status !== 1) continue;
    const p = rec.params;
    let recipient: Address | undefined, amount: bigint | undefined;
    if (p.executionSelector === TRANSFER && p.executionParams !== "0x") {
      [recipient, amount] = decodeAbiParameters([{ type: "address" }, { type: "uint256" }], p.executionParams) as [Address, bigint];
    }
    out.push({ txId: id.toString(), ...(recipient ? { recipient, amountMicro: amount!.toString() } : {}), releaseTime: rec.releaseTime?.toString() });
  }
  return out.sort((a, b) => Number(BigInt(b.txId) - BigInt(a.txId)));
}
