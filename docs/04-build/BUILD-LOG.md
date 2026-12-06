# Build log

Newest entry first. Add one entry per sub-phase, or every 1–2 hours. Times are IST.

## Entry template
```
## <D Mon HH:MM IST>: <one-line summary>
- Phase / sub-phase:
- Built:
- Proof (links, tx IDs, screenshots):
- Broken or mocked:
- Decisions (IDs from docs/04-build/DECISIONS.md):
- AI role (drafted / assisted / none) and the files touched:
- Next:
```

## 6 Dec 11:15 IST: P1 Hedera foundation done (accounts, topics, doctor, schedule spike OK)
- Phase / sub-phase: P1.1–P1.7 (+ P2.1 core started: envelopes)
- Built: typed mirror client (zod, paging, backoff); AES-256-GCM key store with crash-safe reconciliation; 4 ECDSA agent accounts seeded once from owner sources; 5 HCS topics (submit key = poster, admin = guard); `pnpm doctor` all green; `/api/data/fleet`; proof recording (`scripts/lib/proofs.ts`, `pnpm proofs:sync` → PROOFS.md + ADDRESSES.md)
- Proof: desk 0.0.11757048 · watch 0.0.11757052 · cfo 0.0.11757056 · guard 0.0.11757057; topics threat 0.0.11757064 · reports 0.0.11757068 · decisions 0.0.11757070 · books 0.0.11757073 · ceremony 0.0.11757074; spike schedule 0.0.11757098 (pending → executed by guard), payer-rule schedule 0.0.11757101. All in docs/06-proofs/ADDRESSES.md
- Broken or mocked: none. First spike run failed (noble curves v1 Signature object) → fixed by D36
- Decisions: D35 (exit ScheduleCreate paid by desk), D36 (shared ECDSA signer), D37 (no runtime export)
- Tests: core 9 ✓, hedera 13 ✓ (offline fixtures)
- Next: P2 revenue

## 6 Dec 10:15 IST: P0 bootstrap done; live health endpoint, CI green
- Phase / sub-phase: P0.1–P0.8
- Built: six workspace packages + `apps/worker`; Next 16.5.0 app (`/api/health`, strict `/key` CSP placeholder); every dependency installed with `@hiero-ledger/sdk` at exactly 2.90.1 (`pnpm why`); LangGraph 1.7.7 + checkpoint-postgres 1.2.0 + Agent Kit 4.2.0 / langchain toolkit 2.1.0 for lane E; Neon project `bunker` with 23 tables (ARCH §10's 19 + §25's `agent_runs`, `decision_scores`, `watchlist`, `worker_heartbeats`); `gen-secrets` and `env-push` (names only printed); CI + heartbeat (off) workflows
- Proof: https://bunker-delta-two.vercel.app/api/health returns `{ok:true, commit:d06c0f0}`; GitHub Actions `ci` green
- Broken or mocked: page is a placeholder until P9a
- Decisions: `DATABASE_URL_DIRECT` added (migrations + LangGraph checkpointer need the non-pooled URL); Twilio and `OWNER_PHONE` stay out of Vercel (the alert runs from the worker)
- AI role: drafted (scaffold, schema, scripts)
- Next: owner go → lanes A–E per BUILD-PROMPT

## 6 Dec 09:00 IST: docs complete, scrubbed and committed; P0 next
- Phase / sub-phase: pre-build → P0.1
- Built: PRD (FR-1..FR-39 + verbatim Appendix A), BUILD-PLAN + BUILD-PROMPT, OVERVIEW, DEMO-SCRIPT (3:45), SUBMISSION, OUTREACH, OPEN-QUESTIONS, root README + AGENTS.md, visuals and README SVGs (17 .mmd files render)
- Proof: none on-chain yet
- Broken or mocked: n/a
- Decisions: lockdown pre-sign moved to just before each drill take; DEMO-SCRIPT owns the video timestamps; other projects' names and local paths removed from pushed docs
- AI role: drafted (docs), owner decisions in DECISIONS.md
- Next: P0 bootstrap once the owner answers the needs list

## 6 Dec 08:45 IST: docs set written; build not started
- Phase / sub-phase: pre-build
- Built: nothing yet. The docs set exists: kernel, system architecture, sponsor matrix, scenarios, decisions, proofs scaffold, `llms.txt`, `docs/07-submission/AI_USAGE.md`, `.env.example`.
- Proof: none yet. Every row in `docs/06-proofs/PROOFS.md` is ⏳.
- Broken or mocked: n/a
- Decisions: D16–D25 recorded in `docs/04-build/DECISIONS.md`
- AI role: drafted (docs only)
- Next: owner runs the key-generation and funding steps; then phase P1.
