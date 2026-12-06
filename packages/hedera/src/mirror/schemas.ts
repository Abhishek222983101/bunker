import { z } from "zod";

export const Key = z.object({ _type: z.string(), key: z.string() }).nullable();

export const Account = z.object({
  account: z.string(),
  alias: z.string().nullable().optional(),
  evm_address: z.string().nullable().optional(),
  memo: z.string().optional().default(""),
  key: Key.optional(),
  balance: z.object({
    balance: z.number(),
    timestamp: z.string().nullable().optional(),
    tokens: z.array(z.object({ token_id: z.string(), balance: z.number() })).default([]),
  }),
  max_automatic_token_associations: z.number().optional(),
  created_timestamp: z.string().nullable().optional(),
  deleted: z.boolean().optional(),
});
export type Account = z.infer<typeof Account>;

export const Transfer = z.object({ account: z.string(), amount: z.number(), is_approval: z.boolean().optional() });
export const TokenTransfer = Transfer.extend({ token_id: z.string() });

export const Transaction = z.object({
  transaction_id: z.string(),
  consensus_timestamp: z.string(),
  name: z.string(),
  result: z.string(),
  charged_tx_fee: z.number(),
  memo_base64: z.string().nullable().optional(),
  payer_account_id: z.string().optional(),
  transfers: z.array(Transfer).default([]),
  token_transfers: z.array(TokenTransfer).default([]),
  scheduled: z.boolean().optional(),
  entity_id: z.string().nullable().optional(),
});
export type Transaction = z.infer<typeof Transaction>;

export const Links = z.object({ next: z.string().nullable() }).partial();
export const TransactionsPage = z.object({ transactions: z.array(Transaction), links: Links.optional() });

export const Token = z.object({
  token_id: z.string(),
  name: z.string(),
  symbol: z.string(),
  decimals: z.string(),
  total_supply: z.string().optional(),
  treasury_account_id: z.string().nullable().optional(),
  type: z.string().optional(),
  admin_key: Key.optional(),
  supply_key: Key.optional(),
  freeze_key: Key.optional(),
  wipe_key: Key.optional(),
  kyc_key: Key.optional(),
  pause_key: Key.optional(),
  fee_schedule_key: Key.optional(),
  metadata_key: Key.optional(),
  custom_fees: z.unknown().optional(),
});
export type Token = z.infer<typeof Token>;

export const TopicMessage = z.object({
  consensus_timestamp: z.string(),
  message: z.string(),
  payer_account_id: z.string().optional(),
  sequence_number: z.number(),
  running_hash: z.string().optional(),
  topic_id: z.string(),
});
export type TopicMessage = z.infer<typeof TopicMessage>;
export const TopicMessagesPage = z.object({ messages: z.array(TopicMessage), links: Links.optional() });

export const Topic = z.object({
  topic_id: z.string(),
  memo: z.string().optional().default(""),
  admin_key: Key.optional(),
  submit_key: Key.optional(),
  deleted: z.boolean().optional(),
  created_timestamp: z.string().nullable().optional(),
});
export type Topic = z.infer<typeof Topic>;

export const Schedule = z.object({
  schedule_id: z.string(),
  creator_account_id: z.string().optional(),
  payer_account_id: z.string().optional(),
  memo: z.string().optional().default(""),
  consensus_timestamp: z.string().optional(),
  executed_timestamp: z.string().nullable().optional(),
  expiration_time: z.string().nullable().optional(),
  deleted: z.boolean().optional(),
  wait_for_expiry: z.boolean().optional(),
  signatures: z.array(z.object({ public_key_prefix: z.string(), type: z.string().optional() })).default([]),
});
export type Schedule = z.infer<typeof Schedule>;
