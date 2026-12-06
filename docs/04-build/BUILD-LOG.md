# Build log

Newest entry first. Add one entry per sub-phase, or every 1–2 hours. Times are IST.


## 6 Dec 17:00 IST: P7 to P10 done, ready for the video
- **P7 CFO:** snapshot, LLM form, policy, SaucerSwap swap (+1 scored), HCS decision records, `/decisions`. Bonzo deposits revert for every caller (upstream, labelled). Notes: `lanes/cfo.md`.
- **P8 drill:** desk rotation in place, level reactions, five-way attacker, alert call, `/drill` page, judge "call me" queue. Rehearsal 34 s. Notes: `lanes/drill.md`.
- **P9 UI:** 15 routes plus `/docs`, screenshots in `docs/screens/p9/`. Notes: `lanes/ui.md`.
- **P10:** security pass (Semgrep, manual sweep, live 401 and CSP checks; one low fix, AES-GCM tag length), proof sweep (39 to 47 of 68; MPA-Q3, MPA-X2 and MPA-H1 re-recorded with real URLs), README rewrite with live books, AI_USAGE filled, SUBMISSION and VIDEO-SCRIPT written. Not run: `supply-chain-risk-auditor`, `security-review`; no `sponsor:check` script; no banner or GIF tools (screenshots used); P11 Rust verifier not built.
- AI role: drafted by Claude Code agents under the owner's direction. Files: `README.md`, `docs/04-build/{SECURITY-PASS,CURRENT-STATE,BUILD-LOG}.md`, `docs/07-submission/*`, `docs/README.md`, `docs/state.json`, `docs/06-proofs/*`, `packages/hedera/src/keys/crypto.ts`.
- Next: owner records the video, fills `<VIDEO_URL>` and `<JUDGE_CODE>`, submits by 21:30.

## 6 Dec 14:00 IST: real-phone ceremony passed
- Owner's phone (offline Bunker Key) signed EXIT-1 with ECDSA + ML-DSA-65 + SLH-DSA; laptop read the 11,279 B animated QR via scrcpy window capture, verified all three, desk paid the ScheduleCreate (D35); guard fired: schedule 0.0.11759370 executed, 1 HBAR vault 0.0.11758134 -> sealed-1 0.0.11758135. HCS ceremony topic msg 8.
- UI fixes: /ceremony font fallback bug (undefined CSS var dropped the whole font list), form overflow, sizes, scrcpy hints; phone screen in brand blue. Operator token rotated (it was pasted in chat).

## 6 Dec 13:30 IST: PE, P4, P5, P6 done (four parallel lanes)
- **P5 Bloxchain:** Bunker + Client vaults on Base Sepolia; allowed, 2 mined rejections, review cancel/approve, lockdown. Lockdown is bound to the owner nonce, not txCounter (D44). Notes: `lanes/bloxchain.md`.
- **P4 ENS:** bunkerdesk.eth + 6 subnames, per-agent resolvers with EAC, mined EAC reverts, ERC-8004 agentIds 501–504 on Hedera, ENSIP-28 consents, spawn/prune/regrow (labelled test customer), HCS-11 profile. `pnpm cold-agent check.bunkerdesk.eth` passes live. Notes: `lanes/ens.md`.
- **P6 ceremony:** 2-of-2 vault (guard + real phone), sealed exits, request QR → phone plain words → hold → animated QR → 3-signature verify → pending schedule → fire. Simulated phone e2e passes on a production build after `serverExternalPackages: ["@hiero-ledger/sdk"]`. REVIEWER moved to the real phone. Real-phone pass pending. Notes: `lanes/ceremony.md`.
- **PE runtime:** Railway worker (4 graphs, 3 s mirror cursor), Agent Kit policy refuses before signing, paid Rhizo in graphs, interrupt/resume (ceremony queues resumes), bought Scoutbook's feed, Watchlist route, leaderboard, break-even ≈ 34 Checks/day, one real price adaptation (Notary $0.002 → $0.0025). Notes: `lanes/runtime.md`.
- **Security:** two helper sessions printed secrets into their own transcripts only (Alchemy RPC URL; Neon DATABASE_URL + KEY_ENCRYPTION_KEY during a failed Railway env push). Not in any file, log or commit. Rotate after the hackathon.
- **Ops:** disk was full (8 KB); cleared regenerable caches. Node 22.23.5.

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

## 6 Dec 12:30 IST: P2 revenue + P3 watch + B0 Bunker Key done, all live on Vercel
- Phase / sub-phase: B0.1–B0.4, P2.1–P2.8 (P2.9 = owner's Discord post), P3.1–P3.5
- Built:
  - **B0** `/key` offline PWA (PIN vault, 24 words, PQ + ECDSA derivation, animated UR pairing QR, strict CSP). Verified in a production build under the real CSP: hydrates, 0 console errors, 0 app network calls
  - **P2** check engine (Hedera token/account, EVM on 3 chains, ENS) with evidence + actions; PQ keys gen 0/1 for 4 agents; `paidRoute()` x402 seller (Check $0.01, Threat $0.001, Notary $0.002); free Check (5/h); policy-guarded buyer; Rhizo inference (paid summary per Check); books v0 with funding-trail classification; discovery (llms.txt, openapi, A2A card, UCP, ERC-8004 file, MCP with 4 tools)
  - **P3** feeds (CISA, NSA, NIST, IACR, arXiv, Polymarket), Rhizo classifier (versioned prompt, untrusted `<item>` blocks, zod + repair, rules floor), scorer + hysteresis, watch-signed HCS publish, `/api/agent/tick` (lease, 202 + `after()`), GitHub heartbeat ON, `/api/drill/level`, `/api/data/{threat,status}`
- Proof: paid Check on prod settled `0.0.7162784@1796535681.266251122`, report verifies ML-DSA + SLH, HCS reports seq 5; Rhizo cost `0.0.7162784@1796535681.032066301`; Bunker Check is listed in the Blocky402 bazaar; HCS threat seq 2 and 3 (L1, score 0.478 incl. Polymarket 7.5%); drill L3 served labelled and expired after 1 min
- Broken or mocked: threat bootstrap row (labelled) superseded by scored rows; 4 Rhizo calls wasted on empty reasoning output (fixed, D42); arXiv flaky (B-18)
- Decisions: D38–D43
- Tests: core 16 ✓, hedera 19 ✓, agents 4 ✓, web 5 ✓; production build ✓
- Next: P2.9 owner post; PE worker; P4+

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
