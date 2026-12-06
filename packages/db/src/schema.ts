// Bunker data model: ARCH §10 (19 tables) + §25 agent runtime (4 tables).
// Money is bigint in the smallest unit (tinybars 1e8, USDC 1e6). Every table has created_at.
import {
  pgTable, text, integer, bigint, boolean, jsonb, real, numeric, timestamp, serial, uniqueIndex, index, primaryKey,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const ts = (name: string) => timestamp(name, { withTimezone: true });
const money = (name: string) => bigint(name, { mode: "bigint" });

export const agentKeys = pgTable("agent_keys", {
  id: serial("id").primaryKey(),
  agent: text("agent").notNull(),
  accountId: text("account_id"),
  chain: text("chain", { enum: ["hedera", "base", "sepolia"] }).notNull(),
  keyType: text("key_type").notNull(),
  publicKey: text("public_key").notNull(),
  encPrivateKey: text("enc_private_key").notNull(), // AES-256-GCM iv‖ct‖tag, base64
  version: integer("version").notNull().default(1),
  status: text("status", { enum: ["pending", "active", "retired", "failed"] }).notNull().default("pending"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("agent_keys_agent_chain_version").on(t.agent, t.chain, t.version)]);

export const pqKeys = pgTable("pq_keys", {
  id: serial("id").primaryKey(),
  agent: text("agent").notNull(),
  generation: integer("generation").notNull(),
  pkMldsa: text("pk_mldsa").notNull(),
  pkSlh: text("pk_slh").notNull(),
  encSkMldsa: text("enc_sk_mldsa").notNull(),
  encSkSlh: text("enc_sk_slh").notNull(),
  keyId: text("key_id").notNull().unique(),
  committedAsNextAt: ts("committed_as_next_at"),
  revealedAt: ts("revealed_at"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("pq_keys_agent_generation").on(t.agent, t.generation)]);

export const threatItems = pgTable("threat_items", {
  id: serial("id").primaryKey(),
  source: text("source").notNull(),
  url: text("url").notNull(),
  urlHash: text("url_hash").notNull().unique(),
  title: text("title").notNull(), // untrusted, stored escaped
  publishedAt: ts("published_at"),
  family: text("family"),
  relevance: real("relevance"),
  severity: real("severity"),
  summary: text("summary"),
  llmPaymentTx: text("llm_payment_tx"),
  drill: boolean("drill").notNull().default(false),
  createdAt: createdAt(),
});

export const threatLevels = pgTable("threat_levels", {
  id: serial("id").primaryKey(),
  level: integer("level").notNull(), // 0..3
  score: real("score").notNull(),
  terms: jsonb("terms").notNull(),
  reasons: jsonb("reasons").notNull(),
  drill: boolean("drill").notNull().default(false),
  envelope: jsonb("envelope"),
  hcsSeq: bigint("hcs_seq", { mode: "number" }),
  ensTx: text("ens_tx"),
  createdAt: createdAt(),
});

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  route: text("route").notNull(),
  payer: text("payer").notNull(),
  payTo: text("pay_to").notNull(),
  asset: text("asset").notNull(),
  amount: money("amount").notNull(),
  paymentTxId: text("payment_tx_id").notNull().unique(), // idempotency for x402 retries
  status: text("status", { enum: ["verified", "settled", "failed"] }).notNull(),
  responseRef: text("response_ref"),
  createdAt: createdAt(),
});

export const paymentsOut = pgTable("payments_out", {
  id: serial("id").primaryKey(),
  agent: text("agent").notNull(),
  sellerUrl: text("seller_url").notNull(),
  payTo: text("pay_to"),
  amount: money("amount").notNull(),
  asset: text("asset").notNull(),
  txId: text("tx_id"),
  purpose: text("purpose", { enum: ["inference", "data"] }).notNull(),
  createdAt: createdAt(),
});

export const reports = pgTable("reports", {
  id: text("id").primaryKey(), // ulid
  kind: text("kind", { enum: ["check", "notary"] }).notNull(),
  target: text("target").notNull(),
  targetKind: text("target_kind").notNull(),
  grade: text("grade"),
  body: jsonb("body").notNull(),
  payloadSha384: text("payload_sha384").notNull(),
  envelope: jsonb("envelope"),
  slhStatus: text("slh_status"),
  hcsSeq: bigint("hcs_seq", { mode: "number" }),
  paymentId: integer("payment_id").references(() => payments.id),
  createdAt: createdAt(),
});

export const decisions = pgTable("decisions", {
  id: text("id").primaryKey(),
  agent: text("agent").notNull(),
  inputs: jsonb("inputs").notNull(),
  options: jsonb("options").notNull(),
  llmRaw: jsonb("llm_raw"),
  choice: jsonb("choice").notNull(),
  policy: jsonb("policy").notNull(),
  ruleVersion: text("rule_version").notNull(),
  promptSha256: text("prompt_sha256"),
  txs: jsonb("txs"),
  envelope: jsonb("envelope"),
  hcsSeq: bigint("hcs_seq", { mode: "number" }),
  drill: boolean("drill").notNull().default(false),
  createdAt: createdAt(),
}, (t) => [index("decisions_agent_created").on(t.agent, t.createdAt)]);

export const ledgerLines = pgTable("ledger_lines", {
  id: serial("id").primaryKey(),
  account: text("account").notNull(),
  txId: text("tx_id").notNull(),
  consensusTs: text("consensus_ts").notNull(),
  category: text("category").notNull(),
  direction: text("direction", { enum: ["in", "out"] }).notNull(),
  asset: text("asset").notNull(),
  amount: money("amount").notNull(),
  usd: numeric("usd", { precision: 18, scale: 6 }),
  counterparty: text("counterparty"),
  counterpartyClass: text("counterparty_class"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("ledger_lines_tx_account_asset").on(t.txId, t.account, t.asset)]);

export const counterparties = pgTable("counterparties", {
  account: text("account").primaryKey(),
  class: text("class", { enum: ["outside", "ours", "facilitator", "protocol"] }).notNull(),
  fundingTrail: jsonb("funding_trail"),
  label: text("label"),
  checkedAt: ts("checked_at"),
  createdAt: createdAt(),
});

export const ceremonies = pgTable("ceremonies", {
  id: text("id").primaryKey(),
  kind: text("kind").notNull(),
  request: jsonb("request").notNull(),
  requestHash: text("request_hash").notNull(),
  status: text("status").notNull(),
  phoneSig: jsonb("phone_sig"),
  attestation: jsonb("attestation"),
  chainRefs: jsonb("chain_refs"),
  expiresAt: ts("expires_at"),
  createdAt: createdAt(),
});

export const schedules = pgTable("schedules", {
  scheduleId: text("schedule_id").primaryKey(),
  purpose: text("purpose", { enum: ["exit", "proposal"] }).notNull(),
  memo: text("memo"),
  inner: jsonb("inner").notNull(),
  status: text("status").notNull(),
  createdTx: text("created_tx"),
  executedTx: text("executed_tx"),
  createdAt: createdAt(),
});

export const fleetNames = pgTable("fleet_names", {
  name: text("name").primaryKey(),
  label: text("label").notNull(),
  resolver: text("resolver"),
  status: text("status").notNull(),
  records: jsonb("records"),
  lastOutsidePaymentAt: ts("last_outside_payment_at"),
  txs: jsonb("txs"),
  createdAt: createdAt(),
});

export const bloxEvents = pgTable("blox_events", {
  id: serial("id").primaryKey(),
  vault: text("vault").notNull(),
  kind: text("kind").notNull(),
  txHash: text("tx_hash"),
  status: text("status").notNull(),
  innerStatus: text("inner_status"),
  details: jsonb("details"),
  createdAt: createdAt(),
});

export const proofs = pgTable("proofs", {
  rowId: text("row_id").primaryKey(), // e.g. MPA-Q1
  title: text("title").notNull(),
  url: text("url").notNull(),
  chain: text("chain"),
  kind: text("kind"),
  verifiedAt: ts("verified_at"),
  notes: text("notes"),
  createdAt: createdAt(),
});

export const calls = pgTable("calls", {
  id: serial("id").primaryKey(),
  toHash: text("to_hash").notNull(), // never the number itself
  reason: text("reason").notNull(),
  status: text("status").notNull(),
  createdAt: createdAt(),
});

export const ticks = pgTable("ticks", {
  id: serial("id").primaryKey(),
  startedAt: ts("started_at").notNull().defaultNow(),
  finishedAt: ts("finished_at"),
  steps: jsonb("steps"),
  error: text("error"),
  leaseUntil: ts("lease_until"),
  createdAt: createdAt(),
});

export const rateLimits = pgTable("rate_limits", {
  key: text("key").notNull(),
  windowStart: ts("window_start").notNull(),
  count: integer("count").notNull().default(0),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.key, t.windowStart] })]);

export const kv = pgTable("kv", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  createdAt: createdAt(),
});

// ---- ARCH §25: agent runtime v2 (LangGraph checkpoint tables are created by PostgresSaver.setup()) ----

export const agentRuns = pgTable("agent_runs", {
  id: text("id").primaryKey(), // ulid; also the LangGraph thread_id
  agent: text("agent").notNull(),
  trigger: text("trigger").notNull(), // event kind that woke the agent
  triggerRef: text("trigger_ref"),
  node: text("node"), // current graph node, lit on /agents
  status: text("status", { enum: ["running", "interrupted", "done", "failed"] }).notNull(),
  spendMicroUsd: bigint("spend_micro_usd", { mode: "bigint" }).notNull().default(sql`0`),
  decisionId: text("decision_id").references(() => decisions.id),
  error: text("error"),
  startedAt: ts("started_at").notNull().defaultNow(),
  finishedAt: ts("finished_at"),
  createdAt: createdAt(),
}, (t) => [index("agent_runs_agent_started").on(t.agent, t.startedAt)]);

export const decisionScores = pgTable("decision_scores", {
  id: serial("id").primaryKey(),
  decisionId: text("decision_id").notNull().references(() => decisions.id),
  agent: text("agent").notNull(),
  expected: jsonb("expected"),
  realised: jsonb("realised"),
  score: real("score").notNull(), // -1..1
  note: text("note"),
  createdAt: createdAt(),
});

export const watchlist = pgTable("watchlist", {
  id: serial("id").primaryKey(),
  account: text("account").notNull(),
  payer: text("payer").notNull(),
  paymentId: integer("payment_id").references(() => payments.id),
  ensName: text("ens_name"),
  lastGrade: text("last_grade"),
  lastAlertAt: ts("last_alert_at"),
  expiresAt: ts("expires_at").notNull(),
  createdAt: createdAt(),
}, (t) => [index("watchlist_expires").on(t.expiresAt)]);

export const workerHeartbeats = pgTable("worker_heartbeats", {
  id: serial("id").primaryKey(),
  worker: text("worker").notNull(),
  commit: text("commit"),
  cursors: jsonb("cursors"),
  at: ts("at").notNull().defaultNow(),
  createdAt: createdAt(),
});
