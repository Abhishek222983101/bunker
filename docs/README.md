# Docs map

One line per file. "Planned" means someone is writing it or it comes in a later phase.

## Root files
| File | What it is | State |
|---|---|---|
| `README.md` | Judge-facing landing page; build-status table updated every phase | exists |
| `AGENTS.md`, `CLAUDE.md` | Agent router and rules | exists |
| `FEEDBACK.md` | Root feedback file (Bloxchain requires this location) | exists |
| `PROOFS.md` | One row per requirement ID, generated from `proofs.json` | exists |
| `proofs.json` | Source for `PROOFS.md` | exists |
| `AI_USAGE.md` | Disclosure of where and how AI was used (G13) | exists |
| `llms.txt` | Agent-readable index of endpoints and docs | exists |
| `.env.example` | Environment variable names only | exists |
| `LICENSE`, `package.json`, `pnpm-workspace.yaml` | Repo basics | exists |

## `docs/architecture/`
| File | What it is |
|---|---|
| `DESIGN-KERNEL.md` | Canonical names, IDs and rules. Wins over other docs until `DECISIONS.md` says otherwise |
| `SYSTEM-ARCHITECTURE.md` | The full design: modules, API, flows, security, config, open questions |
| `diagrams/*.mmd` | Mermaid sources: context, containers, deployment, sequences, states, ER, books flow |

## `docs/product/`
| File | What it is |
|---|---|
| `SPONSOR-MATRIX.md` | Every sponsor and ETHGlobal requirement, with the proof each needs |
| `SCENARIOS.md` | Workflows and scenarios for every actor, with the matrix rows each covers |
| `PRD.md` | Product requirements: FR-1..FR-39, NFRs, scope, acceptance, then Appendix A (sponsor and ETHGlobal texts, verbatim) |

## `docs/design/`
| File | What it is |
|---|---|
| `DESIGN-SYSTEM.md` | Tokens, rules and page specs |
| `COMPONENTS.md` | Component list and sources |
| `README-VISUALS.md` | Plan for the README's visuals |
| `21st-wishlist.txt` | Components to fetch from 21st.dev |

## `docs/build/`
| File | What it is | State |
|---|---|---|
| `BUILD-PLAN.md` | Phases P0–P11 with sub-phases, lanes, difficulty, timeline, cut order | exists |
| `BUILD-PROMPT.md` | The block to paste at the start of every build session (change only the last line) | exists |
| `CURRENT-STATE.md` | Every module and its status | exists |
| `BUILD-LOG.md` | Dated log, newest first | exists |

## `docs/planning/`
| File | What it is | State |
|---|---|---|
| `DECISIONS.md` | D1–D25 with reasons | exists |
| `OPEN-QUESTIONS.md` | Unanswered questions and facts to verify | exists |
| prompts export | Prompts and planning artefacts for G14, after a privacy scrub | planned |

## `docs/submission/`
| File | What it is | State |
|---|---|---|
| `DEMO-SCRIPT.md` | Second-by-second script for the 3:45 video, coverage table, recording checklist, fallbacks | exists |
| `SUBMISSION.md` | Form text, per-partner paragraphs, 16 judge Q&As | exists |
| `OUTREACH.md` | Discord posts the owner sends to find outside buyers | exists |

## `docs/` other
| File | What it is | State |
|---|---|---|
| `OVERVIEW.md` | Plain-words tour: the idea, the rule, each phase and its key code, glossary | exists |
| `assets/` | Animated SVGs for the README (architecture, threat flow, ceremony, divider) | exists |
| `architecture/visuals/` | Diagram-design visuals (.svg + .html): system, pre-committed exits, ceremony, threat to action, money flow | exists |
| `media/` | Video and clips | empty for now |
| `state.json` | Current phase and next sub-phase (read first) | exists |

## `sponsors/`
| File | What it is |
|---|---|
| `sponsors/hedera/README.md`, `INTEGRATION.md`, `FEEDBACK.md` | Hedera overview and proof table, end-to-end integration, feedback |
| `sponsors/ens/README.md`, `INTEGRATION.md`, `FEEDBACK.md` | ENS overview and proof table, integration, feedback |
| `sponsors/ens/DRAFT-ENSIP-PQ-SUCCESSION.md` | Draft ENSIP for post-quantum key succession |
| `sponsors/bloxchain/README.md`, `INTEGRATION.md`, `FEEDBACK.md` | Bloxchain overview and proof table, integration, pointer to root feedback |
