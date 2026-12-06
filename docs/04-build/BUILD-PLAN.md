# Bunker: build plan (phase by phase)

**Version:** 1.0, written 6 Dec 2026 at 08:50 IST.
**Scope:** build day, 09:20 → 21:30 IST. The deadline is 22:30 IST.

**How the documents relate:**
- **This plan** covers *how and in what order* to build.
- **What** we build is in `docs/02-architecture/SYSTEM-ARCHITECTURE.md`.
- **Names and IDs** are in `DESIGN-KERNEL.md`.
- **Requirement IDs** are in `docs/01-product/SPONSOR-MATRIX.md`. Each phase ends by re-checking the rows it touches.

**How to use it:**
1. Find the current phase in `docs/state.json`.
2. Read only that phase's section.
3. Work through its sub-phases in order.
4. After each sub-phase, run the **after-each-step loop** (§2) before moving on.

---

## 0. The day at a glance

<!-- mmd:50-gantt -->
```mermaid
gantt
  title Build day 6 Dec 2026 (IST), four lanes, nothing cut
  dateFormat HH:mm
  axisFormat %H:%M
  section Lane A core
  P0 Bootstrap (done 10:15) :done, a0, 09:45, 30m
  P1 Hedera foundation      :a1, after a0, 60m
  P2 Revenue paid Check     :crit, a2, after a1, 105m
  P6 Ceremony server side   :crit, a6, after a2, 120m
  P8 Guard and drill        :a8, after a6, 75m
  section Lane B identity and key
  B0 Key PWA and QR spike   :b0, 10:30, 45m
  P4 ENS identity           :b4, after b0, 165m
  P6 Key PWA full           :crit, b6, after b4, 120m
  section Lane C governance and DeFi
  P5 Bloxchain fleet        :c5, 10:30, 150m
  P7a DeFi inputs, policy   :c7a, after c5, 30m
  P7b CFO graph on PE.1     :c7, 13:30, 120m
  P11 Rust verifier         :c11, after c7, 60m
  section Lane D UI and docs
  P9a Landing port (NiryatIQ) :d1, 10:30, 90m
  P9b Docs portal and how   :d2, after d1, 120m
  P9c Product pages, stages :d3, after d2, 150m
  section Lane E agents
  PE Agent runtime         :e1, 11:30, 120m
  P3 Watch graph (lane E only) :e2, after e1, 75m
  PE.6 Market + Watchlist  :e3, after e2, 120m
  PE.8 Adaptive economics  :e4, after e3, 45m
  section Everyone
  Integration freeze 16:00 :milestone, fr, 16:00, 0m
  P10 Harden and README     :p10, 18:00, 60m
  Video and submit          :crit, v, 19:00, 150m
```

### 0.1 Difficulty ranking
Difficulty does **not** decide the order: dependencies and revenue do. It tells you where to slow down and test more.

| Rank | Phase | Difficulty (1–5) | Why it is hard | De-risked by |
|---|---|---|---|---|
| 1 | **P6 Bunker Key + ceremony** | 5 | Camera, QR and animated QR; offline PWA under a strict CSP; Hiero SDK running in the browser; signatures across Hedera and Base; tight tx validity windows (180 s) | **P1.6** external-signature spike (server side) and **B0** QR loop spike (client side), both done in the morning |
| 2 | **P2 Revenue** | 4.5 | x402 v2 headers, Blocky402 verify/settle, USDC association, idempotency, Next 16 route handlers with `after()` | Small steps; the first paid call by 12:15; fallbacks listed |
| 3 | P5 Bloxchain | 4 | SDK selector names, meta-tx signing, inner `FAILED` records, the 16M-gas mint | The official docs page is the skeleton; the SDK's `simulationMode` |
| 4 | P4 ENS | 4 | A brand-new ENSv2 deployment, EAC resource encoding, a resolver per agent | Read-back after every write (`hasRoles`, `text`) |
| 5 | P7 CFO + DeFi | 4 | SaucerSwap path encoding, the WHBAR wrap, Bonzo v2 on testnet, liquidity | Quote before swap; tiny amounts; HOLD fallback |
| 6 | P8 Guard + drill | 3.5 | Orchestrates everything above, across 3 chains | Each attack is a separate script; record proofs one by one |
| 7 | P1 Hedera foundation | 3 | KeyLists, hollow accounts, the key manager | Idempotent scripts, mirror reconciliation |
| 8 | P3 Watch | 3 | Feed formats, LLM classification, hysteresis | Fixtures; rules-only fallback |
| 9 | P9 UI | 3 | Surface area | The design system, 21st components, screenshots at 390 and 1440 |
| 10 | P10 Harden + README | 2.5 | Breadth | Checklists |
| 11 | P11 Rust verifier | 2.5 | Crate choice, canonical JSON | Test vectors exported from TS |
| 12 | P0 Bootstrap | 2 | — | — |

### 0.2 Lanes and file ownership (parallel work without collisions)
| Lane | Who | Owns (writes only here) |
|---|---|---|
| **A, core** | Main session | Root `package.json`, `pnpm-lock.yaml`, `apps/web/app/api/**`, `apps/web/app/ceremony/**`, `packages/{core,hedera,db}/**` **except** `packages/hedera/src/{defi,identity}/**`, plus `packages/agents/src/{desk,llm}/**` (not the rest of `packages/agents`), `scripts/setup/hedera-*`, `scripts/demo/*`, `scripts/ops/*`, `.github/**` |
| **B, identity + key** | Subagent (model: sonnet) | `packages/ens/**`, `packages/hedera/src/identity/**`, `scripts/setup/ens-*`, `apps/web/app/key/**` |
| **C, governance + DeFi** | Subagent (model: sonnet) | `packages/bloxchain/**`, `scripts/setup/blox-*`, `scripts/bloxchain/**`, `packages/hedera/src/defi/**`, `packages/agents/src/cfo/**` (the CFO graph starts on the PE.1 template once it is reviewed, ~13:30; before that lane C builds DeFi inputs and policy), `crates/**`, `contracts/**` |
| **D, UI + docs** | Subagent or terminal (Sonnet 5.5) | `apps/web/app/(site)/**`, `apps/web/app/(docs)/**`, `apps/web/content/**`, `apps/web/components/**`, `apps/web/public/**`. Reads data only through `/api/data/*` (fixtures until lane A ships each route) |
| **E, agents** | Terminal (Sonnet 5.5; Opus 5.5 for the PE.1 graph design review) | `apps/worker/**`, and in `packages/agents/src/`: `runtime/`, `watch/`, `market/`. **P3 (watch) belongs to lane E only** |

**`packages/agents/**` is split by folder:** lane E owns `runtime/`, `watch/` and `market/`; lane C owns `cfo/`; lane A owns `desk/` and `llm/`. A folder not listed is lane E's.

**Integration freeze at 16:00.** From 16:00 only fixes land: no new features, no new dependencies, no schema changes. The freeze gives P9 to P11 and the dry run a stable base.

**Rules for running lanes in parallel:**
- **Dependencies are installed once, in P0.3, for every package.** If a lane needs a new dependency, it asks lane A, so only one session ever touches the lockfile.
- **Only the main session commits.** Subagents never run git. The main session commits each finished sub-phase from a lane with `git add <that lane's paths>`, after running the lane's acceptance check itself.
- **Shared types live in `packages/core`, which lane A owns.** A lane that needs a new type writes it in its own package and asks lane A to promote it.

### 0.25 Which Claude model runs what
Prices per million tokens (input/output): Haiku 5.5 $0.10/$0.50 · Sonnet 5.5 $2/$10 · Opus 5.5 $4/$20 · Fable 5.2 $8/$40.

| Phase | Model | Why |
|---|---|---|
| P0, P1, P3, B0, P4, P5, P11 | **Sonnet 5.5** | Well-specified building against docs and SDK types |
| P2 revenue | **Sonnet 5.5**; **Opus 5.5** if x402 verify/settle fails twice | Payment headers and facilitator errors are where guessing costs hours |
| P6 ceremony | **Opus 5.5** (both lanes) | Hardest phase: transaction bytes, three signature schemes, offline PWA, QR transport |
| P7 CFO + DeFi | **Sonnet 5.5** builds; **Opus 5.5** reviews `core/policy` | The policy engine is the safety boundary |
| P8 guard + drill | **Sonnet 5.5** builds; **Opus 5.5** runs the security review of `agents/guard` and `keys/` | Key rotation and exits must be right |
| P9 UI + docs | **Sonnet 5.5**; **Haiku 5.5** subagents for screenshots and content moves | Design work from a written design system |
| P10 | **Opus 5.5** for the final review; **Haiku 5.5** for proof sync, README tables, link checks | Judgment at the end, cheap labour for the rest |
| Any phase | **Fable 5.2** only after Opus fails twice on the same bug | Most capable, and twice Opus's price |

### 0.3 Owner checkpoints (👤)
| Time | What the owner does | Why |
|---|---|---|
| 09:20 | Answer the "needs from you" list (end of this file) | Unblocks P0 |
| 10:10 | Open `/key` on the airplane-mode phone **while online**, add it to the home screen, set a PIN, write down the 24 words, show the pairing QR to the laptop. Then airplane mode | B0 → recovery address for P5, phone key for the P6 vault |
| ~12:15 | Post in Discord: the live URL, the curl, the MCP endpoint (drafts in `docs/07-submission/OUTREACH.md`) | MPA-Q3 outside revenue |
| 13:45 | Get Circle faucet USDC (Base Sepolia) to the owner wallet, if P5 asks for it | Bloxchain float |
| ~16:30 | Rehearse the ceremony on camera | P6 |
| 17:00, then again right before the drill take (~19:30) | Run `pnpm blox:presign-lockdown`. It goes stale after any vault transaction (txCounter), so re-sign before every drill run | P8 lockdown |
| 19:00 | Record the voice-over and video (laptop, own voice) | G3–G8 |
| 21:00 | Fill the Bloxchain form; submit on ETHGlobal (select Hedera, ENS, ParticleCS) | BLX-Q4, G1, G9 |

---

## 1. Rules of the build (apply to every phase)
1. **Definition of done for a sub-phase:**
   - its acceptance commands pass;
   - its "You will see" is visible in the running app or terminal;
   - its proofs are recorded with `proofs.record`;
   - `docs/04-build/CURRENT-STATE.md` is updated.
   - Mocked or skipped parts are labelled as such.
2. **No paid calls in tests.** Rhizo, Twilio and x402 payments use fixtures in `fixtures/`, recorded once on purpose. Tests never touch the network: vitest runs with `--reporter=dot` and network access stubbed.
3. **Secrets:**
   - Keys are generated by scripts straight into encrypted storage (Neon) or `.env`. They are never printed and never pasted into chat.
   - The owner's wallet key is read from `OWNER_KEY_FILE` by path, inside setup scripts only.
4. **Money in code:** `bigint` in the smallest unit (tinybars 1e8, USDC 1e6). Never floats. HBAR over JSON-RPC uses 18-decimal weibars.
5. **Every chain write** goes through a function that returns `{txId, explorerUrl}` and records a `ledger_lines` or `proofs` row.
6. **Labels:**
   - Drill inputs carry `drill: true`.
   - Our own test purchases are made from accounts in the `OURS` list, so the books classify them as "ours".
   - Nothing fake is ever shown unlabelled.
7. **Commits:**
   - Conventional messages (`feat(hedera): …`).
   - Author `Abhishek222983101 <141759667+Abhishek222983101@users.noreply.github.com>`. Never the firm email.
   - No AI trailer (owner rule); AI use is disclosed in `docs/07-submission/AI_USAGE.md`.
   - Push at least every 1–2 hours (D9). Vercel deploys on push.
8. **Library facts:** look up `@hiero-ledger/sdk`, `@x402/*`, viem, ensjs, `@bloxchain/sdk`, Next 16 and mcp-handler in Context7 or their README before writing calls. Never write an API from memory.
9. **Stuck rule:** after 2 failed attempts at the same error, stop. Write the exact error into BUILD-LOG, take the phase's fallback, and move on. A switch to Opus is allowed only for the diagnosis.

## 2. The after-each-step loop (copy this checklist into every sub-phase)
```
[ ] acceptance commands pass (paste the short output into BUILD-LOG)
[ ] "You will see" checked in the browser or terminal
[ ] proofs.record(...) for every on-chain artefact; pnpm proofs:sync
[ ] CURRENT-STATE.md row updated (planned → real / mocked)
[ ] SYSTEM-ARCHITECTURE.md updated if behaviour, API or data changed
[ ] DECISIONS.md line if we reversed or chose something non-obvious
[ ] pnpm sponsor:check: note the rows that turned ✅
[ ] git add <lane paths> && git commit (main session); push if 1–2 h since the last push
```

---

## P0. Bootstrap and hygiene
**Lane:** A. **Time:** 09:20–10:00. **Difficulty:** 2. **Status: done at 10:15.** The live health check is https://bunker-delta-two.vercel.app/api/health `[OBSERVED]`.
**Skills:** `neon:neon-postgres`, `update-config` (permission allow-list), context kit, `graft`.
**Depends on:** the owner's answers to the needs list.

| # | Sub-phase | Technical steps | You will see |
|---|---|---|---|
| P0.1 | Workspace packages | (1) Create `packages/{core,hedera,ens,bloxchain,agents,db}/package.json` (`"name":"@bunker/<x>"`, `"type":"module"`, `"exports":{".":"./src/index.ts"}`). (2) Root `tsconfig.base.json`: `strict`, `noUncheckedIndexedAccess`, `moduleResolution:"bundler"`, `verbatimModuleSyntax`, `target ES2023`. (3) `vitest.workspace.ts`. (4) `tsx` for scripts | `pnpm -r exec tsc --noEmit` passes on empty packages |
| P0.2 | Next app | (1) `pnpm create next-app@16.5.0 apps/web --ts --tailwind --app --eslint --import-alias "@/*" --use-pnpm --no-src-dir`. (2) In `next.config.ts`: `transpilePackages: ['@bunker/core','@bunker/hedera','@bunker/ens','@bunker/bloxchain','@bunker/agents','@bunker/db']`, and `headers()` with a placeholder `/key` CSP. (3) Put the tokens from DESIGN-SYSTEM §2 in `globals.css`. (4) `app/api/health/route.ts` returns `{ok, commit: process.env.VERCEL_GIT_COMMIT_SHA}` | `localhost:3000` shows a token-styled placeholder |
| P0.3 | **All dependencies at once** | Install every package in ARCH §7.2 into its owner package. **Pin `@hiero-ledger/sdk@2.90.1`.** Then `pnpm why @hiero-ledger/sdk` must show exactly one version. Add `@scure/bip39`, `canonicalize`, `fast-xml-parser`, `fast-check`, `jsqr`, `d3-force`, `swr`, `pino` | One lockfile, one SDK version |
| P0.4 | Neon + Drizzle | (1) Create Neon project `bunker` (us-east-1): use the Neon MCP if it is the owner's personal account, else the owner pastes `DATABASE_URL`. (2) Write `packages/db/src/schema.ts` with **all** tables from ARCH §10, then `drizzle-kit generate` and `migrate`. (3) `packages/db/src/client.ts`: `drizzle(neon(DATABASE_URL))` | `\dt` lists 19 tables |
| P0.5 | Local secrets | `scripts/setup/gen-secrets.ts` writes `KEY_ENCRYPTION_KEY`, `CRON_SECRET` and `OPERATOR_TOKEN` (32 random bytes each, base64) **straight into `.env`**. It prints only the names it set. `.env.example` lists every name (ARCH §18) | `grep -c = .env` ≥ 3, nothing printed |
| P0.6 | GitHub + Vercel | (1) `gh repo view Abhishek222983101/bunker` must 404 (if the name is taken, use `bunker-pq`). (2) `gh repo create … --public --source . --push`. (3) `vercel link`, then `scripts/ops/env-push.ts` pushes the `.env` values to Vercel production without echoing them. (4) `git push` deploys | `https://<app>.vercel.app/api/health` → `{ok:true}`; the public repo shows TypeScript in the language bar |
| P0.7 | Agent context (local, gitignored) | (1) `.claude/hooks/{session-start,log-prompt,stop-check}.mjs`, adapted from the context kit: they print `docs/state.json` and point to `AGENTS.md`; log-prompt appends to `docs/04-build/PROMPT-LOG.md`, which is gitignored. (2) Copy the design skills into `.claude/skills/`: frontend-design, charles-*, impeccable, diagram-design. (3) Run `graft build .`. (4) `docs/state.json` = `{phase:"P0", next:"P1.1"}` | A new session prints the state |
| P0.8 | CI | (1) `ci.yml`: pnpm install `--frozen-lockfile`, typecheck, vitest. (2) `heartbeat.yml`: cron `*/10 * * * *` as a **watchdog only** (D27): it checks the worker heartbeat and pages the owner when it is older than 5 min; it can also POST `/api/agent/tick` as a fallback. It is guarded by repo variable `HEARTBEAT == 'on'` | The Actions tab is green |

**Acceptance:**
```
pnpm typecheck && pnpm test                      # pass
curl -s https://<app>/api/health                  # {"ok":true,...}
git ls-files | grep -E '(^|/)\.env$|^\.claude/|graft/'   # prints nothing
```

**Rows advanced:** G11 (new repo today), G12 (history begins), G2 (repo link).
**Fallback:** if Vercel linking stalls, deploy with `vercel --prod` from the CLI and fix Git integration later.

---

## P1. Hedera foundation
**Lane:** A. **Time:** 10:00–11:00. **Difficulty:** 3.
**Skills:** `native-services-js:hedera-token-service`, `native-services-js:hedera-consensus-service`, Context7 (`@hiero-ledger/sdk`), the hiero-cli skill for spot checks.
**Read first:** `docs/05-sponsors/hedera/INTEGRATION.md` (accounts, keys, HCS, schedules).

| # | Sub-phase | Technical steps | You will see |
|---|---|---|---|
| P1.1 | Mirror client | `packages/hedera/src/mirror/`: a typed client with zod for accounts, transactions, tokens, schedules and topic messages; paging by `links.next`; on 429, exponential backoff (250 ms → 4 s, 5 tries). The worker (PE) polls through one multiplexed cursor with the same backoff (the mirror rate limit is undocumented, OPEN-QUESTIONS B-12). Fixtures: record 6 real responses once into `fixtures/mirror/` | `pnpm test hedera` passes offline |
| P1.2 | Key manager | `keys/crypto.ts`: AES-256-GCM (`node:crypto`), `iv(12)‖ct‖tag(16)` as base64. `keys/store.ts`: CRUD on `agent_keys`. `keys/active.ts`: `getActiveKey(agent)` reads the account key from the mirror (cached 60 s) and picks the stored key whose public key matches; it also repairs statuses after a crashed rotation (ARCH §12.7) | Tests: round-trip, a wrong master key fails, reconciliation cases |
| P1.3 | Agent accounts + seed | `scripts/setup/hedera-accounts.ts` (idempotent; looks up existing accounts by memo `bunker:<agent>` before creating):<br>• creates `desk`, `watch`, `cfo` and `guard` as ECDSA accounts with `maxAutomaticTokenAssociations = -1`;<br>• associates USDC `0.0.429274` (x402 revenue) on all four, and USDC `0.0.5449` (DeFi) on `cfo`;<br>• stores the keys encrypted;<br>• writes the public IDs to `.env` and `kv`;<br>• the **seed** goes from the operator in `SEED_SOURCE_ENV_FILE`: desk 50 ℏ, watch 30 ℏ, cfo 150 ℏ, guard 40 ℏ, then USDC from `0.0.11333306`: desk 1, watch 2, cfo 2;<br>• sets `kv.books_open_at` = now (everything earlier is "seed") | HashScan pages for 4 accounts with balances |
| P1.4 | HCS topics | `scripts/setup/hedera-topics.ts`: topics `threat`, `reports`, `decisions`, `books` and `ceremony`, each with memo `bunker:<name>` and `submitKey` = the posting agent's key. `hcs/publish.ts`: `publishEnvelope(topic, envelope)` sends `{t, h, k, u, l?, d?}` in ≤ 1,024 B (one chunk) | 5 topics on HashScan |
| P1.5 | Doctor | `scripts/ops/doctor.ts` prints a table: every account (balance ℏ and USDC, key type, association ✓) and every topic (sequence number) | One command shows the whole Hedera footprint |
| P1.6 | **Spike: external signature on a schedule** (de-risks P6) | `scripts/demo/spike-external-sig.ts`:<br>(1) Make a temporary 2-of-2 KeyList account {guard, tempKey}, funded with 5 ℏ.<br>(2) Build a `ScheduleCreateTransaction` wrapping `Transfer(temp → guard, 1 ℏ)`, `.setNodeAccountIds([one node])`, `.freezeWith(client)`, `bodyBytes` from the getter `tx.signableNodeBodyBytesList` on the frozen tx (entries `{nodeAccountId, transactionId, signableTransactionBodyBytes}`; SDK 2.90.1, `[OBSERVED 6 Dec]`).<br>(3) Sign `keccak256(bodyBytes)` with **@noble/curves** secp256k1, as the phone will.<br>(4) `tx.addSignature(tempPub, sig)`, then sign with guard as payer and execute. Expect the schedule to be **pending**.<br>(5) `ScheduleSign` with guard: expect **executed**.<br>Record both HashScan links.<br>(6) **Long expiry:** also create one schedule with a long expiry (up to 5,356,800 s, 62 days) and read it back from the mirror to confirm testnet accepts it (OPEN-QUESTIONS B-16) | `SPIKE OK` + 2 HashScan links in BUILD-LOG; the expiry read-back |
| P1.7 | Fleet data route | `/api/data/fleet` returns our accounts and topics with explorer links (the UI comes later, from lane B) | JSON in the browser |

**Acceptance:**
```
pnpm tsx scripts/ops/doctor.ts                    # 4 accounts ✓ USDC, 5 topics
pnpm tsx scripts/demo/spike-external-sig.ts       # SPIKE OK, schedule pending → executed
```

**Rows advanced:** MPA-Q1 (own account exists), groundwork for MPA-X3 and SDA-X2/X3.
**Fallback for P1.6:** if `addSignature` rejects an externally made ECDSA signature:
- check the hash convention (Hedera ECDSA signs keccak256 of the body bytes) and the signature encoding (64-byte r‖s, not DER);
- if it still fails, sign on the phone with the SDK's own `PrivateKey.signTransaction` (the SDK is bundled in `/key` anyway).

---

## P2. Revenue: PQ envelopes + paid Check, Threat, Notary + books v0
**Lane:** A. **Time:** 11:00–12:45. **Difficulty:** 4.5.
**Skills:** `native-services-js:x402-payments`, Context7 (`@x402/*`, Next.js 16 route handlers and `after()`), `mattpocock-skills:tdd`.
**Read first:** ARCH §9.1, §9.2 (x402), §12.1; `docs/05-sponsors/hedera/INTEGRATION.md` (x402 sections).

| # | Sub-phase | Technical steps | You will see |
|---|---|---|---|
| P2.1 | PQ envelopes (TDD) | `core/pq/`:<br>• `canonical.ts` (RFC 8785, via `canonicalize`);<br>• `envelope.ts`: `buildEnvelope(kind, payload, keys)` and `verifyEnvelope(env, payload, pubkeys)`; the message is `"bunker/v1/"+kind ‖ 0x00 ‖ sha384`;<br>• `derive.ts`: HKDF labels from ARCH §9.1.<br>Note the noble 0.7.1 argument order: `sign(msg, sk)` and `verify(sig, msg, pk)`.<br>`scripts/setup/pq-keys.ts`: generations 0 and 1 for each agent, stored encrypted in `pq_keys`. `/api/r/keys/[agent]` serves the public keys | Tests: a known answer; tampered payload fails; a report signature fails as a ceremony (domain separation) |
| P2.2 | Check engine | `core/grade/`, the rubric from ARCH §9.1. `agents/desk/check/`:<br>• `parseTarget` (`0.0.N` → account or token, decided by which mirror endpoint answers; `0x…` → EVM; `*.eth` → ENS);<br>• collectors: mirror (key structure, hollow = no key plus an alias, balances, token keys); EVM (viem `getTransactionCount` and `getCode` on Sepolia, Base Sepolia and Hedera JSON-RPC); ENS (`getEnsText` for `pq.*`; full resolution once lane B ships `packages/ens/resolve`);<br>• `findings → grade → actions`.<br>Fixtures: USDC `0.0.429274`, Rhizo payee `0.0.11716689`, our desk, a hollow account, a used EVM address and a fresh EVM address | `pnpm tsx scripts/demo/check-local.ts 0.0.429274` prints grade **F** with "single ED25519 supply key" |
| P2.3 | x402 seller | `hedera/src/x402/seller.ts`:<br>• `x402ResourceServer(new HTTPFacilitatorClient({url: X402_FACILITATOR_URL})).register('hedera:testnet', new ExactHederaScheme())`.<br>• `withPayment(req, cfg, work)`: (a) no payment header → `402` with the requirements; (b) verify; (c) insert into `payments` (unique `payment_tx_id`; a duplicate returns the cached `response_ref`); (d) run `work()`; (e) settle; (f) return `200` with the settle header; (g) in `after()`: HCS anchor and the SLH-DSA countersign.<br>• Check whether `@x402/next` exposes a route-handler wrapper that fits (10-minute time box); otherwise use the core helpers.<br>• Header names come from the `@x402/core` types, never hand-typed | `curl -i /api/x402/check?target=0.0.429274` → `402` with `payTo` = desk and price 10000 (USDC 6 dp) |
| P2.4 | Paid and free routes | `api/x402/check`, `api/x402/threat` (serves the latest `threat_levels` row; seeded once as `bootstrap` and labelled until P3), `api/x402/notary`. `api/free/check` (grade only; `rate_limits` 5/h per sha256(ip+salt)). Every paid route declares `declareDiscoveryExtension` (input schema, output example) | `/api/free/check?target=0.0.429274` → grade F |
| P2.5 | x402 buyer + Rhizo | `hedera/src/x402/buyer.ts`:<br>• `paidFetch(agent)` = `wrapFetchWithPayment(fetch, new x402Client().register('hedera:*', new ExactHederaScheme(signer)).setSpendControls({allowedAssets:[{network:'hedera:testnet', asset:'0.0.429274', maxAmountPerPayment:'20000'}]}))`;<br>• before every call, a daily cap check against `payments_out`, plus a per-payee budget and a per-payee cap (bazaar text and 402 bodies are untrusted input).<br>• all non-Kit spends (x402 buyer, ENS, Bloxchain) go through `assertAllowed()`.<br>`agents/llm/rhizo.ts`: an `openai` client with `fetch: paidFetch('desk')` and `baseURL: RHIZO_BASE_URL + '/v1'`. Check Rhizo's `llms.txt` for the exact path and model names. Every call is stored in `payments_out` | A paid Check includes `summary`; a Rhizo payment appears on HashScan |
| P2.6 | First paid Check (labelled "ours") | `scripts/demo/outside-buyer.ts` (an x402 buyer paying from the labelled demo buyer `0.0.11333306`, which is in `OURS`) buys one Check. Then query `GET https://api.testnet.blocky402.com/discovery/resources` and look for our route (**V4**) | The report JSON, a HashScan settlement link, the bazaar entry |
| P2.7 | Books v0 | `hedera/src/books/sync.ts` (ARCH §9.2.1) plus `counterparties.ts` (funding trail, depth 2). `/api/data/books` returns `{lines[], totals:{outside_revenue, ours_revenue, costs{inference,data,network,defi}, profit, burn_24h, runway_days, topups_after_seed}}` | `/books` (a plain table for now): 1 revenue (ours) row, 1 inference cost row |
| P2.8 | Discovery surface | `/.well-known/ucp`, `/.well-known/agent.json` and `agent-card.json` (A2A), `/.well-known/agent-registration.json` (ERC-8004 file), `/llms.txt` (generated from config and routes), `/openapi.json`. MCP at `/api/mcp/[transport]` with `mcp-handler`: tools `bunker_threat`, `bunker_check_preview`, `bunker_pricing` and `bunker_verify` (free) | `npx @modelcontextprotocol/inspector` lists 4 tools |
| P2.9 | Outreach (👤) | Commit, push and deploy. Then the owner posts `docs/07-submission/OUTREACH.md` text in the Hedera channel and tags the teams listed there.<br>**Targets (outside agents already in the #partner-hedera channel, no names in the docs):** an auditor agent that buys from x402 sellers as a mystery shopper and records on HCS topic `0.0.11708215`, and a retry or double-charge tester agent. Both already buy from x402 sellers and log on HCS, so point them at Bunker first. Add them to the outreach plan next to the teams in `OUTREACH.md` | The post link goes into BUILD-LOG |

**Acceptance:**
```
pnpm test core hedera                                     # envelopes, grade, seller logic
curl -s -o /dev/null -w '%{http_code}' /api/x402/check?target=0.0.429274   # 402
pnpm tsx scripts/demo/outside-buyer.ts                    # 200 + settlement link
curl -s https://api.testnet.blocky402.com/discovery/resources | jq '.. | .resource? // empty' | grep -c <app>   # ≥1 (V4)
```

**Rows advanced:**
- MPA-Q1 (earn and spend), MPA-Q2 (books v0), MPA-H2 (inference), MPA-H4, MPA-H5 (margin per job), MPA-X4 (bazaar + UCP).
- ENS-H6 groundwork (MCP endpoint).
- MPA-Q3 **starts** once the post is out.

**Fallbacks:**

| Failure | Do this |
|---|---|
| Blocky402 verify fails | Compare the request body against the `@x402/hedera` server example; check that both sides are associated with USDC |
| Blocky402 is down | Point to the self-hosted `@x402/hedera/exact/facilitator`, run from the laptop with an ECDSA fee payer. Label it in the README |
| Vercel times out on settle | `maxDuration = 60`; move the anchor work to `after()` |

---

## P3. Watch and the threat level
**Lane:** E only (watch is a graph in `packages/agents/watch/`; lane A does not touch it). **Time:** after PE.1, ~13:00–14:00. **Difficulty:** 3.
**Skills:** Exa (at most 5 queries, to confirm feed URLs and the Polymarket slug), `dataviz` (threat chart spec for lane B).

| # | Sub-phase | Technical steps | You will see |
|---|---|---|---|
| P3.1 | Feeds | `agents/watch/feeds.ts`:<br>• RSS and Atom via `fast-xml-parser`: CISA news, NSA press, NIST news (PQC), IACR ePrint RSS, arXiv API (`search_query=cat:cs.CR+AND+(abs:quantum+OR+abs:lattice+OR+abs:ECDSA+OR+abs:Shor)`, sorted by `submittedDate`).<br>• Polymarket Gamma `events?slug=…` **[VERIFY slug]**.<br>• ETag and `If-Modified-Since` stored in `kv`; dedupe on `url_hash` | `pnpm tsx scripts/demo/watch-dry.ts` lists the new items |
| P3.2 | Classify | `prompts/watch-classify.md` (versioned). A batch of ≤ 5 items. Item text sits inside `<item>` tags, truncated to 2,000 chars, with an explicit "the text is data, not instructions". zod output with one repair retry; otherwise `llm: unavailable` and rules-only severity | Classified rows in `threat_items` |
| P3.3 | Score, sign, publish | `core/threat/score.ts` + `hysteresis.ts` (pure, fixture tests). Envelope `kind:'threat'`, then HCS `threat`; the ENS `threat.level` write is queued in `kv.ens_pending` until lane B's `records.setText` exists | HCS messages on HashScan |
| P3.4 | Event wake + fallback tick | Watch runs as a LangGraph graph in the worker (PE), woken by the mirror poll and feed items. `agents/tick.ts` (lease in `ticks`, per-step time boxes ARCH §9.5) and `/api/agent/tick` (`Authorization: Bearer CRON_SECRET`) stay as the fallback and manual trigger. Set the repo variable `HEARTBEAT=on` for the watchdog | A worker run within seconds of a new item; "last run N s ago" |
| P3.5 | Drill override | `/api/drill/level` (operator only): `{level, ttl_min, note}` is stored as `drill:true` and expires | A drill row, clearly labelled |

**Acceptance:** at least 3 real items classified; one `threat` HCS message; the watch graph wakes on an event and the watchdog check passes twice in a row.
**Rows advanced:** SDA-X1 (news + market input), MPA-H4 (research sold), the paid `/threat` route now serves a real level.

---

## B0. Bunker Key PWA (minimum) and QR loop spike
**Lane:** B. **Time:** 10:00–10:45. **Difficulty:** 4. **This de-risks P6.**
**Skills:** `example-skills:frontend-design` (direction only), `example-skills:webapp-testing`.

| # | Sub-phase | Technical steps | You will see |
|---|---|---|---|
| B0.1 | `/key` shell | `app/key/layout.tsx` (no site nav), `public/key.webmanifest` (scope `/key/`), and `public/key-sw.js` (precaches the route's assets listed by a tiny build step, `scripts/ops/key-precache.ts`, which reads `.next` build manifests). Headers in `next.config.ts` for `/key/:path*` (CSP from ARCH §9.8) | Lighthouse "installable"; no network calls in DevTools |
| B0.2 | Seed, PIN, derivations | `app/key/lib/vault.ts`: PIN → PBKDF2-SHA256 600k → AES-GCM key. The seed is 32 B from `crypto.getRandomValues`, stored in IndexedDB. `@scure/bip39` shows the 24 words. `derive.ts` imports the same HKDF labels as `core/pq/derive.ts` (shared code; lane A owns core and exposes `derive`) | Words shown once; a re-open asks for the PIN |
| B0.3 | Pairing export | Animated QR (bc-ur `UREncoder`, 400 B fragments, 8 fps) of `{v, secp256k1_pub, evm_reviewer, recovery_addr, sealed:[addr1, addr2], mldsa_pk(gen0), slh_pk(gen0), pq_next}` | The phone shows a looping QR |
| B0.4 | Laptop scan spike | `app/ceremony/scan-spike/page.tsx`: webcam via `getUserMedia({video:{width:1280}})`, zxing-wasm `readBarcodes` on frames at 15 fps, `URDecoder` progress; the decoded JSON is shown. Also try `getDisplayMedia` of a scrcpy window (fallback path) | A progress bar to 100% and the decoded pairing JSON |

**Acceptance:** the pairing payload (about 2.1 KB) decodes on the laptop in under 8 s from the real phone. The owner then stores the pairing JSON with `/api/ceremony/pair` (operator; lane A adds a 10-line route at P1 time).
**Fallback:** fragments of 250 B; for scanning, use `BarcodeDetector` in Chrome desktop (unsupported on Linux) or the scrcpy capture.

---

## PE. Agent runtime v2 (Railway + LangGraph + Hedera Agent Kit)
**Lane:** E (owns `packages/agents/src/{runtime,watch,market}/` and `apps/worker/`; lane C owns `cfo/`; lane A owns `desk/` and `llm/`). **Time:** 11:30–17:00. **Difficulty:** 4. **Read first:** ARCH §25. The PE.1 template is reviewed by ~13:30; lane C's CFO graph starts from it then.
**Skills:** `agent-kit-plugin:agent-kit-plugin`, `agent-kit-plugin:agent-kit-policy`, `agent-kit-plugin:agent-kit-hook`, Context7 (LangGraph JS, `@hashgraph/hedera-agent-kit-langchain`).

| # | Sub-phase | Technical steps | You will see |
|---|---|---|---|
| PE.1 | Graph template | One `makeAgentGraph()` in `packages/agents/src/runtime/`: nodes `observe → reason → policy_gate → act → record`, `PostgresSaver` on Neon, one thread per agent. Opus 5.5 reviews the template before the others copy it | A trivial graph runs, stops, resumes from its checkpoint |
| PE.2 | Worker on Railway | `apps/worker` (tsx, no framework): event loop polling the mirror node every 3 s through **one multiplexed cursor with backoff**, routes events to graphs, `/healthz`, heartbeat row. `railway up` from `apps/worker`; env pushed without echo | Worker live; heartbeat on `/status` |
| PE.3 | Tools + policies | Hedera Agent Kit v4 toolkit per agent with only its plugins; a policy (subclass `AbstractPolicy`, override `shouldBlockPostParamsNormalization`, so it blocks before the tx is built) that rejects any transfer not to a committed exit or allow-listed payee and any amount over cap. Kit policies gate only Kit tools, so the x402 buyer, ENS and Bloxchain calls go through the same `assertAllowed()` guard, with a per-payee budget and cap. Tests prove a forbidden transfer is refused before signing | A refused tool call logged with its rule |
| PE.4 | LLM via x402 | `ChatOpenAI` pointed at Rhizo, paying through `paidFetch` (verify the fetch override in 10 min; fallback: our own thin client behind the same interface). Structured output schemas. A hard per-agent daily inference cap (ARCH §17) so event-woken LLMs cannot overspend | A paid Rhizo call made by a graph |
| PE.5 | Human approval as interrupt | `interrupt()` in the vault-release path; the ceremony submit route resumes the thread with the verified signature | The graph pauses, the phone approves, the graph continues |
| P3 | Watch as a graph | P3's feeds, classifier and score become the watch graph's nodes (P3 table still applies) | Level changes within seconds of a new item |
| PE.6 | Market buyer + Watchlist + revenue | Bazaar discovery → value check → budgeted purchase with reasons (bazaar text is untrusted input); `POST /api/x402/watch` + continuous monitoring + alerts over HCS (or allow-listed webhooks only, no arbitrary URLs).<br>**Revenue:**<br>• Watch auto-grades the bazaar and directory payee accounts and publishes an **agent-economy exposure leaderboard**, with HCS notices.<br>• Upsell the Watchlist ($0.05 per account per 24 h) to F-graded teams.<br>• Cut fixed spend: classify only new items, cache, keep the free tier deterministic.<br>• A **break-even chart** ("N paid Checks per day") goes next to the real P&L on `/books` | Bunker buys from another agent; an outside account gets an alert; the leaderboard and the chart are live |
| PE.7 | Memory + scores + `/agents` data | Decision scoring job; recent scores into prompts; `/api/data/agents` (graph shape, current node, runs, spend vs earn) for lane D | `/agents` shows four live graphs |
| PE.8 | Adaptive economics | Price follows cost; a cheaper model when margin falls; **one real adaptation is triggered before filming** (a price or model change with its books line and HCS note); scores are seeded from real runs, never invented (MPA-H6) | A price or model change on `/books` with its reason; scores with links |

**Acceptance:** worker up 30 min without a restart; each graph has at least 3 recorded runs; the refused-transfer test passes; one interrupt resumed by the phone; one real adaptation recorded (PE.8).
**Fallback that keeps the feature:** if Railway fails, run the same worker on the laptop for the demo and say so in the README.

## P4. ENS identity
**Lane:** B. **Time:** 10:45–13:30. **Difficulty:** 4.
**Skills:** Context7 (viem, `@ensdomains/ensjs`), ENS `llms-full.txt`, ens-cli (calldata only).
**Read first:** `docs/05-sponsors/ens/INTEGRATION.md` end to end, and `DRAFT-ENSIP-PQ-SUCCESSION.md` §Specification.

| # | Sub-phase | Technical steps | You will see |
|---|---|---|---|
| P4.1 | Parent name | `scripts/setup/ens-register.ts` (owner wallet via `OWNER_KEY_FILE`):<br>(1) `available(label)`.<br>(2) Deploy the owner's PermissionedResolver (VerifiableFactory) **first** (avoid the zero-resolver trap).<br>(3) `getRegisterPrice` returns a tuple `(base, premium)`: `MockUSDC.mint` and approve `base + premium` (live: `bunkerdesk` 1 yr = 8.000021 MockUSDC; `referrer` is bytes32 `zeroHash`, `duration` is uint64).<br>(4) `makeCommitment` → `commit` → wait 65 s → `register(…, resolver, …)`.<br>(5) Read back `owner` and `resolver`.<br>The name comes from the owner (Q1); the fallback order is `bunkerdesk`, `bunker-pq`, `bunkerkey` | The name in the Sepolia ENS app |
| P4.2 | Fleet subtree | Deploy the UserRegistry and `setSubregistry`; `createSubname` for `watch`, `check`, `notary`, `cfo`, `guard` and `key`. The owner wallet holds the tokens. The orchestrator key (guard's Sepolia key) gets `ROLE_REGISTRAR` and `ROLE_UNREGISTER` | 6 subnames |
| P4.3 | Resolvers + EAC | One PermissionedResolver per agent. Grant the setter role (`grantSetterRoles`; `grantRoles` reverts `EACCannotGrantRoles` on PermissionedResolver) for `threat.level` (watch) and for `pq.status` and `pq.key` (guard). **Verify the resource encoding by reading `hasRoles` back**; try `keccak256(toHex(key))` first (V-ENS-1) | `hasRoles` → true for the allowed keys only |
| P4.4 | Records | `packages/ens/src/records/`: one `multicall` batch per name:<br>• ENSIP-26 (`agent-context`, `agent-endpoint[mcp|a2a|web]`);<br>• ENSIP-31 `payment-preference`;<br>• `addr(60)` and `addr(3030)` **[VERIFY encoding]**;<br>• `pq.alg`, `pq.key`, `pq.next` (owner) and `pq.status=ok`;<br>• `vault.base` (the Bloxchain vault address from lane C's `kv`; no consent, no ERC-1271) | Records visible in the ENS app |
| P4.5 | ERC-8004 + ENSIP-25 | `packages/ens/src/erc8004/`:<br>• `register(agentURI)` on `0x8004A818…` over hashio (Hedera testnet), from the desk ECDSA key; read `agentId` from the event;<br>• the agentURI → `/.well-known/agent-registration.json?agent=check`;<br>• then set `agent-registration[<ERC-7930 Hedera 296>][<agentId>]="1"`;<br>• two-way check: registry URI ↔ name.<br>Sepolia registry fallback if 296 fails (V7) | The registry tx on HashScan |
| P4.6 | ENSIP-28 consents | For each operated EOA (the agent's Hedera EVM alias, Base requester, Sepolia keys): sign the EIP-712 consent → `accounts[...]` records. `consent/verify.ts` checks with `verifyTypedData` | "✓ consent" per account in `/fleet` |
| P4.7 | Live resolver + cold agent | `packages/ens/src/resolve/`: Universal Resolver batch reads (15 s cache). `scripts/demo/cold-agent.ts`: name only → endpoints → verify registry and consents and the `pq.key` chain → read `payment-preference` → pay over x402 → verify the report envelope | A terminal transcript of the full walk |
| P4.8 | EAC revert proof | Watch's key calls `setText('pq.next', …)` and `setAddress(…)` with an explicit `gas` (no simulation), so the revert is **mined** with `EACUnauthorizedAccountRoles` | A failed tx on Sepolia Etherscan |
| P4.9 | Backup watcher + lifecycle | **ENS-H5:** the owner grants `watch-backup` the `threat.level` setter right directly (`grantSetterRoles`); the backup writes once.<br>**ENS-H2/H3:** spawn `watch-<customer>.<parent>` when an outside agent buys the Watchlist (a labelled test customer if none has) → prune on expiry → regrow, as real txs.<br>Wire the queued `threat.level` writes from P3 (`kv.ens_pending`) | Grant tx, backup write, spawn, prune and regrow txs |
| P4.10 | HCS-11 / HCS-14 | `packages/hedera/src/identity/`: the HCS-11 profile topic for desk, the account memo `hcs-11:…`, and an HCS-14 UAID (standards-sdk) | The profile on HashScan |

**Acceptance:** `scripts/demo/cold-agent.ts` exits 0, and every ENS row has a proof:
```
pnpm tsx scripts/demo/cold-agent.ts check.<parent>
pnpm sponsor:check --track ens                          # Q1–Q4 + H1–H9 ✅ (Q4 needs the live UI = P9)
```

**Rows advanced:** ENS-Q1, Q2, Q3, H1–H9; MPA-X5 and SDA-X6 (ERC-8004 + HCS-14).
**Fallbacks:**
- If per-agent resolvers cost too much time: two resolvers (watch, guard) plus one shared resolver, and the README says so.
- If ERC-8004 on 296 fails: register on Sepolia and keep the Hedera link through the HCS-14 UAID.

---

## P5. Bloxchain fleet
**Lane:** C. **Time:** 10:00–12:30. **Difficulty:** 4.
**Skills:** the official docs (first governed action, agent-assisted requests), `sharp-edges:sharp-edges` on the role configuration.
**Read first:** `docs/05-sponsors/bloxchain/INTEGRATION.md` (§0 answers, §9 lockdown modes, §12 float), and the root `FEEDBACK.md`.

| # | Sub-phase | Technical steps | You will see |
|---|---|---|---|
| P5.0 | **Spike by 12:00** | Before the rest of P5: prove the REVIEWER mapping (meta-approve and meta-cancel on a runtime role) and the `txCounter` lockdown (a pre-signed lockdown goes stale after the next vault transaction). If either fails, take the fallback below and tell the owner by 12:00 | A short spike log in BUILD-LOG |
| P5.1 | Official addresses | `packages/bloxchain/src/official.ts`: `import official from '@bloxchain/contracts/official-deployed-addresses.json' with {type:'json'}`; `resolveOfficialNetwork(official, 84532)` → `getOfficialBasicMint`. Record the package versions in BUILD-LOG. **Never hard-code an address** | The resolved factory address is printed |
| P5.2 | Keys | Generate the broadcaster and requester keys (encrypted in `agent_keys`, chain `base`). Fund them from the owner wallet (`OWNER_KEY_FILE`): broadcaster 0.01 ETH, requester 0.002. REVIEWER: the phone's `evm_reviewer` from pairing (B0); until then, a temporary dev reviewer key, labelled | Balances on BaseScan |
| P5.3 | Mint the fleet | `scripts/setup/blox-fleet.ts`: the owner EOA calls `cloneBloxDeterministic`, index 0 = **Bunker Vault**, index 1 = **Client Vault** (labelled demo). Owner = owner wallet, broadcaster, recovery = the phone's `recovery_addr` (or a labelled temporary one if pairing slipped; re-mint at index 2 later), timelock 86,400 s. BasicFactory on Base Sepolia is `0xd0b7fb73518a6f02a06213c909ecb9f410c48da8` (resolved in code, not hard-coded); the mint needs about 16.3M gas, so use `basicFactorySendGasLimit` `[OBSERVED 6 Dec]`. `waitForTransactionAndAssertInner` | 2 accounts on BaseScan |
| P5.4 | Guard batch | Whitelist USDC (Base Sepolia `0x036CbD53842c5426634e7929541eC2318f3dCF7e`, `[OBSERVED 6 Dec]`; still check BaseScan) for `transfer` on both vaults. Read back with a wallet client (views are permissioned) | The whitelist read shows USDC |
| P5.5 | Role batch | `CREATE_ROLE('AGENT_REQUESTER')` → `ADD_WALLET(requester)` → `ADD_FUNCTION_TO_ROLE` (`SIGN_META_REQUEST_AND_APPROVE` for routine `transfer`; `EXECUTE_TIME_DELAY_REQUEST` for withdrawals). `CREATE_ROLE('REVIEWER')` → `SIGN_META_APPROVE` and `SIGN_META_CANCEL` **[VERIFY selector names]**. The broadcaster gets the `EXECUTE_META_*` rights | Role reads match the actor table |
| P5.6 | Float | 👤 Circle faucet USDC → owner wallet → 5 USDC to the Bunker Vault, 2 to the Client Vault | Vault balances |
| P5.7 | Allowed (routine) | The requester signs a `transfer` of 0.5 USDC to a whitelisted provider (desk's Base address), the broadcaster calls `requestAndApproveExecution`, and the inner record is `COMPLETED` | A BaseScan tx with a `Transfer` event |
| P5.8 | Rejected on-chain | With `simulationMode:'skip'`:<br>(a) **headline, separation of duties:** the agent requests a withdrawal (`PENDING`) and then tries to approve its own pending withdrawal → `NoPermission`;<br>(b) the requester calls a **non-whitelisted** ERC-20 → `TargetNotWhitelisted` (the second rejection) | 2 reverted txs on BaseScan |
| P5.9 | Review-before-settle | `executeWithTimeLock` (withdraw 1 USDC) → `PENDING`. The reviewer meta-cancels one request → `CANCELLED`, and meta-approves another → `COMPLETED`. Done with the temporary reviewer now; **redone with the phone in P6.7** | PENDING → CANCELLED and PENDING → COMPLETED |
| P5.10 | Lockdown | `scripts/bloxchain/lockdown.ts` (owner runs it: remove the routine target and revoke the requester's routine grant on both vaults), plus `presign-lockdown.ts`, which saves the owner-signed meta-tx (encrypted) for the guard to broadcast **while the vault stays idle** (bound to `txCounter`). It is signed right before each filmed take, and the owner-script fallback is filmed once. Test on the Client Vault | A lockdown tx; after it, a routine request reverts `NoPermission` |

**Acceptance:**
```
pnpm tsx scripts/bloxchain/proofs.ts             # prints allowed, 2 rejected, pending→cancelled, pending→completed, lockdown: all with BaseScan links
pnpm sponsor:check --track bloxchain             # Q1, Q2, Q3a, Q3b; H1–H5 ✅ (H4 with the phone after P6.7)
```

**Fallback:** if the REVIEWER runtime role cannot hold the meta-approve or meta-cancel rights, the owner wallet acts as reviewer for the demo. The phone path then becomes a FEEDBACK item, and the README says so.

---

## P6. Bunker Key ceremony (full)
**Lanes:**
- B builds the `/key` phone app and the `/ceremony` UI.
- A builds the server: request building, signature checks and chain submission.

**Time:** 13:30–16:00. **Difficulty:** 5 (the hardest phase).
**Skills:** `example-skills:frontend-design`, `charles-ux-animation`, `example-skills:webapp-testing`.
**Read first:** ARCH §3.3, §3.5, §9.8, §12.4, §13.2.

| # | Sub-phase | Lane | Technical steps | You will see |
|---|---|---|---|---|
| P6.1 | Vault + sealed accounts | A | `scripts/setup/hedera-vault.ts` reads the phone pairing from `kv`:<br>(1) `vault` = `KeyList([guardPub, phonePub], threshold 2)`, funded with 100 ℏ and 2 USDC (associated with the agent paying).<br>(2) `sealed-1` and `sealed-2`: transfer 1 ℏ to each EVM alias → hollow accounts.<br>(3) Read back: `key` is null and the alias is set | Vault and sealed accounts on HashScan |
| P6.2 | Request builder | A | `api/ceremony/request` (operator):<br>• kinds `exit.commit` (ScheduleCreate of `Transfer vault → sealed-1`, memo `EXIT-1`), `proposal` (`Transfer vault → cfo`) and `blox.review` (EIP-712 approve/cancel);<br>• a frozen single-node body with `validStart = now + 10 s` and `validDuration = 180 s`;<br>• `ceremonies` row;<br>• QR payload `{v, id, kind, chain, body_hex, summary, request_hash, exp}` (≤ 1 KB, single QR) | `/ceremony` shows one QR and a countdown |
| P6.3 | Phone: scan + decode | B | `BarcodeDetector` or `jsqr` → payload. `Transaction.fromBytes(body)` → `ScheduleCreateTransaction` → `scheduledTransaction` → `hbarTransfers` / `tokenTransfers`. Show "Move 100 ℏ from vault 0.0.X to sealed-1 (exit 1, never used)". **Policy:** the destination must be in the phone's own exit list, otherwise the request is refused or needs a typed confirmation | Plain words on the phone |
| P6.4 | Phone: sign + animate | B | Hold to approve (1.5 s). secp256k1 over `keccak256(body)` (or the EIP-712 digest). Attestation envelope `kind:'ceremony'` = `{request_hash, decision, body_sha384}`, signed ML-DSA-65 then SLH-DSA-128s, with a progress bar. CBOR → UR `bytes` → `UREncoder(400)` → 8 fps canvas QR at 90% width | The animated QR loop, about 11.3 KB |
| P6.5 | Laptop: read + submit | A+B | B: zxing-wasm reader + `URDecoder` progress UI. A: `api/ceremony/submit`:<br>(1) Verify the secp256k1 signature against the phone public key.<br>(2) Verify both PQ signatures against the paired PQ keys.<br>(3) `tx.addSignature(phonePub, sig)`.<br>(4) Sign as payer (guard) and execute.<br>(5) Store `schedules` (pending, 1 of 2) and proofs.<br>If the window expired → status `expired`; rebuild | HashScan: the schedule pending with the phone's signature |
| P6.6 | Fire the exit | A | `guard.fireExit('EXIT-1')` → `ScheduleSignTransaction` by guard → mirror shows `executed_timestamp`. A tiny 1 ℏ test exit first, then the real one during the drill | Executed, with the transfer to sealed-1 |
| P6.7 | Phone as Bloxchain reviewer | B+C | The owner's role batch moves REVIEWER to the phone's `evm_reviewer`. The phone signs the EIP-712 meta-approve and meta-cancel from the QR. Lane C broadcasts. **[V10]** Check whether the digest binds the full request; if not, the phone shows "unverifiable: approve only in person" and the README limit says so | PENDING → CANCELLED by the phone |
| P6.8 | Pre-rotation commitment | A | Generation 1 PQ keys → `pq.next` = sha256(preimage per the draft ENSIP) → owner write (lane B helper) | `pq.next` on ENS |

**Acceptance (on camera):**
- QR → phone (airplane mode) → animated QR → laptop.
- The schedule is pending with 1 of 2 signatures.
- Fire → executed.
- The phone cancels a Bloxchain request.
- All links are recorded.

**Rows advanced:** SDA-X2 (human approval), SDA-H1 (treasury proposals), BLX-H4 (the phone as reviewer), the WOW beat.

**Fallbacks** (follow the cut order in §6):

| Failure | Fallback |
|---|---|
| Webcam decoding is flaky | Use the `getDisplayMedia` capture of the scrcpy window |
| The animated QR fails completely | A single QR with the secp256k1 signature plus `sha384(PQ attestation)`. The full attestation is sent later via USB/scrcpy (file), and the README says so |

---

## P7. CFO and DeFi (Smartest DeFi Agent)
**Lane:** C (owns `packages/agents/src/cfo/`). **Time:** 13:00–15:30. **Difficulty:** 4. Lane C builds the DeFi inputs and the policy first (P7.1, P7.2) and starts the CFO graph on the PE.1 template once it is reviewed (~13:30).
**Skills:** `agent-kit-plugin:agent-kit-plugin`, `agent-kit-plugin:agent-kit-policy`, `agent-kit-plugin:agent-kit-hook` (Hedera Agent Kit v4), Context7 (SaucerSwap, Aave v2 ABI).
**Read first:** ARCH §9.1 (policy), §9.5 (CFO schema), §12.3; `docs/05-sponsors/hedera/INTEGRATION.md` (DeFi).

| # | Sub-phase | Technical steps | You will see |
|---|---|---|---|
| P7.1 | Inputs | `hedera/src/defi/`:<br>• `chainlink.ts`: `latestRoundData` on `0x59bC…2B4a`; reject a value if `updatedAt` > 2 h old;<br>• `saucerswap.ts`: `quoteExactInput` on QuoterV2 `0.0.1390002`, path WHBAR→USDC **`0.0.5449`** (`0x…1549`, the DeFi USDC, not x402 USDC 429274), fee **3000** (the only WHBAR→5449 pool; there is no WHBAR→429274 pool) `[OBSERVED 6 Dec]`. The pool price is about 3.5× off Chainlink, so Chainlink is context only;<br>• `bonzo.ts`: `getReservesList()` (XSAUCE, USDC 5449, KARATE, HBARX, SAUCE, WHBAR), `getReserveData(asset)`, `getUserAccountData(cfo)`. The CFO holds two USDCs: 429274 (revenue) and 5449 (DeFi).<br>`agents/cfo/snapshot.ts` adds balances, burn, threat and odds; each value carries `{value, source, at}` | `pnpm tsx scripts/demo/cfo-snapshot.ts` prints a full snapshot |
| P7.2 | Policy (TDD) | `core/policy/rules.ts` + `evaluate()`. fast-check properties: (1) no output names an address; (2) clip ≤ cap; (3) at L3 only exits; (4) HF ≥ 1.6 after any borrow; (5) slippage ≤ 1% against the pool's own QuoterV2 quote; Chainlink deviation is logged, never a veto | All properties pass (1,000 runs) |
| P7.3 | Decide | `agents/cfo/decide.ts`: Rhizo with the schema from ARCH §9.5, `prompts/cfo.md` (sha256 stored); one repair retry; otherwise HOLD | A decision JSON with reasons |
| P7.4 | Execute | **Swap:** use the Agent Kit v4 SaucerSwap plugin if it runs with Hiero SDK 2.90.1 (a 15-minute check); otherwise `ContractExecuteTransaction` on router `0.0.1414040` (`exactInput`, HBAR as payable amount with a WHBAR path).<br>**Bonzo:** `approve` USDC (HTS ERC-20 facade), then `deposit` or `withdraw` through viem + hashio with the cfo ECDSA key.<br>Tiny amounts first (1 ℏ, 0.1 USDC) | Swap and deposit txs on HashScan |
| P7.5 | Record | `decisions` row; HCS `decisions` envelope `{inputs (values + source hashes), options, rejected alternatives, expected value, choice, reasons, policy, rule_version, prompt_sha256, txs}`; `/api/data/decisions` | The decision on HashScan, linked to its txs |
| P7.6 | Coordination | CFO reads watch's level from HCS (not from the DB) for the decision, and posts `cfo→guard` proposals to HCS `decisions`. This is the multi-agent proof (SDA-X4) | Cross-agent HCS messages |
| P7.7 | Liquidation guard (**required**) | A Bonzo borrow with a health-factor watch: deposit WHBAR as collateral → borrow 0.2 USDC (5449) → the worker reads the HF on every Bonzo or price event; if HF < 1.6 or the threat is L2+ → `repay` (LLM decides the amount, policy bounds it) `[V5: reserves are known; check a borrowable reserve and a nonzero cap]` | A repay tx caused by a recorded reason |
| P7.8 | Three real decisions | Run 3 event-woken runs with different inputs (a real level, then a drill L2), and keep the links for the README "How the CFO decides". Each record lists the rejected alternatives and an expected value | 3 linked records |
| P7.9 | Smartest-DeFi proofs | (1) **One decision scored after the fact** (expected versus realised, on `/decisions`). (2) **One case where the LLM's choice differed from the naive rule**, with both shown | A scored record; a differing-choice record |

**Acceptance:** `pnpm sponsor:check --track sda` shows Q1–Q3, X1–X6, H1 ✅ and H3 partial.
**Fallbacks:**
- No pool liquidity: swap in the direction that has liquidity, and use the smallest amounts.
- Bonzo reserve missing: deposit-only, or keep the swap only (cut item 9).

---

## P8. Guard, the drill and the alert
**Lane:** A. **Time:** 16:00–17:15. **Difficulty:** 3.5.
**Skills:** `differential-review:diff-review` on `agents/guard` and `keys/`, and `sharp-edges:sharp-edges`.

| # | Sub-phase | Technical steps | You will see |
|---|---|---|---|
| P8.1 | Rotation in place | `keys.rotate(agent)` per ARCH §12.7. Wired to: L1 (once per 6 h per agent), the drill button and the CLI | AccountUpdate on HashScan; the old key is marked `retired` |
| P8.2 | Level reactions | `agents/guard/onLevel.ts`:<br>• L1: rotate.<br>• L2: tighten the CFO caps (rule version bump).<br>• L3: (1) `fireExit('EXIT-1')`; (2) broadcast the owner's pre-signed lockdown to the fleet, or show "run lockdown.ts" if it is stale; (3) ENS `pq.status=evacuating`; (4) `alert.call()`.<br>Each step is idempotent and has its own proof | A step list with links |
| P8.3 | Attacker bot (labelled drill) | `scripts/demo/drill-attacker.ts`, with every attempt recorded:<br>(a) a Hedera transfer from desk with the retired key → capture the `INVALID_SIGNATURE` precheck JSON;<br>(b) `ScheduleCreate(Transfer vault → attacker)` → pending forever (a HashScan link to a never-executed schedule);<br>(c) the agent approves its own pending withdrawal (separation of duties) → `NoPermission`;<br>(d) a call to a non-whitelisted target → `TargetNotWhitelisted`;<br>(e) an ENS `setAddress` with the stolen watch key → `EACUnauthorizedAccountRoles` | 5 rejected attempts with evidence |
| P8.4 | Owner path passes | The phone meta-cancels the attacker's pending withdrawal and meta-approves the owner's. The guard identity is regrown: reveal the generation-1 `pq.key`, which matches the old `pq.next`, then commit generation 2 as `pq.next` | Allowed and rejected side by side |
| P8.5 | Alert call | `agents/alert/call.ts`: Twilio `calls.create` to `OWNER_PHONE` with `<Play>` of the owner-recorded clip; `calls` cap of 10 total and 3 per hour; drills call only with the explicit flag. One test call | The phone rings once |
| P8.6 | `/drill` console | Operator buttons per step (`/api/drill/[step]`), live results and proof chips (lane B styles it in P9) | The drill runs end to end in under 2 min |
| P8.7 | Judge "call me" (gated) | `/api/alert/judge`: needs the judge code printed in the submission text, E.164 check, one call per number, at most 5 judge calls, inside the global `MAX_CALLS_TOTAL=10`; the number is hashed in logs and never stored | A judge can hear the L3 alert without any of our keys |

**Acceptance:** `pnpm tsx scripts/demo/drill-attacker.ts --all` prints 5/5 rejected, each with evidence, and the owner path passes.
**Rows advanced:** BLX-Q3b (on-chain allowed and rejected), BLX-H1, ENS-H3/H4, MPA-H6 (adaptive behaviour at low runway: `status=winding-down` tested with a drill flag).

---

## P9. Control room UI, proofs and how-it-works
**Lane:** B. **Time:** 15:30–18:00 (it starts after P6.3/P6.4). **Difficulty:** 3.
**Skills:** `example-skills:frontend-design`, `charles-design-laws`, `charles-unslop`, `charles-polish`, `impeccable`, `21st-pool` (at most 8 more retrievals), `dataviz`, `diagram-design`.
**Read first:** `docs/03-design/DESIGN-SYSTEM.md` §0–§1 (hard rules), §7 (page specs), and `COMPONENTS.md`.

| # | Sub-phase | Technical steps | You will see |
|---|---|---|---|
| P9.1 | Shell + components | Site layout, nav, footer. The 5 fetched 21st components (number ticker 21515, audit log 25163, records table 23604, SVG QR 35184 without the reveal helper, stepper 769) are re-tokened and attributed | Pages share one shell |
| P9.2 | Landing `/`: **ported from NiryatIQ** (owner decision D26) | Copy the NiryatIQ site shell and landing components per DESIGN-SYSTEM §8 and rewrite every section's content for Bunker; structure and animations stay. Then the leftover grep (§8) must print nothing. Hero (live level badge, one-line pitch, "Run a free check" CTA), economy map (lazy; static image under 768 px), "How it works" in 4 steps, live numbers (outside revenue, checks sold, decisions, proofs), partner strip, "For agents" (curl, MCP, `llms.txt`), FAQ, final CTA | Landing at 390 and 1440 |
| P9.3 | Product pages | `/check` (free → paid instructions → report view with the signature size panel and HCS link), `/threat` (level history chart + evidence list), `/books` (outside vs ours, runway, HashScan links), `/decisions` (audit-log component), `/fleet` (ENS records with EAC rights; vault fleet with roles and pending requests) | Each page live with real data |
| P9.4 | Stages | `/ceremony` and `/drill` styled for the camera: large type, a high-contrast QR area, step cards with proof chips | Rehearsal-ready |
| P9.5 | Proofs + how-it-works | `/proofs` (from `proofs` table, filter by track), `/how` and `/how/{hedera,ens,bloxchain}` (visual SVGs from `docs/02-architecture/visuals/` + "verify ↗" chips per claim) | A judge can click every proof |
| P9.7 | Docs portal `/docs` | Fumadocs added with `npx @fumadocs/cli init` into the `(docs)` route group (verify Next 16 support first). Content in `apps/web/content/docs/` (MDX), written for readers: Overview · Quickstart for agents (curl, MCP, x402 client) · Concepts (threat levels, pre-committed exits, Bunker Key, envelopes) · Architecture (live Mermaid + the visuals) · Hedera / ENS / Bloxchain (each claim with a live proof chip) · API reference from `/openapi.json` (fumadocs-openapi) · Security and honest limits · Proofs · Changelog. ASCII diagrams for flows in code blocks; 21st components (code block, steps, file tree, terminal) re-tokened | `/docs` with sidebar, search and working proof chips |
| P9.8 | How-it-works + status | `/how` (scroll story: watch, sell, move, approve, with the animated visuals) and `/status` (each agent's last run (worker heartbeat), chain reachability, facilitator, last HCS message, all live) | A judge sees the system is alive |
| P9.6 | QA | `node tools/shoot.mjs docs/screens/p9 / /check /threat /books /decisions /fleet /proofs /how light` at 390 and 1440 (look at each screenshot), axe a11y, `npx impeccable detect <url>`, Lighthouse LCP ≤ 2.0 s | Screenshots in `docs/screens/p9/` |

**Acceptance:** every route renders live data (or a labelled empty state); there are no console errors; contrast is AA; ENS-Q4 (live demo; a judge needs no keys) ✅.

---

## P10. Harden, prove, document
**Lane:** all. **Time:** 17:30–19:00. **Difficulty:** 2.5.
**Skills:**
- `insecure-defaults:audit`;
- `static-analysis:semgrep-scan` (`{"mode":"important-only"}`, run from the repo root);
- `supply-chain-risk-auditor:supply-chain-risk-auditor`;
- `security-review`;
- `hackathon-helper:validate-submission`.

| # | Sub-phase | Steps |
|---|---|---|
| P10.1 | Security pass | Run the three scanners and fix every high. Check: no `.env` or keys tracked (`git ls-files`), the redaction list in the logs, operator routes 401 without the cookie, the `/key` CSP header live (`curl -I`) |
| P10.2 | Proof sweep | `pnpm proofs:sync` → `docs/06-proofs/PROOFS.md`; `pnpm sponsor:check` shows **every G and Q row ✅**, and every X/H row ✅ or ❌ with a reason |
| P10.3 | README final | Banner GIF (`tools/make-banner.mjs`), 2×2 demo GIFs (`tools/make-readme-assets.mjs`), the animated SVGs from `docs/assets/`, key links, a 60-second verify, partner tables (What / How / Code / Proof), the economic model, "How the CFO decides" with 3 real decisions, honest limits, run locally, repo map |
| P10.4 | Sponsor docs | Replace every `⏳ PROOF:` with a link; append the live notes to each FEEDBACK |
| P10.5 | AI usage + planning | Fill `docs/07-submission/AI_USAGE.md` per area. Export the prompts and planning (G14): copy the scrubbed `PROMPT-LOG` and the research ideation docs into `docs/04-build/`. **Scrub** phone numbers, emails and anything personal |
| P10.6 | Submission text | `docs/07-submission/SUBMISSION.md`: title, short and long description, how each partner is used (G10), feedback per partner, "Bloxchain Builder Feedback Form completed", Q&A answers (G15) |

**Acceptance:** `pnpm sponsor:check` exits 0; `hackathon-helper:validate-submission` passes; the repo is clean; the language bar shows TS/Rust.

---

## P11. Rust verifier (and the WASM gate)
**Lane:** C. **Time:** 15:00–16:00. **Difficulty:** 2.5. **Stretch:** cut item 3.

| # | Sub-phase | Steps |
|---|---|---|
| P11.1 | Crate | `cargo new crates/pqverify --bin`. Dependencies: `fips204` and `fips205` (or RustCrypto `ml-dsa` / `slh-dsa`; check docs.rs and Context7 for API and maturity), `serde_json`, `sha2`, `base64`, `clap`, `ureq` |
| P11.2 | Verify | Parse an envelope; recompute the RFC 8785 canonical payload (our payloads are flat ASCII JSON; a 40-line JCS implementation is fine); sha384; rebuild the domain-separated message; verify both signatures |
| P11.3 | Vectors + CI | TS tests export `fixtures/vectors/*.json`; `cargo test` reads them; a CI job runs `cargo test` |
| P11.4 | WASM gate | `wasm-pack build --target web` with an SLH-DSA-128s **sign** export. Benchmark in Chrome against noble. **Adopt it for `/key` and the server only if it is ≥ 2.5× faster**; otherwise record the numbers in the README as a measured decision |

**Acceptance:** `cargo run -p pqverify -- --url https://<app>/api/r/<id>` prints `ML-DSA-65 ✓ SLH-DSA-128s ✓`.

---

## V. Video and submit
**Owner + main session.** **Time:** 19:00–21:30.
- **Follow `docs/07-submission/DEMO-SCRIPT.md`:**
  - a dry run at 19:00;
  - record 19:30–20:15 (laptop screen + webcam, own voice, 1080p);
  - edit out waiting only, never speed up;
  - export at 3:30–3:50 (the plan is 3:50; never over 4:00).
- **Upload and fill the form:**
  - title, description, repo, live URL, video;
  - partners: Hedera, ENS, ParticleCS;
  - per-partner text from `SUBMISSION.md`.
- **Submit by 21:30.**
- **Afterwards:** README video link, a final commit and push.

---

## 6. Protected scope (nothing is cut)
Owner decision (6 Dec, 09:15): the full scope ships. When a lane falls behind:
1. Move the late sub-phase to a lane that is ahead (lanes own paths, not people).
2. Open one more terminal with the same BUILD-PROMPT and a narrower `Phases:` line.
3. Use the phase's listed fallback that **keeps the feature working** (e.g. scrcpy capture instead of webcam scanning, a self-hosted facilitator instead of Blocky402). Fallbacks are recorded in DECISIONS and said plainly in the README.
4. Only at 20:30 IST, with the owner's yes, may anything be left unfinished; it is then listed in the README's honest limits, never hidden.
5. **Kill order by prize value** (used only after 20:30, only with the owner's yes, and recorded in DECISIONS D34): protect the two Hedera prizes first, then ENS, then Bloxchain. The stretch items go first: P11.4 (WASM gate) and PQGate. After them, cut inside Bloxchain, then ENS extras, and never the Hedera Q rows.

## 7. Re-verification of every track criterion
Two checks run before the video and again before submitting:
- `pnpm sponsor:check` reads `docs/01-product/SPONSOR-MATRIX.md` and `docs/06-proofs/proofs.json` and prints each row:
  ```
  ID       TYPE  STATUS  PROOF
  MPA-Q1   Q     ✅      hashscan.io/testnet/transaction/…
  MPA-Q3   Q     🟨      outside payers: 0 (ours: 2)    ← blocks submit
  ```
  Every phase table above names the rows it should turn ✅.
- `pnpm sponsor:check --strict` exits non-zero if any G or Q row lacks a proof URL that answers HTTP 200.

## 8. What the build needs from the owner
The list is maintained in the chat summary and in `docs/04-build/CURRENT-STATE.md` §Needs:
1. **ENS parent name.** Pick one: `bunkerdesk.eth` (available `[OBSERVED 6 Dec]`; 1 year = 8.000021 MockUSDC), `bunker-pq.eth` or `bunkerkey.eth` (Sepolia, about 0.01 ETH of gas from the main wallet).
2. **Database.** Neon via the MCP, if it is your personal account. If not, paste a `DATABASE_URL` into `.env` yourself.
3. **RPC URLs (optional).** Public Sepolia and Base Sepolia RPCs work. A free Alchemy key makes the ENS writes more reliable.
4. **Twilio** (firm account, at most 10 calls, your number only). OK to copy the credentials by path from the firm's existing Twilio env file into `.env`, without printing them. Plus one 5-second voice clip in your own voice (e.g. "Bunker here. Threat level three. Open the key.").
5. **Phone at 10:10.** Chrome, `/key` opened once while online, add to the home screen, PIN, write the 24 words on paper, then airplane mode.
6. **Circle faucet:** 10 USDC on Base Sepolia to your main wallet (https://faucet.circle.com).
7. **Discord post** when the endpoint is live (~12:15), and the second post after the bazaar listing.
8. **Bloxchain feedback form** at 21:00, plus the voice-over at 19:00.
9. **Railway owner check at 10:30.** Done: a new account with the $5 trial credit is logged in, ready for `apps/worker` (PE.2).
