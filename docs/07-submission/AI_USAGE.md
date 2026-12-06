# AI usage

This file is the disclosure required by ETHGlobal (G13). It says where and how AI tools were used in Bunker.

## ETHGlobal rules (verbatim, from `docs/01-product/SPONSOR-MATRIX.md`)
- G13: "Clearly document in your submission where and how AI tools were used … which parts of the code, specific files, or assets were generated or assisted by AI." · "AI tools should be used to assist your development process, not to create the entire project."
- G14: "If you use one [a spec-driven workflow], you must include all spec files, prompts, and planning artifacts in your submission repository."

## Tools
| Tool | Used for | Notes |
|---|---|---|
| Claude Code with Opus 5.5 | Architecture, design docs, scenarios, planning | To be confirmed per phase |
| Claude Code with Sonnet 5 | Most of the code | To be confirmed per phase |
| 21st.dev components | UI building blocks, re-themed to our tokens | Each component and author is listed in `docs/03-design/COMPONENTS.md` |

## Roles
| Role | Meaning |
|---|---|
| drafted | An AI wrote the first version. The owner reviewed it and changed it where needed |
| assisted | The owner wrote it. An AI suggested, reviewed or fixed parts |
| none | No AI involved |

## Per area
Rows for code that is not built yet read "to fill per phase". Each phase's BUILD-LOG entry records the AI role for the files it touches.

| Area / file | AI role | Human decisions |
|---|---|---|
| `docs/02-architecture/DESIGN-KERNEL.md`, `SYSTEM-ARCHITECTURE.md`, `diagrams/` | drafted | Direction, partners, the pre-committed-exit rule, the offline phone, scope cuts (`docs/04-build/DECISIONS.md`) |
| `docs/01-product/SPONSOR-MATRIX.md`, `SCENARIOS.md` | drafted | Which prizes to enter; which rows are owner-only; the mainnet bonus is declined |
| `docs/04-build/DECISIONS.md` | drafted | Every decision is the owner's; the file records them and the reasons |
| `docs/03-design/*` | drafted | Visual direction and the components chosen |
| `docs/README.md`, `docs/04-build/*`, `docs/06-proofs/PROOFS.md`, `docs/06-proofs/proofs.json`, `llms.txt`, `.env.example` | drafted | Names, prices and the proof rule (a row is done only when its link opens) |
| `packages/core` (PQ envelopes, policy, threat, grade) | to fill per phase | Score formula, thresholds, grade points, exit rule |
| `packages/hedera` | to fill per phase | Account and key design, caps, which DeFi actions |
| `packages/ens` | to fill per phase | Which records exist and who may edit them (EAC) |
| `packages/bloxchain` | to fill per phase | Roles, whitelist, what the phone reviews |
| `packages/agents` and prompts | to fill per phase | What each agent may do; guard stays LLM-free |
| `packages/db` | to fill per phase | Tables and retention |
| `apps/web` (routes, pages) | to fill per phase | Pages, prices, copy |
| `apps/web` `/key` (Bunker Key PWA) | to fill per phase | Key custody and what the phone will sign |
| `crates/pqverify` | to fill per phase | Which test vectors count |
| `contracts/` (stretch) | to fill per phase | Whether it ships |
| `scripts/*` | to fill per phase | Which steps the owner runs by hand (keys are never written by an AI) |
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
Prompts, spec files and planning artefacts are in `docs/04-build/`, exported after a privacy scrub. Decisions are in `docs/04-build/DECISIONS.md`.

## Attribution
By the owner's choice, AI attribution is kept out of the app UI and the README credits. This file is the disclosure.
