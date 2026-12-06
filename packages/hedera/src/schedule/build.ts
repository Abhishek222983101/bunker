// Frozen single-node ScheduleCreate for a human-approved transfer (exit commit or treasury proposal).
// D35: the payer is `desk` (never guard or a vault KeyList member): the payer's signature counts toward the schedule.
import {
  AccountId, Hbar, ScheduleCreateTransaction, Timestamp, TokenId, TransactionId, TransferTransaction, type Client,
} from "@hiero-ledger/sdk";

export const VALID_START_LEAD_S = 10;
export const VALID_DURATION_S = 180; // Hedera maximum

/** An account written as a numeric id ("0.0.123") or an EVM alias ("0x…", used for hollow sealed accounts). */
export type AcctRef = { id: string } | { evm: string };
export const acctId = (a: AcctRef): AccountId => ("evm" in a ? AccountId.fromEvmAddress(0, 0, a.evm) : AccountId.fromString(a.id));

export type TransferScheduleSpec = {
  payer: string; // desk
  from: string; // vault account id
  to: AcctRef;
  hbarTinybar?: bigint;
  token?: { id: string; amount: bigint };
  memo: string; // EXIT-1 …
  /** Schedule expiry (the guard must fire before it). Default: 60 days (accepted on testnet, P1.6). */
  scheduleExpiresAt?: Date;
  now?: Date;
};

export type FrozenSchedule = {
  /** Unsigned frozen Transaction bytes (what the phone decodes and what the server later signs and submits). */
  bytes: Uint8Array;
  /** The exact bytes the phone signs: TransactionBody for the single node. */
  bodyBytes: Uint8Array;
  validStart: Date;
  /** Last second the network will accept the transaction. */
  validUntil: Date;
};

export function buildTransferSchedule(spec: TransferScheduleSpec, client: Client): FrozenSchedule {
  if (!spec.hbarTinybar && !spec.token) throw new Error("nothing to transfer");
  const inner = new TransferTransaction();
  const from = AccountId.fromString(spec.from);
  const to = acctId(spec.to);
  if (spec.hbarTinybar) {
    inner.addHbarTransfer(from, Hbar.fromTinybars(-spec.hbarTinybar.toString())).addHbarTransfer(to, Hbar.fromTinybars(spec.hbarTinybar.toString()));
  }
  if (spec.token) {
    inner.addTokenTransfer(TokenId.fromString(spec.token.id), from, -Number(spec.token.amount)).addTokenTransfer(TokenId.fromString(spec.token.id), to, Number(spec.token.amount));
  }
  const now = spec.now ?? new Date();
  const validStart = new Date(now.getTime() + VALID_START_LEAD_S * 1000);
  const expiry = spec.scheduleExpiresAt ?? new Date(now.getTime() + 60 * 24 * 3600 * 1000);
  const tx = new ScheduleCreateTransaction()
    .setScheduledTransaction(inner)
    .setScheduleMemo(spec.memo)
    .setWaitForExpiry(false)
    .setExpirationTime(Timestamp.fromDate(expiry))
    .setTransactionId(TransactionId.withValidStart(AccountId.fromString(spec.payer), Timestamp.fromDate(validStart)))
    .setTransactionValidDuration(VALID_DURATION_S)
    .setNodeAccountIds([AccountId.fromString("0.0.3")])
    .freezeWith(client);
  const list = tx.signableNodeBodyBytesList;
  if (list.length !== 1) throw new Error(`expected 1 signable body, got ${list.length}`);
  return {
    bytes: tx.toBytes(),
    bodyBytes: list[0]!.signableTransactionBodyBytes,
    validStart,
    validUntil: new Date(validStart.getTime() + VALID_DURATION_S * 1000),
  };
}
