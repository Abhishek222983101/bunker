// Decodes a frozen ScheduleCreate into plain facts. The phone shows exactly what it decoded here and signs exactly these body bytes.
import { ScheduleCreateTransaction, Transaction, AccountId } from "@hiero-ledger/sdk";

export type TransferLeg = { account: string; amount: bigint };
export type ScheduleView = {
  payer: string;
  validStart: Date;
  validUntil: Date;
  memo: string;
  scheduleExpiresAt: Date | null;
  hbar: TransferLeg[]; // tinybars; negative = sender
  tokens: Array<{ token: string; legs: TransferLeg[] }>;
  /** exactly what a signature would cover */
  bodyBytes: Uint8Array;
  /** Single sender, single receiver of HBAR (the only shape the phone will sign). */
  simple: { from: string; to: string; tinybar: bigint } | null;
};

type ProtoAcct = { shardNum?: unknown; realmNum?: unknown; accountNum?: unknown; alias?: Uint8Array | null; evmAddress?: Uint8Array | null } | null | undefined;
const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
const num = (v: unknown) => (v == null ? "0" : String(v));
/** Numeric "0.0.N", or the lowercase 0x EVM alias for hollow accounts. */
function acct(a: ProtoAcct): string {
  if (!a) return "?";
  const alias = a.alias ?? a.evmAddress;
  if (alias && alias.length === 20) return `0x${hex(alias)}`;
  return `${num(a.shardNum)}.${num(a.realmNum)}.${num(a.accountNum)}`;
}
const big = (v: unknown) => BigInt(String(v ?? 0));

export function describeSchedule(unsigned: Uint8Array): ScheduleView {
  const tx = Transaction.fromBytes(unsigned);
  if (!(tx instanceof ScheduleCreateTransaction)) throw new Error("This is not a schedule request.");
  const list = tx.signableNodeBodyBytesList;
  if (list.length !== 1) throw new Error("Expected one transaction body.");
  const id = tx.transactionId;
  if (!id?.validStart || !id.accountId) throw new Error("No transaction id.");
  const dur = tx.transactionValidDuration ?? 120;
  const inner = (tx as unknown as { _scheduledTransaction?: { _getScheduledTransactionBody?: () => unknown } })._scheduledTransaction;
  const sched = (inner?._getScheduledTransactionBody?.() ?? undefined) as { cryptoTransfer?: { transfers?: { accountAmounts?: Array<{ accountID?: ProtoAcct; amount?: unknown }> }; tokenTransfers?: Array<{ token?: { shardNum?: unknown; realmNum?: unknown; tokenNum?: unknown }; transfers?: Array<{ accountID?: ProtoAcct; amount?: unknown }> }> } } | undefined;
  const priv = tx as unknown as { _scheduleMemo?: string | null; _expirationTime?: { toDate(): Date } | null };
  const ct = sched?.cryptoTransfer;
  if (!ct) throw new Error("The scheduled action is not a transfer. Refused.");
  const hbar = (ct.transfers?.accountAmounts ?? []).map((x) => ({ account: acct(x.accountID), amount: big(x.amount) }));
  const tokens = (ct.tokenTransfers ?? []).map((t) => ({
    token: `${num(t.token?.shardNum)}.${num(t.token?.realmNum)}.${num(t.token?.tokenNum)}`,
    legs: (t.transfers ?? []).map((x) => ({ account: acct(x.accountID), amount: big(x.amount) })),
  }));
  const senders = hbar.filter((l) => l.amount < 0n);
  const receivers = hbar.filter((l) => l.amount > 0n);
  const simple = hbar.length === 2 && senders.length === 1 && receivers.length === 1 && tokens.length === 0
    && senders[0]!.amount + receivers[0]!.amount === 0n
    ? { from: senders[0]!.account, to: receivers[0]!.account, tinybar: receivers[0]!.amount } : null;
  const start = id.validStart.toDate();
  return {
    payer: AccountId.fromString(id.accountId.toString()).toString(),
    validStart: start,
    validUntil: new Date(start.getTime() + dur * 1000),
    memo: priv._scheduleMemo ?? "",
    scheduleExpiresAt: priv._expirationTime?.toDate() ?? null,
    hbar, tokens,
    bodyBytes: list[0]!.signableTransactionBodyBytes,
    simple,
  };
}

export const formatHbar = (tinybar: bigint): string => {
  const whole = tinybar / 100_000_000n;
  const frac = (tinybar % 100_000_000n).toString().padStart(8, "0").replace(/0+$/, "");
  return `${whole.toString()}${frac ? "." + frac : ""}`;
};
