# Bunker: the plain-English overview

This is for you, the owner, to read before you talk to judges. It explains what Bunker is, why each piece exists, what each build phase gives you and what you will see on screen when it works.

- The canonical names, IDs and addresses are in `docs/02-architecture/DESIGN-KERNEL.md`. If this page disagrees with it, the kernel wins.
- Code snippets below are **planned**. They show the shape of the code and the file it will live in. They are not copied from the repo. File names come from BUILD-PLAN and ARCH and may change `[VERIFY against the repo]`.
- Everything runs on testnet. Mainnet is not used.

## Contents
1. The idea in 5 sentences
2. The one rule
3. The cast
4. The loop and the threat levels
5. Money
6. Phase by phase
7. Glossary
8. Visuals

---

## 1. The idea in 5 sentences
1. Agents pay and swap with no counterparty check today: who can mint, freeze or wipe this token, or move this account's money? The long-horizon reason is that every key is public and quantum-exposed (NSA and NIST said this week to move to post-quantum crypto faster `[VERIFY]` quotes against the primary URLs).
2. Bunker is a small company of four AI agents and one offline phone that watches the evidence for a quantum break.
3. It sells that readiness to other agents: a Check ($0.01), a Threat read ($0.001) and a Notary stamp ($0.002), paid over x402 on Hedera.
4. It also practises what it sells: its own money moves to safe, pre-committed exits when the threat level rises.
5. It proves all of it on three chains: Hedera, ENS and Bloxchain on Base Sepolia.

One line for the pitch: when the math under the agent economy starts to crack, Bunker's agents move first, and get paid to help every other agent move.

## 2. The one rule
**Agents can pull the alarm. They can never pick the exit.**

What it means, in plain words:
- A human decides, while things are calm, where money may go in an emergency. These are the exits.
- There are three kinds of exit: the sealed accounts (where money is evacuated), the lockdown rule set (what gets switched off) and the next key set (`pq.next`).
- Each commitment is signed with two post-quantum signature families. It is anchored on HCS and ENS.
- Under threat, an agent can only fire an exit that already exists. It is tighten-only. An agent never writes a new destination, never loosens a rule and never picks a successor key.
- So the *agents* cannot pick destinations. A prompt-injected agent has no way to name a new one.
- What stops money moving is different on each chain: on Hedera the vault needs the phone co-signature; on Base the loss is bounded by a small float (Bloxchain gates target and selector, not recipient or amount).
- Post-quantum signatures (ML-DSA-65 + SLH-DSA-128s) are attestations and evidence. On-chain enforcement is classical ECDSA until Hedera ships PQ keys.
- The sealed (hollow, never-signed) accounts are the one quantum-safe-at-rest part. Key rotation is hygiene, not quantum protection.

The rule shows up differently on each chain:

| Chain | The exit a human commits | What the agent can do | Why it cannot redirect |
|---|---|---|---|
| Hedera | `EXIT-1`: a schedule moving the vault to `sealed-1`, signed by the phone | Add the guard's signature (`ScheduleSign`) | The vault needs 2 of 2 (guard and phone). The schedule body cannot change |
| ENS | `pq.next`: a hash of the next key set | Reveal the key and set `pq.status` | The revealed key counts only if it matches `pq.next`. EAC blocks writes to `pq.next` |
| Bloxchain | The whitelist and a pre-signed lockdown | Request only, on whitelisted targets | The rules sit in the account contract. Withdrawals wait for the phone. The float is small, because the whitelist gates target and selector, not recipient or amount |

What the rule does not do: it does not prove a break is coming. The threat level is a judgement. The canary is the only proof, and it fires late. Say this out loud. It makes the rest more believable.

## 3. The cast
Four agents and one phone. Each agent has its own Hedera account, its own ENS subname and its own resolver.

| Who | ENS name | Role in one line | Money | Uses an LLM? |
|---|---|---|---|---|
| **desk** | `check.<parent>`, `notary.<parent>` | Sells Check, Notary and Threat over x402. Its account is `payTo` for all revenue | Earns USDC. Pays HCS fees | Only for the plain-words summary on a paid Check |
| **watch** | `watch.<parent>` | Reads the evidence, computes the threat level, signs it, posts it to HCS and ENS | Pays Rhizo inference over x402 | Yes, to classify items (batched, at most 5) |
| **cfo** | `cfo.<parent>` | Makes DeFi decisions on SaucerSwap V2 and Bonzo. Posts every decision to HCS | Pays Rhizo. Trades inside caps | Yes, fills a fixed decision form. Rules can veto |
| **guard** | `guard.<parent>` | Rotates keys, fires exits, locks down the vaults, sets ENS `pq.status`, runs drills | Gas only | **No.** Deliberately LLM-free |
| **Bunker Key** (the human) | `key.<parent>` | An offline phone that approves ceremonies by QR | None | No |

Things to know about the cast:
- **desk, watch, cfo and guard** use hot ECDSA keys stored encrypted (AES-256-GCM) in the Neon table `agent_keys`.
- **The vault** is a KeyList with threshold 2 of the guard key and the phone's key. It holds the reserve and moves only through a Schedule.
- **Subname tokens** belong to the owner wallet. Agents hold only resolver text roles.
- **Guard has no LLM on purpose.** The agent that can fire exits should not be steerable by text.
- `<parent>` is the ENS parent name (placeholder `bunkerdesk.eth`, on Sepolia ENSv2).

## 4. The loop and the threat levels

```
Watch --level--> Guard --fires exits--> Hedera / ENS / Bloxchain
  |                ^                              ^
  | sells /threat  | approvals (QR)               | CFO moves money (DeFi)
  v                |                              |
Buyers <-- Check / Notary (x402) -- desk -- earns USDC -- pays inference (x402)
```

**Inputs to watch.** Each carries its source URL, fetch time and content hash:
- official advisories (NIST, NSA, CISA);
- cryptanalysis papers (IACR ePrint, arXiv `cs.CR` and `quant-ph`);
- Polymarket Q-Day odds;
- an optional canary.

**How the level is computed.** Items are classified by an LLM bought over x402. The score is deterministic: a decaying paper term, a policy term (urgent language from an official advisory) and a market term from the Polymarket odds. The level is the floor of the score, clamped to 0..3. A tripped canary forces L3. The level rises at once and falls only after 24 hours below the threshold.

**What each level triggers:**

| Level | Meaning | What happens automatically |
|---|---|---|
| **L0 calm** | No credible new evidence | The CFO optimises runway and yield |
| **L1 elevated** | New credible evidence | Hot keys rotate in place (Hedera `AccountUpdate`, same account ID). Schedule expiries shorten |
| **L2 high** | Official urgency or a sharp rise in market odds | The CFO de-risks: withdraws from Bonzo, raises the USDC runway, tightens caps. Bloxchain withdrawals take the review path only |
| **L3 critical** | A break is likely or observed (canary) | 1. The ceremony for the evacuation schedule is requested. 2. The guard fires the Bloxchain lockdown the owner signed in advance. 3. ENS `pq.status=evacuating`. 4. The owner is called (Twilio, owner's number only) |

Notes:
- Today's real inputs (NSA 2 Dec, NIST 3 Dec, the lattice papers, Polymarket 9%) give roughly L1 `[ASSUMED until the first real run]`.
- The jump to L3 in the demo is a **drill**. Drill inputs carry `drill: true` in every record, on every screen and in every HCS message.

## 5. Money

### How it earns
- Three paid routes on `hedera:testnet`, USDC, `payTo` = `desk`:

| Route | Price | What the buyer gets |
|---|---|---|
| `GET /api/x402/threat` | $0.001 | Current level, inputs, signatures, HCS sequence number |
| `GET /api/x402/check?target=` | $0.01 | Exposure grade A to F and actions. Signed with ML-DSA-65 now and SLH-DSA-128s shortly after. Anchored on HCS `reports` |
| `POST /api/x402/notary` | $0.002 | A two-family countersignature and an HCS anchor for a 32- or 48-byte hash |

- A free tier exists: `GET /api/free/check?target=` returns the grade only (rate-limited), and the MCP server at `/api/mcp` has free teaser tools.
- Buyers pay through the Blocky402 testnet facilitator. The facilitator pays the network fee, so buyers need no HBAR.
- Discovery: the Blocky402 bazaar, `/.well-known/ucp`, the A2A agent card, `/llms.txt` and ENSIP-26 endpoints on ENS.

### How it spends
- **Inference:** Rhizo, over x402, from the agents' own USDC. Budget: at most 250 calls or $0.75.
- **Data:** one other team's paid feed over x402, picked from the directory.
- **Network:** HBAR fees for HCS and transactions, from its own account.
- **Hosting** (Vercel, Neon) is free tier and not paid on-chain. The README says so.
- One labelled seed funded the agents. There are no top-ups after it. The books show "top-ups after seed: 0".

### Unit economics for a Check
| Line | Amount |
|---|---|
| Price | $0.01 |
| Inference | -$0.003 |
| HCS anchor | -$0.0008 `[VERIFY the live fee schedule]` |
| Margin | about $0.0062 (62%) |

### How it proves revenue is outside
The books are built from the **mirror node**, not from our logs. Every line is a transaction with a HashScan link. Classification runs in this order:
1. `internal`: both sides are our accounts.
2. `seed`: inbound from a labelled owner source before the books opened.
3. `revenue`: inbound USDC to `desk`, paid through the facilitator, matching a `payments` row.
4. `cost.inference`, `cost.data`, `cost.network`: outbound payments by category.
5. `defi`: swaps, deposits, withdrawals.
6. `other`: always shown, never hidden.

For each paying counterparty the books walk its funding trail, at most two hops. Any sender in the `OURS` list makes it "ours", excluded from profit. A faucet or unknown source counts as "outside".

The honest limit: an unknown source might still be a wallet we do not know about. Say so if asked.

Figures on `/books`:
- **profit** = outside revenue minus (inference + data + network + defi costs);
- **runway** = spendable value divided by the last 24 hours of burn;
- **top-ups after seed**, which must read 0.

Every hour a signed summary goes to HCS `books`.

---

## 6. Phase by phase
The build day runs 09:20 to 21:30 IST (deadline 22:30). Phases run in three lanes. Lane A is core, lane B is identity and UI, lane C is governance and DeFi. Difficulty is on a 1 to 5 scale from BUILD-PLAN.

### P0. Bootstrap and hygiene
- **What it is:** the workspace. Six packages (`core`, `hedera`, `ens`, `bloxchain`, `agents`, `db`), the Next.js 16 app, all dependencies at once, the Neon database, secrets generated straight into `.env`, a public GitHub repo, Vercel, CI.
- **Why it matters:** one lockfile and one Hiero SDK version (2.90.1, because `@x402/hedera` pins it). Setup mistakes cost the most time later. The repo history must be real (rule G12).
- **Key code (planned), `packages/core/src/config.ts`:**
  ```ts
  // One zod-parsed object from env. Only the ENS parent is "identity config".
  const Config = z.object({
    ENS_PARENT: z.string().endsWith('.eth'),   // the only hard-coded identity input
    HEDERA_NETWORK: z.literal('testnet'),
    KEY_ENCRYPTION_KEY: z.string().min(1),     // value stays in env, never printed
    MAX_CALLS_TOTAL: z.coerce.number().default(10),
  });
  export const config = Config.parse(process.env);
  ```
- **You will see:** `localhost:3000` with a placeholder, `/api/health` returning `{ok:true}` on the live URL, a green Actions tab, a public repo.

### P1. Hedera foundation
- **What it is:** the on-chain base for all agents. A mirror-node client, a key manager, four ECDSA agent accounts with a labelled seed, five HCS topics (`threat`, `reports`, `decisions`, `books`, `ceremony`), a `doctor` command, and a spike (P1.6) that tests an external signature on a schedule.
- **Why it matters:** every later phase writes through these. The P1.6 spike de-risks the phone ceremony: it proves that a signature made outside the SDK can complete a schedule.
- **Key code (planned), `packages/hedera/src/accounts/vault.ts`:**
  ```ts
  // vault = 2 of 2: the guard key and the phone's ECDSA key
  const key = new KeyList([guardPub, phonePub], 2);
  const tx = new AccountCreateTransaction()
    .setKey(key)
    .setInitialBalance(Hbar.from(100));
  const receipt = await (await tx.execute(client)).getReceipt(client);
  ```
- **You will see:** HashScan pages for four accounts with balances, five topics, one command that prints the whole Hedera footprint, and `SPIKE OK` with two HashScan links.

### P2. Revenue: PQ envelopes, paid Check, Threat and Notary, books v0
- **What it is:** the money engine. Every signed thing becomes an **envelope** with two post-quantum signatures. The Check engine grades an account or token. The x402 seller sells Check, Threat and Notary. An x402 buyer pays Rhizo. Books v0 shows the first rows.
- **Why it matters:** this is the Most Profitable Agent core and the hardest revenue phase (difficulty 4.5). The first paid Check is planned by about 12:15. Then you post the outreach message so outside agents can buy.
- **Key code (planned), `apps/web/app/api/x402/check/route.ts`:**
  ```ts
  // Paid route order (ARCH 9.6)
  const target = parse(req);                 // 400 if bad
  if (!hasPayment(req)) return paymentRequired(target); // 402, payTo = desk
  await facilitator.verify(req);             // Blocky402
  await db.payments.insertUnique(txId);      // idempotency
  const report = await runCheck(target);     // grade, ML-DSA-65 sign
  const settle = await facilitator.settle(req);
  after(() => anchorAndCountersign(report)); // HCS + SLH-DSA-128s
  return respond(report, settle);
  ```
- **You will see:** `curl -i` on the Check route returns `402` with `payTo` = desk and price 10000 (USDC has 6 decimals). A Check on testnet USDC `0.0.429274` prints grade **F** with "single ED25519 supply key". A HashScan settlement link. `/books` with one revenue row labelled "ours" and one inference cost row.

### P3. Watch and the threat level
- **What it is:** the evidence reader. It fetches feeds, dedupes, classifies items, scores them, applies hysteresis, signs a `threat` envelope and posts it to HCS. The always-on worker wakes watch within seconds of a new feed item (mirror-node events and feed polling), as a LangGraph graph checkpointed in Neon. The GitHub cron is only a watchdog. A drill override sets a labelled level that expires.
- **Why it matters:** this is the alarm. It also feeds the CFO, the guard and the paid Threat route.
- **Key code (planned), `packages/core/src/threat/score.ts`:**
  ```ts
  // Deterministic and explainable. Pure function, fixture-tested.
  const paper  = max(items.map(i => i.severity * i.relevance * 0.5 ** (ageDays(i) / 7)));
  const policy = urgentAdvisoryInLast14d ? 0.5 : 0;
  const market = p < 0.05 ? 0 : p < 0.15 ? 0.5 : p < 0.30 ? 1 : 2; // Polymarket
  const score  = paper + policy + market;
  const level  = canaryTripped ? 3 : clamp(Math.floor(score), 0, 3);
  ```
- **You will see:** new feed items listed by a dry-run script, classified rows in the database, signed level messages on HashScan, a "last run N s ago" label, the graph nodes lighting up on `/agents`, and a drill row clearly labelled.

### B0. Bunker Key PWA (minimum) and QR loop spike
- **What it is:** the first cut of the phone app at `/key` and a test that the laptop can read an animated QR from it. Seed, PIN, key derivation and a looping pairing QR.
- **Why it matters:** it is the riskiest client work (difficulty 4). It runs in parallel with P1 and P2 so the ceremony in P6 does not stall. The phone is opened online once, installed to the home screen, then put in airplane mode.
- **Key code (planned), `apps/web/app/key/` (file name `[VERIFY]`):**
  ```ts
  // Output QR: bc-ur fountain codes, 400 bytes per frame, 8 frames per second
  const encoder = new UREncoder(
    new UR(cborBytes, 'bytes'),
    400,                      // max fragment length (fall back to 250)
  );
  setInterval(() => drawQr(canvas, encoder.nextPart()), 125);
  ```
- **You will see:** Lighthouse says "installable", the browser shows no network calls from `/key`, the 24 words appear once, and the laptop webcam shows a progress bar to 100% and the decoded pairing JSON.

### P4. ENS identity
- **What it is:** the parent name on Sepolia ENSv2, six subnames, a resolver per agent, Enhanced Access Control roles, the ENSIP-25/26/28/31 records, the ERC-8004 registration, a live resolver and the cold-agent script. Also the proof of a forbidden edit, an owner-granted backup watcher, and spawn, prune and regrow (a `watch-<customer>` subname is spawned when an outside agent buys the Watchlist and pruned on expiry).
- **Why it matters:** ENS is how a buyer finds, verifies and pays Bunker with only a name. No hard-coded values: only the parent name is config.
- **Key code (planned), `packages/ens/src/eac.ts`:**
  ```ts
  // Give `watch` the right to edit ONE text key, on its OWN resolver.
  // PermissionedResolver disables grantRoles (EACCannotGrantRoles): use the setter grant.
  await resolver.write.grantSetterRoles([
    setter('text', 'threat.level'),    // bytes setter for that key [VERIFY encoding]
    watchAddress,
  ]);
  const ok = await resolver.read.hasRoles([resourceId, ROLE_SET_TEXT, watchAddress]);
  ```
- **You will see:** the name in the Sepolia ENS app, records visible there, `hasRoles` true for the allowed keys only, a terminal transcript of the full cold-agent walk, and a failed transaction on Sepolia Etherscan with `EACUnauthorizedAccountRoles`.

### P5. Bloxchain fleet
- **What it is:** two governed accounts (Bunker Vault, Client Vault) minted from BasicFactory on Base Sepolia, a guard batch that whitelists USDC `transfer`, a role batch, a float, then four flows: allowed, rejected, review-before-settle and lockdown. The headline rejection is separation of duties: the agent tries to approve its own pending withdrawal and gets `NoPermission`.
- **Why it matters:** this is what makes the rejection **on-chain**. The rules sit in the account, so a stolen agent key still reverts. The vault holds a small float, because Bloxchain gates target and selector, not recipient or amount.
- **Key code (planned), `packages/bloxchain/src/requests.ts` (pseudocode, API names `[VERIFY]`):**
  ```ts
  // Proof of a rejected action: skip the SDK's local check so the revert is mined.
  const tx = await vault.requestAndApprove(signedMetaTx, {
    simulationMode: 'skip',
  });
  // Expect the inner record to fail:
  //   non-whitelisted contract -> TargetNotWhitelisted
  //   agent approves its OWN pending withdrawal -> NoPermission  (headline)
  recordProof('BLX-Q3b', basescanUrl(tx.hash));
  ```
- **You will see:** the resolved factory address printed (nothing hard-coded), two accounts on BaseScan, role reads matching the actor table, an allowed BaseScan tx with a `Transfer` event, two reverted txs, `PENDING` then `CANCELLED` and `PENDING` then `COMPLETED`, and a lockdown tx after which a routine request reverts `NoPermission`.

### P6. Bunker Key ceremony (full)
- **What it is:** the physical demo. The vault and the sealed hollow accounts are created. The laptop builds a request and shows one QR. The offline phone scans it, decodes it, shows plain words, signs when you hold Approve and answers with an animated QR. The laptop reads it, checks all signatures and submits. Then the exit can fire. The phone also acts as Bloxchain reviewer and the `pq.next` commitment is written.
- **Why it matters:** this is the WOW moment and the hardest phase (difficulty 5). The phone signs the `ScheduleCreate` body, which embeds the inner transfer, because a bare `ScheduleSign` holds only a schedule ID and the phone could not check what it approves.
- **Key code (planned), phone side, `apps/web/app/key/` (file name `[VERIFY]`):**
  ```ts
  // Decode what you are about to sign, then check it against your own exit list.
  const create = Transaction.fromBytes(bodyBytes) as ScheduleCreateTransaction;
  const inner  = create.scheduledTransaction;       // the real transfer
  const { to, amount } = readTransfer(inner);
  if (!myExits.includes(to)) return refuse('destination is not an exit I created');
  show(`Move ${amount} from vault to ${label(to)}`);
  await holdToApprove(1500);                        // 1.5 s hold
  const sig = secp256k1.sign(keccak256(bodyBytes), key);
  ```
- **You will see:** `/ceremony` with one QR and a countdown, plain words on the phone, an animated QR loop of about 11.3 KB, then on HashScan the schedule `EXIT-1` pending with the phone's signature. Later, executed with the transfer to `sealed-1`. Then `PENDING` to `CANCELLED` by the phone, and `pq.next` on ENS.

### P7. CFO and DeFi (Smartest DeFi Agent)
- **What it is:** the CFO. It builds a snapshot (Chainlink price as context, SaucerSwap quote, Bonzo data, balances, burn, threat level, odds). It holds two USDCs: `0.0.429274` (x402 revenue) and `0.0.5449` (DeFi). Slippage is checked against the pool's own QuoterV2 quote. An LLM fills a fixed form. A policy engine allows, clips or vetoes. Then it executes and records the decision on HCS. Also a liquidation guard (required: a Bonzo borrow with a health-factor watch; each decision records rejected alternatives and an expected value, and one is scored after the fact) and three real decisions for the README.
- **Why it matters:** this is the "agent that decides" proof. The LLM never writes an address. Property tests show no intent can bypass the exit rule.
- **Key code (planned), `packages/core/src/policy/evaluate.ts`:**
  ```ts
  // evaluate(intent, context) -> allow | clip | veto, with reasons
  export function evaluate(intent: Intent, ctx: Context): Verdict {
    if (intent.destination && !ctx.committedExits.includes(intent.destination)
        && !ctx.internalAccounts.includes(intent.destination))
      return veto('destination is not a committed exit');     // the exit rule
    if (ctx.level === 3 && intent.kind !== 'exit') return veto('L3: only exits');
    if (intent.amount > cap(ctx)) return clip(cap(ctx), 'per-action cap');
    return allow();
  }
  ```
- **You will see:** a snapshot printed by a script, a decision JSON with reasons, swap and deposit transactions on HashScan, the decision message on HCS linked to its transactions, cross-agent HCS messages, and three linked decision records.

### P8. Guard, the drill and the alert
- **What it is:** the guard's level reactions (L1 rotate, L2 tighten, L3 fire exit, lockdown, ENS status, call), an attacker bot, a `/drill` console and the Twilio call to your own phone.
- **Why it matters:** this is where the three chains show the same rule. The attacker has the old keys. Every attempt is rejected. Your path still passes.
- **Key code (planned), `packages/agents/src/guard/onLevel.ts`:**
  ```ts
  // Each step is idempotent and records its own proof. Guard uses no LLM.
  export async function onLevel(level: Level, drill: boolean) {
    if (level >= 1) await keys.rotate('desk', 'watch', 'cfo', 'guard');
    if (level >= 2) await policy.tighten();                 // rule version bump
    if (level === 3) {
      await fireExit('EXIT-1');                             // ScheduleSign by guard
      await broadcastLockdown(fleet);                       // owner pre-signed
      await ens.setStatus('evacuating');
      await alert.call({ drill });                          // owner's own phone
    }
  }
  ```
- **You will see:** an `AccountUpdate` on HashScan (the old key is marked retired), a step list with links, five rejected attempts with evidence (Hedera `INVALID_SIGNATURE`, a schedule pending forever, Base `NoPermission`, Base `TargetNotWhitelisted`, ENS `EACUnauthorizedAccountRoles`), allowed and rejected side by side, a phone that rings once, and the whole drill in under 2 minutes.

### P9. Control room UI, proofs and how-it-works
- **What it is:** the site. A landing page with a live level badge and an economy map, `/check`, `/threat`, `/books`, `/decisions`, `/fleet`, the camera-ready stages `/ceremony` and `/drill`, `/proofs` and `/how`.
- **Why it matters:** judges see this first. ENS also requires a working live demo, because a video alone does not qualify. Every number on screen is live or labelled with a source tag (`mirror`, `HCS`, `ENS`, `BaseScan`, `demo` or `drill`).
- **Key code (planned), `apps/web/app/proofs/page.tsx`:**
  ```tsx
  // Reads the same data that scripts/ops/proofs-sync.ts writes to docs/06-proofs/PROOFS.md.
  const rows = await db.select().from(proofs).orderBy(proofs.rowId);
  return rows.map(r => (
    <ProofRow key={r.rowId} id={r.rowId} track={r.track}>
      <a href={r.url}>verify</a>
    </ProofRow>
  ));
  ```
- **You will see:** one shared shell, the landing page at 390 px and 1440 px, each product page with real data, the stages ready to rehearse, and a proofs page where a judge can click every row.

### P10. Harden, prove, document
- **What it is:** the security pass, the proof sweep, the final README, the sponsor docs, `docs/07-submission/AI_USAGE.md`, the planning export and the submission text.
- **Why it matters:** a row counts only when its proof link opens. `sponsor:check` exits non-zero while any G or Q row lacks a working proof URL.
- **Key code (planned), `scripts/ops/sponsor-check.ts`:**
  ```ts
  // Exit non-zero while any G or Q row has no working proof URL (HTTP 200).
  const rows = await loadMatrix();
  const bad = [];
  for (const r of rows.filter(r => /^(G|[A-Z]+-Q)/.test(r.id))) {
    const ok = r.url && (await fetch(r.url, { method: 'HEAD' })).ok;
    if (!ok) bad.push(r.id);
  }
  if (bad.length) { console.error('missing proof:', bad.join(', ')); process.exit(1); }
  ```
- **You will see:** the three scanners clean, no `.env` or keys tracked, operator routes returning 401 without the cookie, `docs/06-proofs/PROOFS.md` filled, every `⏳ PROOF:` replaced with a link, and `docs/07-submission/SUBMISSION.md` ready to paste.

### P11. Rust verifier (and the WASM gate)
- **What it is:** a small Rust command line tool, `crates/pqverify`, that verifies an envelope with a different implementation from the server. It also has a WASM gate: adopt a Rust SLH-DSA signer for the phone only if it is at least 2.5 times faster than the JavaScript one.
- **Why it matters:** two independent codebases agreeing on the same signature is a strong claim. It is a stretch item: cut the WASM gate first if you are behind.
- **Key code (planned), `crates/pqverify/src/main.rs` (pseudocode):**
  ```rust
  // 1. canonical JSON (RFC 8785) of the payload, 2. sha384, 3. domain-separated message
  let payload = canonicalize(&env.payload);
  let digest  = sha384(&payload);
  let msg     = [b"bunker/v1/", env.kind.as_bytes(), &[0u8], &digest].concat();
  let ok = ml_dsa_65::verify(&keys.mldsa, &msg, &env.sigs.ml_dsa_65)
        && slh_dsa_128s::verify(&keys.slh, &msg, &env.sigs.slh_dsa_128s);
  std::process::exit(if ok { 0 } else { 1 });
  ```
- **You will see:** `cargo test` passing on vectors exported from the TypeScript tests, a CI job running it, and `pqverify` exiting 0 on a real report. If the WASM gate runs, benchmark numbers recorded in the README either way.

### After P11: video and submit
Follow `docs/07-submission/DEMO-SCRIPT.md` (3:45). Dry run at 19:00, record 19:30 to 20:15, edit out waiting only, never speed up. Paste `docs/07-submission/SUBMISSION.md` into the form. Select Hedera, ENS and ParticleCS. Submit by 21:30 IST.

### Owner checkpoints during the day
| Time | You do | Why |
|---|---|---|
| 09:20 | Answer the "needs from you" list | Unblocks P0 |
| 10:10 | Open `/key` on the phone while online, add to home screen, set a PIN, write the 24 words, show the pairing QR, then airplane mode | Phone key for the vault; recovery address for Bloxchain |
| about 12:15 | Post the live URL, curl and MCP endpoint in Discord | Outside revenue |
| 13:45 | Get Circle faucet USDC on Base Sepolia if asked | Bloxchain float |
| about 16:30 | Rehearse the ceremony on camera | P6 |
| right before the drill take | Run `pnpm blox:presign-lockdown` | The lockdown goes stale after the next vault transaction |
| 19:00 | Record the voice-over and video | G3 to G8 |
| 21:00 | Fill the Bloxchain feedback form, submit | BLX-Q4, G1, G9 |

---

## 7. Glossary

| Term | Plain meaning |
|---|---|
| **x402** | An HTTP payment standard. A server answers `402 Payment Required` with a price. The client pays and retries. We use v2 on `hedera:testnet` in USDC |
| **Blocky402** | The x402 facilitator we use on Hedera testnet. It verifies and settles payments and pays the network fee (fee payer `0.0.7162784`). It also runs the bazaar directory |
| **HCS** | Hedera Consensus Service. An ordered, timestamped message log. We post hashes and URLs of signed records to five topics |
| **ScheduleCreate / ScheduleSign** | A Hedera Schedule holds a transaction until enough signatures arrive. `ScheduleCreate` makes it. `ScheduleSign` adds a signature. When the key requirement is met, it runs |
| **KeyList** | A Hedera key made of several keys with a threshold. Our vault is 2 of 2: the guard key and the phone key |
| **Hollow account** | A Hedera account made by sending funds to an EVM alias. Only a hash of its public key is known until it signs for the first time. Our sealed accounts use this |
| **ML-DSA-65** | A lattice-based post-quantum signature (NIST). Signature 3,309 B. Fast: 6.35 ms to sign on our laptop |
| **SLH-DSA-128s** | A hash-based post-quantum signature (SLH-DSA-SHA2-128s). Signature 7,856 B. Slow to sign (1,291 ms on our laptop) but a different kind of math |
| **HKDF** | A key derivation function. The phone turns one 32-byte seed into separate keys (ML-DSA, SLH-DSA, secp256k1, sealed accounts) with labelled inputs |
| **EAC** | Enhanced Access Control in ENSv2. Roles on a resolver decide who may edit which record. A forbidden edit reverts with `EACUnauthorizedAccountRoles` |
| **ENSIP-25** | Links an ENS name to an entry in an on-chain agent registry (ours: ERC-8004 on Hedera testnet) |
| **ENSIP-26** | Records that say what an agent does and how to reach it: `agent-context` and `agent-endpoint[mcp|a2a|web]` |
| **ENSIP-28** | Lists the accounts an agent operates, each with a signed (EIP-712) consent |
| **ENSIP-31** | `payment-preference`: which assets and chains an agent wants to be paid in |
| **ERC-8004** | An on-chain agent identity registry. Our IdentityRegistry is `0x8004A818BFB912233c491871b3d84c89A494BD9e` (`0.0.7919997`) on Hedera testnet |
| **ERC-7930** | A compact, chain-aware address format. It encodes the registry on Hedera chain 296 inside the ENSIP-25 key |
| **BasicFactory** | The official Bloxchain factory that mints BasicAccount clones. Our two vaults come from it |
| **Meta-transaction** | A signed request that someone else (the broadcaster) submits and pays gas for. Bloxchain roles act through them |
| **Timelock** | A delay before a sensitive action can run. Bloxchain's minimum is 1 day, so meta-approve is the only way to settle the same day |
| **txCounter** | A counter in the Bloxchain vault. A meta-transaction is bound to it, so a pre-signed lockdown goes stale after the next vault transaction |
| **Envelope** | Our signed record format: the payload hash plus two post-quantum signatures, a kind label for domain separation and optional anchors |
| **Sealed account** | A hollow account whose key lives only on the phone. The evacuation target |
| **Bunker Key** | The offline phone PWA at `/key`. It signs ceremonies |
| **Key-compromise drill** | A labelled simulation where the attacker is handed an old key. Marked `drill: true` everywhere |
| **Rhizo** | The inference seller we pay over x402 for classification and summaries |
| **OURS list** | Accounts we own. Payments from them are labelled "ours" and never count as outside revenue |
| **Canary** | A tripwire that fires when a break is observed. It is the only proof, and it fires late |

## 8. Visuals
Paths are relative to `docs/`.

### System
![System architecture: agents, chains, phone and buyers](02-architecture/visuals/01-system.svg)

### Pre-committed exits
![Pre-committed exits on each chain](02-architecture/visuals/02-pre-committed-exits.svg)

### The ceremony
![The offline Bunker Key ceremony](02-architecture/visuals/03-ceremony.svg)

### Threat to action
![From threat level to action](02-architecture/visuals/04-threat-to-action.svg)

### Money flow
![Money flow: earn, spend, prove](02-architecture/visuals/05-money-flow.svg)

---

## Cheat sheet for the judges' room
- **The sentence:** "Agents can pull the alarm. They can never pick the exit."
- **The numbers:** Check $0.01. ML-DSA-65 3,309 B. SLH-DSA-128s 7,856 B. Animated QR about 11.3 KB. Four agents, one phone, three chains, five HCS topics.
- **The proof habit:** point at a link, not at a claim. `/proofs` has them.
- **The honest lines:** testnet only. Drills are labelled. Our own purchases are "ours". PQ signatures are evidence and approvals, not on-chain enforcement. The agents cannot pick destinations; the vault needs the phone; Base loss is bounded by a small float. The threat level is a judgement.
- **If asked "what's mocked?":** the attacker in the key-compromise drill is handed an old key, and the L3 jump is a drill input. Say it first.
