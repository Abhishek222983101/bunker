# Bunker: ETHGlobal submission text (ready to paste)

Event: ETHGlobal Agentic Markets, deadline Sun 6 Dec 2026, 22:30 IST (12:00 pm EST). Plan to submit by 21:30 IST.

**How to use this file**
- Paste each block into the matching form field.
- The ETHGlobal rules text in `docs/01-product/PRD.md` Appendix A states no character limits for any field. Every field below is marked `[VERIFY limit]`. Check the form and trim if needed.
- Replace `<LIVE_URL>`, `<REPO_URL>`, `<VIDEO_URL>` and the `<...>` counts on the day.
- Code paths come from the sponsor pages in `docs/05-sponsors/*/README.md`. Some file names there are plans. Run `ls` on each path before submitting and fix any that moved `[VERIFY]`.
- Every proof link must open. Row status is in `docs/01-product/SPONSOR-MATRIX.md` and `docs/06-proofs/PROOFS.md`. Do not claim a row that is not ✅.

---

## 1. Project name `[VERIFY limit]`
Bunker

## 2. Short description `[VERIFY limit]`
Bunker is a small company of AI agents on Hedera, ENS and Bloxchain. It sells post-quantum readiness to other agents over x402 and moves its own money before a break, through exits that humans committed in advance.

(Shorter version, about 140 characters: "AI agents that sell quantum-risk checks over x402 and move their own money early, but only through exits a human pre-committed.")

## 3. Long description `[VERIFY limit]`

**The problem.** Today, an agent about to pay or swap has no counterparty preflight: who can mint, freeze or wipe this token, or move this account's money? Bunker's Check answers that, and testnet USDC `0.0.429274` grading F is a real finding. The long-horizon reason is post-quantum exposure. Agent economies run on classical keys that are public by design, and on Hedera the mirror node publishes every account and token key. This week the NSA told owners of national-security systems to "immediately accelerate" post-quantum migration, NIST asked organisations to "aggressively accelerate", and new lattice cryptanalysis lowered confidence in structured lattices `[VERIFY the quotes and the paper date against the primary URLs before filming]`. Agents cannot read that research. They sign all day, hold money and cannot keep an offline secret. Every existing quantum "canary" reacts after a break.

**What Bunker is.** Four agents and one phone.
- **watch** reads advisories (NIST, NSA, CISA), cryptanalysis papers (IACR ePrint, arXiv) and Polymarket Q-Day odds. It scores a threat level from 0 to 3, signs it with two post-quantum signature families and posts it to HCS and ENS.
- **desk** sells three things over x402 on Hedera testnet: Check ($0.01, a quantum-exposure grade A to F for an account, token, address or ENS name), Threat ($0.001) and Notary ($0.002). It is the `payTo` account for all revenue.
- **cfo** runs Bunker's treasury on Hedera DeFi (SaucerSwap V2 and Bonzo). An LLM fills a fixed decision form. Deterministic rules can veto it. Every decision goes to HCS.
- **guard** rotates hot keys in place, fires exits, locks down the Bloxchain vaults and flips the ENS status. It uses no LLM.
- **The Bunker Key** is a phone in airplane mode. It approves big moves by QR code.

**The one rule.** Agents can pull the alarm. They can never pick the exit. Humans commit every exit while things are calm: the sealed evacuation accounts, the lockdown rules and the next key set. Under threat an agent may only fire an exit that already exists. It cannot write a destination, loosen a rule or choose a successor key. So the *agents* cannot pick destinations. On Hedera the vault also needs the phone's co-signature. On Base the loss is bounded by a small float, because Bloxchain gates the contract and selector, not the recipient or amount. Our post-quantum signatures are attestations and evidence; on-chain enforcement is classical ECDSA until Hedera ships PQ keys. The sealed (hollow, never-signed) accounts are the one quantum-safe-at-rest part. Key rotation is hygiene, not quantum protection.

**What you can see.** A paid Check settled on HashScan. Books built from the mirror node, split into outside and "ours" revenue. A CFO decision on HCS followed by its swap and withdraw. A cold agent that starts with only an ENS name, finds Bunker, verifies it and pays. A Bloxchain action allowed and another rejected on-chain. An offline phone signing an evacuation with three keys. A labelled key-compromise drill (a simulation: the attacker is handed an old key) rejected on three chains while the owner's path passes. The agents run always-on, and `/agents` shows their graphs waking on a live payment.

**Honest limits.** Hedera, Base and ENS keys are classical today. Our post-quantum signatures are evidence and approvals, enforced on-chain only where a verifier exists. Hedera's native post-quantum keys are planned for 2027. The threat level is a judgement, not a proof. The key-compromise drill is a labelled simulation, not a real break. Everything runs on testnet. Mainnet is not used.

## 4. How it's made `[VERIFY limit]`

- **Stack.** Next.js 16 on Vercel (UI, API routes, x402 seller, MCP server, the Bunker Key PWA at `/key`, a tick route kept as a manual fallback), an always-on worker on Railway (`apps/worker`) that runs the agents, TypeScript packages for core, Hedera, ENS, Bloxchain and agents, Neon Postgres with Drizzle, and a Rust crate for an independent verifier.
- **Agent runtime.** Each agent is a LangGraph graph (observe → reason → policy_gate → act → record), checkpointed in Neon. The worker polls the mirror node every 3 s and wakes the right agent within seconds on a payment, an HCS message, a schedule change or a new feed item. The phone approval is a LangGraph `interrupt()`. Hedera Agent Kit v4 policies refuse transfers to non-committed destinations before signing. A GitHub cron is only a watchdog.
- **Hedera.** `@hiero-ledger/sdk` 2.90.1 (pinned). Agent accounts are ECDSA. Hot keys rotate in place with `AccountUpdate`, so the account ID never changes. The vault key is a KeyList with threshold 2 of the guard key and the phone's key. Evacuation destinations are hollow accounts created through EVM aliases, so their public keys have never been revealed. The evacuation is a pre-created `ScheduleCreate` that the guard completes with `ScheduleSign`. HCS topics (`threat`, `reports`, `decisions`, `books`, `ceremony`) anchor every signed record. x402 v2 runs through the Blocky402 testnet facilitator.
- **Post-quantum.** Every signed record is an envelope signed with ML-DSA-65 and SLH-DSA-SHA2-128s using `@noble/post-quantum`, with domain separation per record kind. Measured on 6 Dec on an Intel i5-13420H: ML-DSA-65 signs in 6.35 ms (3,309 B), SLH-DSA-128s in 1,291 ms (7,856 B). That cost is why the phone answers with an animated QR of about 11.3 KB.
- **The phone.** An offline PWA. Its CSP blocks network APIs (`connect-src 'none'`); airplane mode, `default-src 'self'` and `form-action 'none'` complete it. It decodes the request itself and signs only if the destination is an exit it created. QR in, animated QR out (bc-ur fountain codes).
- **ENS.** Sepolia ENSv2. Each agent has its own subname and its own resolver. Enhanced Access Control gives `watch` the right to write `threat.level` only and `guard` the right to write `pq.status` and `pq.key` only. A forbidden edit reverts with `EACUnauthorizedAccountRoles`. Records follow ENSIP-25, 26, 28 and 31, plus custom `pq.*` records. Only the parent name is config. Everything else resolves live.
- **Bloxchain.** `@bloxchain/sdk` 2.0.2 and `@bloxchain/contracts` 2.0.0 on Base Sepolia. Two BasicAccount vaults minted by BasicFactory from addresses the SDK resolves. Five actors: owner, broadcaster, recovery, an agent with request-only rights and the phone as reviewer. Rejected actions are sent with `simulationMode: 'skip'` so the revert lands on-chain.
- **Hacky bits worth knowing.**
  - The phone signs the `ScheduleCreate` body, not a bare `ScheduleSign`. A bare `ScheduleSign` holds only a schedule ID, so an offline phone could not check what it approves.
  - A Bloxchain meta-transaction is bound to the vault's `txCounter`, so a lockdown pre-signed early goes stale after the next vault transaction. We pre-sign it just before the drill, and the owner has a script as a fallback.
  - BasicAccount has no ERC-1271, so the vault cannot carry an ENSIP-28 signed consent. ENS links to it by a text record instead.
- **Reused and new.** All code was written during the event in this repo. We reused public libraries and starter material only (the Bloxchain "first governed action" docs, x402 package READMEs, 21st.dev and shadcn components, each listed in `docs/03-design/COMPONENTS.md`).
- **Costs.** Vercel Hobby and the Neon free tier are free; the Railway worker runs on a trial credit and is a labelled hosting cost. Chain fees are testnet gas. Rhizo inference over x402 has a budget of at most 250 calls or $0.75, with a hard per-agent daily inference cap. The alert call is capped at 10 calls and dials the owner's own number only.

## 5. Links `[VERIFY limit]`

| Item | Link |
|---|---|
| Live demo | `<LIVE_URL>` |
| Public repo | `<REPO_URL>` |
| Demo video | `<VIDEO_URL>` |
| Proofs page | `<LIVE_URL>/proofs` |
| Proofs file | `<REPO_URL>/blob/main/PROOFS.md` |
| Books | `<LIVE_URL>/books` |
| CFO decisions | `<LIVE_URL>/decisions` |
| Agent discovery | `<LIVE_URL>/llms.txt` and `<LIVE_URL>/.well-known/ucp` |
| Hedera sponsor page | `<REPO_URL>/blob/main/sponsors/hedera/README.md` |
| ENS sponsor page | `<REPO_URL>/blob/main/sponsors/ens/README.md` |
| Bloxchain sponsor page | `<REPO_URL>/blob/main/sponsors/bloxchain/README.md` |
| Feedback file | `<REPO_URL>/blob/main/FEEDBACK.md` |
| AI use | `<REPO_URL>/blob/main/AI_USAGE.md` |

Video timestamps (fill after export):

| Must-show | Rows | Timestamp |
|---|---|---|
| Agent earns and spends | MPA-Q5 | 0:08–0:56 |
| Decision, then action | SDA-Q3 | 1:14–1:44 |
| Cold agent and EAC revert | ENS-Q1, ENS-H4 | 1:44–2:02 |
| Allowed and rejected on-chain | BLX-Q3b | 2:02–2:18 (and 3:04–3:20) |

## 6. Partner prizes selected (up to 3)
- ✅ Hedera (covers both tracks: Most Profitable Agent and Smartest DeFi Agent, counting as one partner prize)
- ✅ ENS (Best Integration of AI Agents with ENSv2)
- ✅ ParticleCS / Bloxchain (Best Governed Agentic App)

---

## 7. Hedera: how Bunker uses it `[VERIFY limit]`

Bunker is built on Hedera features that no other chain we checked has together: in-place key rotation, Schedules with a KeyList, hollow accounts from EVM aliases, HCS timestamps, readable HTS token keys and x402 through Blocky402.

**Most Profitable Agent.** `desk` is Bunker's own ECDSA account. It earns USDC for Check, Threat and Notary over x402, settled by the Blocky402 facilitator (MPA-Q1). It spends USDC on Rhizo inference over x402 and HBAR on HCS fees (MPA-Q1, MPA-H2). `/books` is built from the mirror node, not from our logs, and every line has a HashScan link (MPA-Q2). Revenue is split into "outside" and "ours" by tracing each payer's funding trail up to two hops. Our own test purchases come from accounts in the `OURS` list. They are labelled and never counted as profit (MPA-Q3, MPA-X2). One labelled seed funded the agent and the books show "top-ups after seed: 0" (MPA-H3). Every books line is also posted to the HCS topic `books`, signed with two post-quantum families (MPA-X3). Discovery runs through the Blocky402 bazaar, `/.well-known/ucp` and ENS endpoints (MPA-X4). Identity is an ERC-8004 registration plus an HCS-14 UAID in an HCS-11 profile (MPA-X5). Idea rows: service agent (MPA-H4), subcontracting (MPA-H5) and adaptive pricing (MPA-H6). Mainnet (MPA-X1) is not used: no money is spent on mainnet.
- Code: `packages/hedera/src/x402/seller.ts`, `packages/hedera/src/x402/buyer.ts`, `packages/hedera/src/x402/discovery.ts`, `apps/web/app/api/x402/check/route.ts`, `packages/hedera/src/books/sync.ts`, `packages/hedera/src/books/classify.ts`, `packages/hedera/src/books/publish.ts`, `apps/web/app/books/page.tsx`, `packages/agents/src/desk/pricing.ts`, `packages/hedera/src/identity/erc8004.ts`, `packages/hedera/src/identity/hcs11.ts`, `apps/web/app/.well-known/ucp/route.ts`.
- Proof: `docs/06-proofs/PROOFS.md` rows MPA-Q1 to MPA-Q5 and MPA-X2 to MPA-X5; the video at 0:08–1:14.

**Smartest DeFi Agent.** The `cfo` agent decides and executes on testnet: an LLM bought over x402 fills a fixed form (action, amount percent, three reasons, confidence). A policy engine can allow, clip or veto it. Then it executes a SaucerSwap V2 swap and a Bonzo deposit or withdraw (SDA-Q1). The README section "How the CFO decides" lists inputs, rules and three real decisions (SDA-Q2). The video shows the decision and its action (SDA-Q3). Inputs are live: Chainlink HBAR/USD, NIST, NSA, CISA, IACR and arXiv items, Polymarket odds and mirror-node events (SDA-X1). Guardrails are per-payment and daily caps, an allow-list, a slippage cap and a health-factor floor. Vault-sized moves become a Hedera Schedule that needs the phone's signature (SDA-X2, SDA-H1). Every decision is posted to HCS `decisions` with its inputs, options, reasons, guardrail results and transaction IDs (SDA-X3). Four agents coordinate over HCS (SDA-X4). It pays for data over x402 (SDA-X5) and has on-chain identity (SDA-X6). The LLM never outputs an address. The mapping from action to accounts is code.
- Code: `packages/agents/src/cfo/decide.ts`, `packages/agents/src/cfo/inputs.ts`, `packages/agents/src/cfo/veto.ts`, `packages/agents/src/cfo/toolkit.ts`, `packages/hedera/src/defi/saucerswap.ts`, `packages/hedera/src/defi/bonzo.ts`, `packages/hedera/src/defi/chainlink.ts`, `packages/hedera/src/schedules/create.ts`, `packages/hedera/src/hcs/publish.ts`, `apps/web/app/decisions/page.tsx`.
- Proof: `docs/06-proofs/PROOFS.md` rows SDA-Q1 to SDA-Q3 and SDA-X1 to SDA-X6; the video at 1:14–1:44.

**Tools used (G10).** Hedera Agent Kit (`@hashgraph/hedera-agent-kit` and `-langchain`, with policies), LangGraph, `@hiero-ledger/sdk` 2.90.1, Blocky402, the Hedera x402 packages, the mirror node, HCS, HTS, Schedules, HCS-11 and HCS-14 `[VERIFY the exact tool names in package.json]`.

**Feedback for Hedera.** Written during the build in `docs/05-sponsors/hedera/FEEDBACK.md` `[VERIFY the file has real entries]`.

## 8. ENS: how Bunker uses it `[VERIFY limit]`

ENS is how a buyer finds, verifies and pays Bunker, and how Bunker publishes its key-rotation commitment. Without it there is no discovery and no public pre-rotation (ENS-Q1, ENS-H1).

**Names.** The parent name sits on Sepolia ENSv2 (placeholder `bunkerdesk.eth`, `[VERIFY the final name]`). Each agent has its own subname: `check`, `notary`, `watch`, `cfo`, `guard` and `key`. All resolve through the Universal Resolver (ENS-Q2). The deployed app resolves everything live. Only the parent name is config (ENS-Q3). A judge can run a free Check on the live URL without any of our keys (ENS-Q4).

**Cold agent.** `scripts/demo/cold-agent.ts` starts with only a name. It reads ENSIP-26 endpoints (`agent-context`, `agent-endpoint[mcp|a2a|web]`), verifies the ENSIP-25 registry link to the ERC-8004 entry on Hedera testnet (ENS-H6, ENS-H7), checks the ENSIP-28 signed consents (ENS-H8), reads the ENSIP-31 `payment-preference` (USDC on Hedera first), pays, and verifies the signed report (ENS-H9). That is the video at 1:48–2:12.

**Enhanced Access Control.** Each agent has its own resolver, because resolver roles cannot be scoped per name. `watch` may set only `threat.level`. `guard` may set only `pq.status` and `pq.key`. `pq.next`, `addr`, `payment-preference` and the other records stay owner-only. A forbidden edit reverts on Sepolia with `EACUnauthorizedAccountRoles` (ENS-H4). `watch` can share its right with a backup watcher (ENS-H5).

**Fleet.** A UserRegistry under the parent. The orchestrator holds `ROLE_REGISTRAR` and `ROLE_UNREGISTER`. It spawns names (ENS-H2), spawns a `watch-<customer>` subname when an outside agent buys the Watchlist and prunes it on expiry, and regrows an identity compromised in the drill from its pre-committed `pq.next` (ENS-H3).

**Our own records.** `pq.alg`, `pq.key`, `pq.next`, `pq.status` and `threat.level` carry the post-quantum story inside ENS. A revealed key set counts only if it hashes to the previous `pq.next`. Our draft ENSIP is `docs/05-sponsors/ens/DRAFT-ENSIP-PQ-SUCCESSION.md`.

**Honest gap.** The Bloxchain vault has no ERC-1271, so it cannot carry an ENSIP-28 consent. It is linked by a text record. Mainnet (ENS-X1) is not used.
- Code: `packages/ens/src/register.ts`, `packages/ens/src/resolve.ts`, `packages/ens/src/registry.ts`, `packages/ens/src/fleet.ts`, `packages/ens/src/resolver.ts`, `packages/ens/src/eac.ts`, `packages/ens/src/ensip26.ts`, `packages/ens/src/ensip25.ts`, `packages/ens/src/erc7930.ts`, `packages/ens/src/ensip28.ts`, `packages/ens/src/ensip31.ts`, `scripts/demo/cold-agent.ts`, `scripts/demo/forbidden-edit.ts`.
- Proof: `docs/06-proofs/PROOFS.md` rows ENS-Q1 to ENS-Q4 and ENS-H1 to ENS-H9; live URL; the video at 1:44–2:02 and 3:04–3:20.

**Feedback for ENS.** `docs/05-sponsors/ens/FEEDBACK.md`.

## 9. ParticleCS / Bloxchain: how Bunker uses it `[VERIFY limit]`

Bunker's Base Sepolia float sits in governed Bloxchain accounts. The rules live in the account contract, so a stolen agent key cannot skip them (BLX-H1).

**Setup.** `@bloxchain/sdk` 2.0.2 and `@bloxchain/contracts` 2.0.0. Addresses come from `resolveOfficialNetwork` and `getOfficialBasicMint`. Nothing is hard-coded (BLX-Q1). Two BasicAccount vaults are minted by BasicFactory on Base Sepolia (84532): the Bunker Vault (a small operating float for provider payments) and a labelled Client Vault (BLX-Q2, BLX-H3).

**Five actors (BLX-H2).** The owner wallet signs setup batches only. A relayer is the broadcaster. A recovery key was generated on the phone and copied to paper by hand. The agent holds a runtime request-only role. The phone is the runtime reviewer that approves or cancels.

**Allowed and rejected on-chain (BLX-Q3b).** Allowed: the agent requests a whitelisted USDC transfer to a provider and the inner record is `COMPLETED`. Rejected: the agent tries to approve its own pending withdrawal and reverts with `NoPermission` (separation of duties, the headline), and a call to a contract that is not whitelisted reverts with `TargetNotWhitelisted`. Both are sent with `simulationMode: 'skip'` so the revert is mined, with BaseScan links for each.

**Review before settle (BLX-H4).** Routine payments run at once. Withdrawals go through `executeWithTimeLock` and wait as `PENDING`. The phone meta-cancels one (`CANCELLED`) and meta-approves another (`COMPLETED`). The minimum timelock is one day, so meta-approve is the way to settle the same day.

**Threat-adaptive lockdown.** At level 3 the guard broadcasts a lockdown the owner pre-signed, across both vaults. It removes the routine targets and revokes the requester grant. It tightens only. Pre-signing happens right before each take, because a meta-transaction is bound to `txCounter`.

**Composable (BLX-H5).** The vault appears in the agent's ENS records and ERC-8004 entry. Bloxchain gates by target and selector, not by amount or recipient. Amount limits come from the reviewer cancelling. We say so in `FEEDBACK.md`. We did not extend the contract (BLX-H6).
- Code: `packages/bloxchain/src/network.ts`, `packages/bloxchain/src/fleet.ts`, `packages/bloxchain/src/guard.ts`, `packages/bloxchain/src/roles.ts`, `packages/bloxchain/src/requests.ts`, `packages/bloxchain/src/review.ts`, `packages/bloxchain/src/lockdown.ts`, `packages/bloxchain/src/identity.ts`, `scripts/setup/bloxchain-mint.ts`, `scripts/demo/bloxchain-allowed-rejected.ts`, `scripts/demo/bloxchain-role-reads.ts`, `scripts/bloxchain/lockdown.ts`.
- Proof: `docs/06-proofs/PROOFS.md` rows BLX-Q1 to BLX-Q4 and BLX-H1 to BLX-H5; the video at 2:02–2:18 and 3:04–3:30.

**Bloxchain Builder Feedback Form completed: ⬜**

(Change to ✅ after the owner submits the form with the repo URL and the link to `FEEDBACK.md`. The form is https://forms.gle/DKkTisEkeEeh7nay7. `FEEDBACK.md` is in the repo root.)

## 10. AI use
AI tools were used in this project. The file-by-file disclosure is in `docs/07-submission/AI_USAGE.md` in the repo root. Spec, planning and prompt files are in `docs/` and `docs/04-build/` (ETHGlobal G13 and G14).

---

## 11. Q&A drafts for judges (G15)

Answers are short on purpose. Edit them to your own voice. Only say what is ✅ on the day.

**1. What inspired it?**
This week the NSA and NIST both told everyone to speed up post-quantum migration, and new lattice papers came out. I looked at Hedera and saw that every key is public on the mirror node. Agents sign all day and hold money. I wanted agents that act before the break, and that other agents can pay for the warning.

**2. Isn't post-quantum hype?**
It may be early. The risk is not proven. That is why the threat level is labelled a judgement, and the drill is labelled a drill. Official bodies are telling owners to accelerate, and Polymarket puts a quantum break of Bitcoin by end-2027 at 9% `[VERIFY the market and its odds against the primary URL before filming]`. Bunker does not claim a break is coming. It claims you should have the exits committed before one is.

**3. How do you know the revenue is outside?**
The books trace each payer's funding trail on the mirror node, up to two hops back. If any sender is in our `OURS` list, the payment is "ours" and is excluded from profit. A faucet or an unknown source counts as outside. That is the limit: an unknown source could still be a wallet we do not know about. Our own test purchases are labelled "ours" in the books and on screen.

**4. What stops the agent from draining the vault?**
On Hedera the vault key is a 2-of-2 KeyList: the guard and the phone. The agent alone cannot move it. The evacuation schedule has its destination fixed when it is created, and the phone signed that body. On Base, the agent has a request-only role, and the contract checks the whitelist. A stolen agent key hits `TargetNotWhitelisted` or `NoPermission`, but Bloxchain does not gate the recipient or amount, so the Base vault holds only a small float and the loss is bounded by it.

**5. Why a phone in airplane mode?**
It is the one signer that cannot be reached over a network. The `/key` page sets `connect-src 'none'`, which blocks network APIs even on an online phone. Airplane mode, `default-src 'self'` and `form-action 'none'` complete it. It reads the request by camera, decodes it itself and signs only an exit it created. That also shows the real cost of post-quantum signatures: about 11.3 KB over QR.

**6. Why Hedera?**
Six reasons. A key can rotate in place and the account ID stays. Schedules carry a human signature while they wait on-chain. Hollow accounts from an EVM alias keep a public key hidden until first use. HCS gives consensus timestamps. HTS token keys are readable, so a Check can grade them. And x402 with Blocky402 lets agents pay in USDC without holding HBAR.

**7. Why is the Bloxchain vault only a float?**
Bloxchain gates by target and selector, not by amount or recipient. So we keep the reserve in the Hedera vault, where the destination is fixed by a schedule and the phone's signature. The Base vault holds only what routine provider payments need. A loss there is capped at the float. We wrote the gap into `FEEDBACK.md`.

**8. What's mocked?**
- The attacker in the key-compromise drill is a bot we hand an old key. It is labelled "drill" on every screen, record and HCS message.
- The jump to level 3 in the video is a drill input, not a real event. The real level today is about L1 `[ASSUMED until the first real run; check the live badge]`.
- Everything runs on testnet. No mainnet.
- Post-quantum signatures are evidence and approvals. They are enforced on-chain only where a verifier exists. The Hedera, Base and ENS keys are classical.
- The canary is optional. Hosting is not paid on-chain.
- Any step that was replayed from an earlier run in the video is tagged with its date.

**9. What did you build during the event, and what is reused?**
All code in `apps/`, `packages/`, `crates/`, `contracts/` and `scripts/` was written here, in a new repo with a commit history. We reused public libraries, the official Bloxchain and x402 docs snippets, and UI components from 21st.dev and shadcn, listed in `docs/03-design/COMPONENTS.md`.

**10. How does the CFO decide, and can the LLM be tricked?**
The LLM fills a fixed form: action, percent, three reasons, confidence. It never outputs an address. Rules check caps, slippage, an allow-list, the Bonzo health factor and the threat-level gates, and can veto. At level 3 only exits are allowed. The exit rule says a destination must be in the committed exit list. Feed items are quoted as data, truncated and never treated as instructions. Property tests try to get around the exit rule.

**11. Why two signature families?**
ML-DSA-65 is lattice-based. SLH-DSA is hash-based. This week's papers lower confidence in lattices, and researchers advise hybrids across different math. If one family falls, the other still holds. The cost is size: 3,309 bytes and 7,856 bytes, plus a 64-byte classical signature.

**12. What if the threat level is wrong?**
It rises at once and falls only after 24 hours below the threshold. Level 1 only rotates keys in place. Level 2 tightens caps. Level 3 only fires exits a human committed, which go to sealed accounts the owner controls. A false alarm moves money to the owner's own accounts. It does not lose it.

**13. What is the sealed account trick?**
A Hedera hollow account is created by sending funds to an EVM alias. It has never signed, so only a hash of its public key is public. Shor's algorithm needs the public key. The key is revealed only in the transaction that moves the funds out again. The keys live only on the phone.

**14. Can a judge verify this without your keys?**
Yes. `/proofs` lists every claim with an explorer link. The free Check works on the live URL. `scripts/demo/cold-agent.ts` needs only the ENS name. A Rust verifier in `crates/pqverify` checks the signatures with a different implementation from the server `[VERIFY it is built and passing]`.

**15. What was hardest?**
The phone ceremony: camera, animated QR, an offline PWA under a strict CSP, the Hiero SDK running in the browser, and a 180-second validity window on the transaction. We built a signing spike and a QR loop spike first, because it was the riskiest part.

**16. What would you do with more time?**
Run on mainnet, with real money and a mainnet facilitator key. Add a nonce-independent, tighten-only emergency action in Bloxchain (asked for in `FEEDBACK.md`). Use Hedera's native post-quantum keys when they ship in 2027. Add a prediction-market trader for the CFO.
