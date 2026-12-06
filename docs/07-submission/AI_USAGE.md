# AI usage

This file is the disclosure required by ETHGlobal (G13). It says where and how AI tools were used in Bunker.

## ETHGlobal rules (verbatim, from `docs/01-product/SPONSOR-MATRIX.md`)
- G13: "Clearly document in your submission where and how AI tools were used … which parts of the code, specific files, or assets were generated or assisted by AI." · "AI tools should be used to assist your development process, not to create the entire project."
- G14: "If you use one [a spec-driven workflow], you must include all spec files, prompts, and planning artifacts in your submission repository."

## Tools
| Tool | Used for | Notes |
|---|---|---|
| Claude Code (Opus-class model) | Architecture, design docs, scenarios, planning, orchestration of the build lanes | Owner directed every phase and approved the decisions |
| Claude Code (Sonnet-class model) | Most of the code and tests, written by parallel lane agents (CFO, drill, UI, ENS, Bloxchain, ceremony, runtime), then the final hardening and docs pass | Each lane worked only in its own folders and logged what it did in `docs/04-build/lanes/` |
| 21st.dev components | UI building blocks, re-themed to our tokens | Each component and author is listed in `docs/03-design/COMPONENTS.md` |

## Roles
| Role | Meaning |
|---|---|
| drafted | An AI wrote the first version. The owner reviewed it and changed it where needed |
| assisted | The owner wrote it. An AI suggested, reviewed or fixed parts |
| none | No AI involved |

## Per area
The whole build was done with Claude Code agents directed by the owner (6 Dec 2026). The owner chose the idea, partners, rules and scope, ran every step that needs a key, the phone or money, and records the demo. The roles below are by folder; per-phase detail is in `docs/04-build/BUILD-LOG.md` and `docs/04-build/lanes/*.md`. The work was planned in docs first, then built phase by phase and checked against live testnets.

| Area / file | AI role | Human decisions |
|---|---|---|
| `docs/02-architecture/DESIGN-KERNEL.md`, `SYSTEM-ARCHITECTURE.md`, `diagrams/` | drafted | Direction, partners, the pre-committed-exit rule, the offline phone, scope cuts (`docs/04-build/DECISIONS.md`) |
| `docs/01-product/SPONSOR-MATRIX.md`, `SCENARIOS.md` | drafted | Which prizes to enter; which rows are owner-only; the mainnet bonus is declined |
| `docs/04-build/DECISIONS.md` | drafted | Every decision is the owner's; the file records them and the reasons |
| `docs/03-design/*` | drafted | Visual direction and the components chosen |
| `docs/05-sponsors/**`, `docs/04-build/SECURITY-PASS.md`, `docs/07-submission/SUBMISSION.md`, `VIDEO-SCRIPT.md`, `README.md` | drafted | Claims checked against live proofs; the owner reviews the text before submitting |
| `docs/README.md`, `docs/04-build/*`, `docs/06-proofs/PROOFS.md`, `docs/06-proofs/proofs.json`, `llms.txt`, `.env.example` | drafted | Names, prices and the proof rule (a row is done only when its link opens) |
| `packages/core` (PQ envelopes, policy engine, threat score, grade) | drafted | Score formula, thresholds, grade points, exit rule |
| `packages/hedera` (accounts, keys, HCS, schedules, x402, books, DeFi) | drafted | Account and key design, caps, which DeFi actions |
| `packages/ens` (names, records, EAC, fleet, ERC-8004) | drafted | Which records exist and who may edit them (EAC) |
| `packages/bloxchain` (fleet, roles, review, lockdown) | drafted | Roles, whitelist, what the phone reviews |
| `packages/agents` and prompts (watch, desk, cfo, guard, alert) | drafted | What each agent may do; guard stays LLM-free |
| `packages/db` (Drizzle schema, migrations) | drafted | Tables and retention |
| `apps/web` (API routes, site pages, `/docs` content) | drafted. The landing shell was ported from the owner's earlier public project NiryatIQ and its content rewritten (D26). Parts adapted from 21st.dev and shadcn are credited in the README | Pages, prices, copy |
| `apps/worker` (Railway agent runtime) | drafted | Always-on design, which agents wake on which events |
| `apps/web` `/key` (Bunker Key PWA) and `/ceremony` | drafted | Key custody and what the phone will sign |
| `crates/pqverify`, `contracts/` | none | Not built; nothing to disclose |
| `scripts/*` (setup, demo, ops, drill, proofs) | drafted | Which steps the owner runs by hand (keys are never written by an AI) |
| Demo video voice-over | none | The owner narrates in their own voice (G6) |
| Alert audio clip | none | Recorded by the owner (no TTS) |
| Keys, seeds, funding, deploy, submission | none | Owner only |

## Runtime AI use (inside the product)
| Where | What | Limit |
|---|---|---|
| Watch | An LLM, bought over x402, classifies feed items | Output is schema-checked. Item text is treated as data, never as instructions |
| CFO | An LLM fills a fixed decision schema | It cannot name an address. Policy rules can veto or clip it |
| Check | An LLM writes a plain-words summary | Optional. The grade comes from rules |
| Guard | No LLM | Deliberately LLM-free |

## Planning artefacts (G14)
The spec-driven plan is in the repo: product (`docs/01-product/`), architecture (`docs/02-architecture/`), design (`docs/03-design/`), the build plan, the agent prompt (`docs/04-build/BUILD-PROMPT.md`), lane notes, decisions and the build log (`docs/04-build/`). Index: [`docs/README.md`](../README.md). The raw prompt log (`PROMPT-LOG.md`) is written by a local hook and is gitignored, so it is not exported; BUILD-PROMPT and the lane notes stand in for it.

## Attribution
By the owner's choice, AI attribution is kept out of the app UI and the README credits. This file is the disclosure.
