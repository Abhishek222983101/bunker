CREATE TABLE "agent_keys" (
	"id" serial PRIMARY KEY NOT NULL,
	"agent" text NOT NULL,
	"account_id" text,
	"chain" text NOT NULL,
	"key_type" text NOT NULL,
	"public_key" text NOT NULL,
	"enc_private_key" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "agent_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"agent" text NOT NULL,
	"trigger" text NOT NULL,
	"trigger_ref" text,
	"node" text,
	"status" text NOT NULL,
	"spend_micro_usd" bigint DEFAULT 0 NOT NULL,
	"decision_id" text,
	"error" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "blox_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"vault" text NOT NULL,
	"kind" text NOT NULL,
	"tx_hash" text,
	"status" text NOT NULL,
	"inner_status" text,
	"details" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "calls" (
	"id" serial PRIMARY KEY NOT NULL,
	"to_hash" text NOT NULL,
	"reason" text NOT NULL,
	"status" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ceremonies" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"request" jsonb NOT NULL,
	"request_hash" text NOT NULL,
	"status" text NOT NULL,
	"phone_sig" jsonb,
	"attestation" jsonb,
	"chain_refs" jsonb,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "counterparties" (
	"account" text PRIMARY KEY NOT NULL,
	"class" text NOT NULL,
	"funding_trail" jsonb,
	"label" text,
	"checked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "decision_scores" (
	"id" serial PRIMARY KEY NOT NULL,
	"decision_id" text NOT NULL,
	"agent" text NOT NULL,
	"expected" jsonb,
	"realised" jsonb,
	"score" real NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "decisions" (
	"id" text PRIMARY KEY NOT NULL,
	"agent" text NOT NULL,
	"inputs" jsonb NOT NULL,
	"options" jsonb NOT NULL,
	"llm_raw" jsonb,
	"choice" jsonb NOT NULL,
	"policy" jsonb NOT NULL,
	"rule_version" text NOT NULL,
	"prompt_sha256" text,
	"txs" jsonb,
	"envelope" jsonb,
	"hcs_seq" bigint,
	"drill" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fleet_names" (
	"name" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"resolver" text,
	"status" text NOT NULL,
	"records" jsonb,
	"last_outside_payment_at" timestamp with time zone,
	"txs" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kv" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ledger_lines" (
	"id" serial PRIMARY KEY NOT NULL,
	"account" text NOT NULL,
	"tx_id" text NOT NULL,
	"consensus_ts" text NOT NULL,
	"category" text NOT NULL,
	"direction" text NOT NULL,
	"asset" text NOT NULL,
	"amount" bigint NOT NULL,
	"usd" numeric(18, 6),
	"counterparty" text,
	"counterparty_class" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" serial PRIMARY KEY NOT NULL,
	"route" text NOT NULL,
	"payer" text NOT NULL,
	"pay_to" text NOT NULL,
	"asset" text NOT NULL,
	"amount" bigint NOT NULL,
	"payment_tx_id" text NOT NULL,
	"status" text NOT NULL,
	"response_ref" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_payment_tx_id_unique" UNIQUE("payment_tx_id")
);
--> statement-breakpoint
CREATE TABLE "payments_out" (
	"id" serial PRIMARY KEY NOT NULL,
	"agent" text NOT NULL,
	"seller_url" text NOT NULL,
	"amount" bigint NOT NULL,
	"asset" text NOT NULL,
	"tx_id" text,
	"purpose" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pq_keys" (
	"id" serial PRIMARY KEY NOT NULL,
	"agent" text NOT NULL,
	"generation" integer NOT NULL,
	"pk_mldsa" text NOT NULL,
	"pk_slh" text NOT NULL,
	"enc_sk_mldsa" text NOT NULL,
	"enc_sk_slh" text NOT NULL,
	"key_id" text NOT NULL,
	"committed_as_next_at" timestamp with time zone,
	"revealed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pq_keys_key_id_unique" UNIQUE("key_id")
);
--> statement-breakpoint
CREATE TABLE "proofs" (
	"row_id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"chain" text,
	"kind" text,
	"verified_at" timestamp with time zone,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" text NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rate_limits_key_window_start_pk" PRIMARY KEY("key","window_start")
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"target" text NOT NULL,
	"target_kind" text NOT NULL,
	"grade" text,
	"body" jsonb NOT NULL,
	"payload_sha384" text NOT NULL,
	"envelope" jsonb,
	"slh_status" text,
	"hcs_seq" bigint,
	"payment_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "schedules" (
	"schedule_id" text PRIMARY KEY NOT NULL,
	"purpose" text NOT NULL,
	"memo" text,
	"inner" jsonb NOT NULL,
	"status" text NOT NULL,
	"created_tx" text,
	"executed_tx" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "threat_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"url" text NOT NULL,
	"url_hash" text NOT NULL,
	"title" text NOT NULL,
	"published_at" timestamp with time zone,
	"family" text,
	"relevance" real,
	"severity" real,
	"summary" text,
	"llm_payment_tx" text,
	"drill" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "threat_items_url_hash_unique" UNIQUE("url_hash")
);
--> statement-breakpoint
CREATE TABLE "threat_levels" (
	"id" serial PRIMARY KEY NOT NULL,
	"level" integer NOT NULL,
	"score" real NOT NULL,
	"terms" jsonb NOT NULL,
	"reasons" jsonb NOT NULL,
	"drill" boolean DEFAULT false NOT NULL,
	"envelope" jsonb,
	"hcs_seq" bigint,
	"ens_tx" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ticks" (
	"id" serial PRIMARY KEY NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"steps" jsonb,
	"error" text,
	"lease_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "watchlist" (
	"id" serial PRIMARY KEY NOT NULL,
	"account" text NOT NULL,
	"payer" text NOT NULL,
	"payment_id" integer,
	"ens_name" text,
	"last_grade" text,
	"last_alert_at" timestamp with time zone,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "worker_heartbeats" (
	"id" serial PRIMARY KEY NOT NULL,
	"worker" text NOT NULL,
	"commit" text,
	"cursors" jsonb,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "agent_runs" ADD CONSTRAINT "agent_runs_decision_id_decisions_id_fk" FOREIGN KEY ("decision_id") REFERENCES "public"."decisions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "decision_scores" ADD CONSTRAINT "decision_scores_decision_id_decisions_id_fk" FOREIGN KEY ("decision_id") REFERENCES "public"."decisions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "watchlist" ADD CONSTRAINT "watchlist_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "agent_keys_agent_chain_version" ON "agent_keys" USING btree ("agent","chain","version");--> statement-breakpoint
CREATE INDEX "agent_runs_agent_started" ON "agent_runs" USING btree ("agent","started_at");--> statement-breakpoint
CREATE INDEX "decisions_agent_created" ON "decisions" USING btree ("agent","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "ledger_lines_tx_account_asset" ON "ledger_lines" USING btree ("tx_id","account","asset");--> statement-breakpoint
CREATE UNIQUE INDEX "pq_keys_agent_generation" ON "pq_keys" USING btree ("agent","generation");--> statement-breakpoint
CREATE INDEX "watchlist_expires" ON "watchlist" USING btree ("expires_at");