# Docs

Numbered in reading order. Each folder has a README that lists what it holds.

| Folder | Question it answers |
|---|---|
| [`OVERVIEW.md`](OVERVIEW.md) | What is Bunker, in plain words? (start here) |
| [`01-product/`](01-product/) | What are we building, and what must it prove? |
| [`02-architecture/`](02-architecture/) | How does it work? |
| [`03-design/`](03-design/) | How does it look? |
| [`04-build/`](04-build/) | In what order is it built, and where are we now? |
| [`../sponsors/`](../sponsors/) | (repo root) How does each partner fit, end to end? |
| [`06-proofs/`](06-proofs/) | Where is the on-chain evidence for each claim? |
| [`07-submission/`](07-submission/) | What do the judges get: video, form text, AI disclosure? |
| [`assets/`](assets/) | Images used by the README |
| `state.json` | Current phase and next sub-phase (read by agents first) |

## Planning artefacts (spec files, prompts, decisions)
The spec-driven plan behind the build, in reading order:

| Artefact | Where |
|---|---|
| Product, scenarios, sponsor matrix | [`01-product/`](01-product/) |
| Design kernel and system architecture, diagrams | [`02-architecture/`](02-architecture/) |
| Design system, components, README visuals | [`03-design/`](03-design/) |
| Build plan, agent prompt, lane notes, decisions, open questions, build log, security pass | [`04-build/`](04-build/) ([BUILD-PLAN](04-build/BUILD-PLAN.md), [BUILD-PROMPT](04-build/BUILD-PROMPT.md), [DECISIONS](04-build/DECISIONS.md), [BUILD-LOG](04-build/BUILD-LOG.md), [SECURITY-PASS](04-build/SECURITY-PASS.md)) |

The raw prompt log is written by a local hook and is gitignored, so it is not exported. BUILD-PROMPT and the lane notes stand in for it. AI use: [`07-submission/AI_USAGE.md`](07-submission/AI_USAGE.md).

The same content is published for readers at `/docs` in the live app.
