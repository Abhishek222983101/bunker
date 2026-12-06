// Meta-transaction builders. The contract builds the EIP-712 digest (generateUnsignedMetaTransaction* are eth_calls),
// so there is no digest-mismatch risk here. Never sign with EIP-191 (`signMessage`): sign the raw digest or the typed data.
import {
  GuardController, RuntimeRBAC, MetaTransactionSigner, TxAction, metaTxDeadlineFor, buildMetaTxTypedData, txActionName,
  GUARD_CONTROLLER_FUNCTION_SELECTORS as G, RUNTIME_RBAC_FUNCTION_SELECTORS as R, GUARD_CONTROLLER_OPERATION_TYPES, RUNTIME_RBAC_OPERATION_TYPES,
  type MetaTransaction, type MetaTxParams,
} from "@bloxchain/sdk";
import { decodeAbiParameters, encodeAbiParameters, hashTypedData, type Address, type Hex, type PublicClient, type WalletClient } from "viem";
import type { PrivateKeyAccount } from "viem/accounts";
import { CHAIN } from "./official.ts";
import { ERC20_TRANSFER_OPERATION, TRANSFER } from "./roles.ts";

/** Read context for one vault. `readAs` must be an address that holds a role (views are permissioned). */
export type VaultCtx = { pub: PublicClient; vault: Address; readAs: Address };

export const guardReader = (c: VaultCtx, wallet?: WalletClient) => new GuardController(c.pub, wallet, c.vault, CHAIN, c.readAs);
export const rbacReader = (c: VaultCtx, wallet?: WalletClient) => new RuntimeRBAC(c.pub, wallet, c.vault, CHAIN, c.readAs);
export const signerFor = (c: VaultCtx, wallet?: WalletClient) => new MetaTransactionSigner(c.pub, wallet, c.vault, CHAIN);

export type NewMetaInput = {
  signer: Address; handlerSelector: Hex; action: number; target: Address; executionSelector: Hex; executionParams: Hex;
  operationType: Hex; gasLimit: bigint; requester?: Address; value?: bigint; ttlSec?: number; nonce?: bigint;
};

/** Unsigned meta-tx for a NEW request (request-and-approve). `nonce` overrides the signer's current nonce (pre-signing a second batch). */
export async function buildNewMeta(c: VaultCtx, i: NewMetaInput): Promise<MetaTransaction> {
  const g = guardReader(c);
  const duration = await metaTxDeadlineFor(c.pub, i.ttlSec ?? 3600);
  const base: MetaTxParams = await g.createMetaTxParams(c.vault, i.handlerSelector, i.action as TxAction, duration, 0n, i.signer);
  const unsigned = await g.generateUnsignedMetaTransactionForNew(i.requester ?? i.signer, i.target, i.value ?? 0n, i.gasLimit, i.operationType, i.executionSelector, i.executionParams, base);
  return i.nonce === undefined ? unsigned : withNonce(c, unsigned, i.nonce);
}

/**
 * Re-targets an unsigned meta-tx to a later signer nonce (pre-signing a second batch). The contract fills the nonce itself in
 * generateUnsignedMetaTransaction*, so the digest is recomputed here from the canonical EIP-712 typed data (checked against the
 * contract's own digest by digestMatchesTypedData).
 */
export function withNonce(c: VaultCtx, m: MetaTransaction, nonce: bigint): MetaTransaction {
  const next = { ...m, params: { ...m.params, nonce } };
  return { ...next, message: hashTypedData(buildMetaTxTypedData(next, c.vault, CHAIN.id) as never) };
}

/** Unsigned meta-tx for an EXISTING pending request (meta-approve or meta-cancel). */
export async function buildExistingMeta(c: VaultCtx, i: { txId: bigint; signer: Address; handlerSelector: Hex; action: number; ttlSec?: number }): Promise<MetaTransaction> {
  const g = guardReader(c);
  const duration = await metaTxDeadlineFor(c.pub, i.ttlSec ?? 3600);
  const params = await g.createMetaTxParams(c.vault, i.handlerSelector, i.action as TxAction, duration, 0n, i.signer);
  return g.generateUnsignedMetaTransactionForExisting(i.txId, params);
}

export const reviewMeta = (c: VaultCtx, txId: bigint, reviewer: Address, kind: "approve" | "cancel", ttlSec = 1800) =>
  buildExistingMeta(c, {
    txId, signer: reviewer, ttlSec,
    handlerSelector: kind === "approve" ? G.APPROVE_TIMELOCK_EXECUTION_META_SELECTOR : G.CANCEL_TIMELOCK_EXECUTION_META_SELECTOR,
    action: kind === "approve" ? TxAction.SIGN_META_APPROVE : TxAction.SIGN_META_CANCEL,
  });

/** Signs with an in-process account (no EIP-191 prefix: typed data). */
export async function signMeta(c: VaultCtx, unsigned: MetaTransaction, wallet: WalletClient): Promise<MetaTransaction> {
  return signerFor(c, wallet).signMetaTransactionWithWallet(unsigned);
}

/** Attaches a signature produced elsewhere (the phone signs `digest` raw; the laptop broadcasts). */
export const attachSignature = (c: VaultCtx, unsigned: MetaTransaction, signature: Hex) => signerFor(c).createSignedMetaTransactionWithSignature(unsigned, signature);

export type PhoneRequest = {
  vault: Address; chainId: number; digest: Hex; kind: "approve" | "cancel" | "other"; txId: string; signer: Address;
  deadline: string; nonce: string; action: string; target: Address; selector: Hex; recipient?: Address; amountMicro?: string;
};

/** The EIP-712 digest the phone must sign (65-byte r||s||v over the RAW digest, `sign({hash})`), plus the rows to show the human. */
export function phoneRequest(c: VaultCtx, m: MetaTransaction): PhoneRequest {
  const p = m.txRecord.params;
  let recipient: Address | undefined, amount: bigint | undefined;
  if (p.executionSelector === TRANSFER && p.executionParams !== "0x") {
    [recipient, amount] = decodeAbiParameters([{ type: "address" }, { type: "uint256" }], p.executionParams) as [Address, bigint];
  }
  const approve = m.params.action === TxAction.SIGN_META_APPROVE, cancel = m.params.action === TxAction.SIGN_META_CANCEL;
  return {
    vault: c.vault, chainId: CHAIN.id, digest: m.message, kind: approve ? "approve" : cancel ? "cancel" : "other",
    txId: m.txRecord.txId.toString(), signer: m.params.signer, deadline: m.params.deadline.toString(), nonce: m.params.nonce.toString(),
    action: txActionName(m.params.action), target: p.target, selector: p.executionSelector,
    ...(recipient ? { recipient, amountMicro: amount!.toString() } : {}),
  };
}

/** Cross-check: the typed-data hash a signer would compute equals the contract's digest. Returns true when they match. */
export function digestMatchesTypedData(c: VaultCtx, m: MetaTransaction): boolean {
  const t = buildMetaTxTypedData(m, c.vault, CHAIN.id);
  return hashTypedData(t as never) === m.message;
}

export const transferParams = (to: Address, amount: bigint): Hex => encodeAbiParameters([{ type: "address" }, { type: "uint256" }], [to, amount]);

export const ROUTINE = {
  handlerSelector: G.REQUEST_AND_APPROVE_EXECUTION_SELECTOR, action: TxAction.SIGN_META_REQUEST_AND_APPROVE,
  executionSelector: TRANSFER, operationType: ERC20_TRANSFER_OPERATION,
} as const;
export const BATCH = {
  guard: { handlerSelector: G.GUARD_CONFIG_BATCH_META_SELECTOR, executionSelector: G.GUARD_CONFIG_BATCH_EXECUTE_SELECTOR, operationType: GUARD_CONTROLLER_OPERATION_TYPES.CONTROLLER_CONFIG_BATCH },
  role: { handlerSelector: R.ROLE_CONFIG_BATCH_META_SELECTOR, executionSelector: R.ROLE_CONFIG_BATCH_EXECUTE_SELECTOR, operationType: RUNTIME_RBAC_OPERATION_TYPES.ROLE_CONFIG_BATCH },
} as const;

// bigint-safe JSON for carrying an unsigned/signed meta-tx between the laptop, the phone QR and the broadcaster.
const rep = (_: string, v: unknown) => (typeof v === "bigint" ? { $b: v.toString() } : v);
const rev = (_: string, v: unknown) => (v && typeof v === "object" && "$b" in (v as object) ? BigInt((v as { $b: string }).$b) : v);
export const encodeMeta = (m: MetaTransaction): string => JSON.stringify(m, rep);
export const decodeMeta = (s: string): MetaTransaction => JSON.parse(s, rev) as MetaTransaction;
