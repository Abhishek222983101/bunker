// Hedera Agent Kit v4 policy (PE.3): blocks, before the transaction is built, any transfer whose destination is not a
// committed exit / allow-listed payee, or whose amount is over the cap. Kit policies gate only Kit tools.
import { AbstractPolicy, type PostParamsNormalizationParams } from "@hashgraph/hedera-agent-kit";

export const TRANSFER_TOOLS = [
  "transfer_hbar_tool", "transfer_hbar_with_allowance_tool", "transfer_fungible_token_tool", "transfer_fungible_token_with_allowance_tool",
  "airdrop_fungible_token_tool", "transfer_non_fungible_token_tool", "transfer_non_fungible_token_with_allowance_tool", "transfer_erc20_tool", "transfer_erc721_tool",
];
/** Tools no Bunker agent may ever call (rule changes, key changes, deletions). */
export const NEVER_TOOLS = [
  "create_account_tool", "update_account_tool", "delete_account_tool", "approve_hbar_allowance_tool", "approve_token_allowance_tool", "approve_nft_allowance_tool",
  "delete_hbar_allowance_tool", "delete_token_allowance_tool", "delete_nft_allowance_tool", "update_token_tool", "delete_token_tool", "update_topic_tool", "delete_topic_tool",
  "create_topic_tool", "schedule_delete_tool", "sign_schedule_transaction_tool",
];

export type KitPolicyOpts = {
  /** Committed exits + allow-listed payees. */
  allowed: ReadonlySet<string>;
  /** Cap per transfer in tinybars (hbar) and in token base units (any token). */
  capTinybar: bigint;
  capToken: bigint;
  onRefuse?: (rule: string, detail: string, tool: string) => void | Promise<void>;
};

/** Hbar | Long | number | string → bigint (tinybars / base units). Numbers are tinybars after normalisation [VERIFY in test]. */
export function toBig(x: unknown): bigint {
  if (x == null) return 0n;
  if (typeof x === "bigint") return x;
  if (typeof x === "number") return BigInt(Math.trunc(x));
  if (typeof x === "string") return BigInt(x.split(".")[0] || "0");
  const o = x as { toTinybars?: () => { toString(): string }; toString(): string };
  return BigInt((o.toTinybars ? o.toTinybars() : o).toString());
}

export class CommittedDestinationPolicy extends AbstractPolicy {
  name = "Bunker committed-destination policy";
  description = "Only committed exits or allow-listed payees may receive funds; amounts are capped; blocks before the transaction is built.";
  relevantTools = TRANSFER_TOOLS;
  constructor(private o: KitPolicyOpts) { super(); }

  protected async shouldBlockPostParamsNormalization(params: PostParamsNormalizationParams, method: string): Promise<boolean> {
    if (!this.relevantTools.includes(method)) return false;
    const n = params.normalisedParams as { hbarTransfers?: { accountId: unknown; amount: unknown }[]; tokenTransfers?: { accountId: unknown; amount: unknown }[]; recipients?: { accountId: unknown }[] };
    const credits: { to: string; amount: bigint; cap: bigint }[] = [];
    for (const t of n.hbarTransfers ?? []) { const a = toBig(t.amount); if (a > 0n) credits.push({ to: String(t.accountId), amount: a, cap: this.o.capTinybar }); }
    for (const t of n.tokenTransfers ?? []) { const a = toBig(t.amount); if (a > 0n) credits.push({ to: String(t.accountId), amount: a, cap: this.o.capToken }); }
    for (const r of n.recipients ?? []) credits.push({ to: String(r.accountId), amount: 0n, cap: this.o.capToken });
    if (!credits.length && !method.includes("erc")) await this.refuse("no_recognised_credit", `${method}: cannot see a destination, refusing`, method);
    for (const c of credits) {
      if (!this.o.allowed.has(c.to)) await this.refuse("destination_not_committed", `${c.to} is not a committed exit or allow-listed payee`, method);
      if (c.amount > c.cap) await this.refuse("per_transfer_cap", `${c.amount} > cap ${c.cap}`, method);
    }
    return false;
  }
  protected async shouldBlockPreToolExecution(_p: unknown, method: string): Promise<boolean> {
    // ERC-20/721 transfers carry an EVM address we cannot map to a committed exit here: refuse outright.
    if (method === "transfer_erc20_tool" || method === "transfer_erc721_tool") await this.refuse("evm_transfer_not_allowed", `${method} is not available to agents`, method);
    return false;
  }
  private async refuse(rule: string, detail: string, tool: string): Promise<never> {
    await this.o.onRefuse?.(rule, detail, tool);
    throw new Error(`[bunker-policy:${rule}] ${detail}`);
  }
}
