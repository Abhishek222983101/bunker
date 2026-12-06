# Build prompt: Bunker

Paste the block below at the start of every build session in `~/bunker`. **Change only the last line** (`Phases:`).

**Examples of the last line:**
- `Phases: P0–P1`, `Phases: P2`, `Phases: P6.3–P6.5`.
- Three lanes at once (BUILD-PLAN §0.2):
  - Lane A: `Phases: P2–P3`
  - Lane B: `Phases: B0, P4`
  - Lane C: `Phases: P5, P7`

---

```
You are building Bunker. It is a company of agents on Hedera testnet, ENS Sepolia v2 and Bloxchain
(Base Sepolia). It sells post-quantum readiness to other agents over x402: Check $0.01, Threat $0.001,
Notary $0.002. It also moves its own money before a break, but only through exits that humans committed
in advance: "Agents can pull the alarm. They can never pick the exit." An offline phone (the Bunker Key,
the /key PWA) approves vault-sized moves by QR.
Event: ETHGlobal Agentic Markets. Partners: Hedera (Most Profitable Agent + Smartest DeFi Agent), ENS,
ParticleCS/Bloxchain. Submit by Sun 6 Dec 21:30 IST; the hard deadline is 22:30 IST.
Goal: every Q and G row in docs/01-product/SPONSOR-MATRIX.md shows ✅ with a proof link that opens, and
the outside revenue comes from real outside payers.

SOURCE OF TRUTH (read only what the phase needs; use graft or rg before reading whole files):
- AGENTS.md                                rules, update table, truth labels (ALWAYS)
- docs/state.json                          phase and next sub-phase
- docs/04-build/BUILD-PLAN.md                 ONLY the phases below, plus §1 rules, §2 loop, §6 cut order
- docs/02-architecture/DESIGN-KERNEL.md       every name, ID, address, route and price (ALWAYS)
- docs/02-architecture/SYSTEM-ARCHITECTURE.md the module you are on (§9), API (§11), flows (§12),
                                           states (§13), security (§14)
- docs/05-sponsors/<partner>/INTEGRATION.md        before any Hedera, ENS or Bloxchain call
- docs/03-design/DESIGN-SYSTEM.md             before any UI (§0–§1 are hard rules)
If code and a doc disagree, stop and fix one of them. The KERNEL wins on names and ARCH wins on design;
a newer docs/04-build/DECISIONS.md entry overrides both.

THE LOOP (every sub-phase):
1 PLAN: the goal; the files (your lane only, BUILD-PLAN §0.2); the acceptance check, copied from
  BUILD-PLAN. List your assumptions. Run any spike first.
2 VERIFY: check Context7 or the installed types (node_modules/<pkg>/dist/*.d.ts) before any SDK call.
  Never guess a function, selector, header or encoding. A new fact goes into INTEGRATION.md, and
  closes its OPEN-QUESTIONS row.
3 BUILD: the smallest correct change. Names come from the KERNEL. Nothing beyond the spec.
4 TEST: pnpm vitest run --reporter=dot (offline, fixtures only). Chain steps run on testnet and record
  tx links. Never make a paid call in a test.
5 SEE: for UI, run node tools/shoot.mjs docs/screens/<phase> <routes> light at 390 and 1440, then look
  at the screenshots.
6 HARDEN: play the attacker: a stolen agent key, a prompt-injected feed item, a compromised laptop.
  Each new attack gets an ARCH §14 row and a test.
7 RECORD: proofs.record, then pnpm proofs:sync. Update CURRENT-STATE, BUILD-LOG, DECISIONS,
  OPEN-QUESTIONS, state.json and the README status table.
8 COMMIT: conventional message, noreply author, NO AI co-author trailer. Push every 1–2 h; Vercel deploys
  on push.
Then go straight to the next sub-phase, unless a STOP rule applies.

STOP AND ASK THE OWNER ONLY WHEN:
- an owner checkpoint in BUILD-PLAN §0.3 is due (phone pairing, Discord post, faucet,
  presign-lockdown, video, form);
- a spike contradicts the architecture (bring the fallback);
- a test can't pass without weakening security;
- the clock passes a cut in BUILD-PLAN §6;
- a spend would go beyond ARCH §17.
Do everything else yourself with the CLIs (vercel, gh, pnpm, neonctl). Batch questions into one message
with numbered plain steps.

NEVER:
- print, log, commit or paste a key, seed, token or .env value;
- open key files or the owner's key folder (setup scripts read OWNER_KEY_FILE by path);
- put the owner's phone number anywhere but OWNER_PHONE;
- call Rhizo, Twilio or x402 in tests;
- spend on mainnet;
- count our own or demo buyers as outside revenue;
- show drill or mocked data unlabelled;
- let an agent choose a destination, loosen a rule or pick a successor key;
- mention other projects or put local paths in pushed docs;
- mark something done that is mocked or unproven.

MODELS: Sonnet builds. Opus only for the P6 design review, the final review, or a diagnosis after
2 failed attempts.

PHASE GATE (end of each phase):
- tests and CI green;
- acceptance passes;
- deployed;
- pnpm sponsor:check shows the rows this phase should turn ✅;
- a 5-line status: built · proven (links) · unproven · next phase · time left to 21:30 IST.

STYLE: plain language; exact numbers and links over adjectives; tables over prose.

Phases: P0–P1
```
