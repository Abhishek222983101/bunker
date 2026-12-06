# Bloxchain (ParticleCS): governed vaults for Bunker's agents

**Prize:** "Best Governed Agentic App with Bloxchain Protocol". **Network:** Base Sepolia (84532). **Updated:** 6 Dec 2026, about 15:30 IST.
Status: ✅ proven (link opens) · ⏳ in progress · 👤 owner action. Canonical names: `docs/02-architecture/DESIGN-KERNEL.md`.

## What we built in one paragraph
Two governed accounts (BasicAccount clones from the official BasicFactory): the **Bunker Vault** and a labelled **Client Vault (demo)**. Five actors share authority: OWNER, BROADCASTER, RECOVERY, AGENT_REQUESTER (the agents, request only) and REVIEWER (the Bunker Key phone, approve or cancel only). Routine USDC payments run at once under a whitelist. Withdrawals wait as PENDING until the phone cancels or approves. A lockdown (remove the whitelist target, revoke the requester) fires at threat level 3. Rejections are mined reverts with BaseScan links.

## The folder
| File | What it holds |
|---|---|
| [`CRITERIA.md`](CRITERIA.md) | Every prize row (Q and H, plus the G rules), verbatim, with how, code, proof and status |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | End-to-end design, diagram, accounts, roles, why each choice |
| [`BUILD.md`](BUILD.md) | Files, scripts and routes, with the command to rerun each |
| [`PROOFS.md`](PROOFS.md) | Every transaction and contract, grouped by criterion |
| [`VERIFY.md`](VERIFY.md) | Five-minute judge check |
| [`INTEGRATION.md`](INTEGRATION.md) | Code-level notes (written before the build; see the status box at its top) |
| [`FEEDBACK.md`](FEEDBACK.md) | Pointer to the root `FEEDBACK.md` (the prize requires it at the repo root) |
| [`SESSION-LOG.md`](SESSION-LOG.md) | Timestamped log of the integration work |

## Rows at a glance
| ID | Criterion (short) | What we built | Proof | Status |
|---|---|---|---|---|
| BLX-Q1 | Latest packages, official addresses | `@bloxchain/sdk` 2.0.2, `@bloxchain/contracts` 2.0.0; addresses resolved in code, none hard-coded | [official BasicFactory](https://sepolia.basescan.org/address/0xd0B7fb73518a6F02A06213c909EcB9F410C48Da8) | ✅ |
| BLX-Q2 | Deployed, with a governed Account | Bunker Vault minted from the official factory | [mint tx](https://sepolia.basescan.org/tx/0xb4e26baade4e06e98d41c6c419367d7bfbfdf3cdf9ae1eaa7a094282fd091b2d) | ✅ |
| BLX-Q3a | Public repo with setup, architecture, tx links | This folder plus INTEGRATION.md | [CRITERIA.md](CRITERIA.md) | ⏳ final check at submission |
| BLX-Q3b | 2 to 4 minute video, allowed and rejected | Allowed and two rejected actions are mined; video not recorded | [allowed](https://sepolia.basescan.org/tx/0x5f56f5da2277102cf8669200ebc32836aacabfa598f12b432f80b00bde9b87d2), [rejected](https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7) | 👤 video |
| BLX-Q4 | Root FEEDBACK.md and the form | [`/FEEDBACK.md`](../../../FEEDBACK.md) written with live evidence | [form](https://forms.gle/DKkTisEkeEeh7nay7) | 👤 form |
| BLX-H1 | Rules on-chain, not off-chain checks | `NoPermission` and `TargetNotWhitelisted` mined reverts; routine request reverts after lockdown | [NoPermission](https://sepolia.basescan.org/tx/0x5b0c735eaee2b4425f0b328baff1df8a1645f4c90dd27beaf3ac483953baaa76), [TargetNotWhitelisted](https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7), [after lockdown](https://sepolia.basescan.org/tx/0xfb60a3fe5b833582645aa2ca45823bbbb55aacf9e356b631ff5522fd5c71b2e3) | ✅ |
| BLX-H2 | Multi-actor Accounts | Five actors; no role holds both a sign and an execute half | [role-reviewer batch](https://sepolia.basescan.org/tx/0x83ee25d518759d2ee0470049de66865b7097780272fd132904e7c0856cebc77d) | ✅ |
| BLX-H3 | Coordinated fleets | Two vaults; lockdown hits both | [Bunker](https://sepolia.basescan.org/address/0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6), [Client](https://sepolia.basescan.org/address/0x215F0ae1CBb73a769CE19538a466C62Ece94dc6f) | ✅ |
| BLX-H4 | Review-before-settle | PENDING then CANCELLED and COMPLETED; phone is the REVIEWER (simulated phone with a test seed proven; real-phone review is an on-camera step) | [cancel](https://sepolia.basescan.org/tx/0x87024ec6d01ab4141ca0214e0bdcc345c85afb1e90d393e3375fb0c92c499c19), [approve](https://sepolia.basescan.org/tx/0x154e2beaecc757031bfbb08bb0912c7eb71afd27c399e3aff5616b7e837f3b59), [phone meta-cancel](https://sepolia.basescan.org/tx/0xcea2b390a29ef6482248e77879c330cf0f44b0416f48164cb69d990c6d958801) | ✅ (👤 real-phone take) |
| BLX-H5 | Composable stacks | ENS text link `vault.base` was written after the vault address was set (ens-records rerun; no tx link in PROOFS.md yet); x402 into the vault is not built | none yet | ⏳ |
| BLX-H6 | Extending an Account (optional) | Not extended: official clones only | none | ✅ by design |

## Drill (P8, done)
The whole L3 list ran in 34 s: the Client Vault was locked (COMPLETED/COMPLETED: [guard batch](https://sepolia.basescan.org/tx/0x137a0f110904eadd6c5ddb3592067a0df3c2833cd8f1e10d6ca0b9bb449fb3f4), [role batch](https://sepolia.basescan.org/tx/0x1b8a53c75032a0e1db830ffbf149d8895cbab85402ba5cd59119395293e9892f)), the attacker bot's two Base attempts were rejected ([NoPermission](https://sepolia.basescan.org/tx/0x2806e9e5898494d5f426505d6ab8e3dba48a66676a968f42fcffe76081ee2afd), [TargetNotWhitelisted](https://sepolia.basescan.org/tx/0x9cc67a2d11150ef706e6dabb9f4b928e82772a6d13fccc945a2e2532855284a4)), then the vault was re-armed. Labelled `drill`.

## Honest limits
- Bloxchain gates by target and selector, not by amount or recipient. `USDC.transfer` to anyone is one rule. We bound loss with a small float (Bunker Vault 3.5 USDC, Client Vault 1.9 USDC after the proof runs). See FEEDBACK item 2.
- The vault's authority is classical ECDSA (no on-chain post-quantum check). See FEEDBACK item 8.
- A pre-signed lockdown is bound to the owner's nonce and a deadline (D44), so it is re-signed right before each filmed take.
- The vault has no ERC-1271 (source read), so ENS cannot hold a signed consent for it.

## Corrections to older text
The earlier plan said a pre-signed lockdown goes stale after the next vault transaction (`txCounter`). The build disproved that (D44): it goes stale only by the owner's nonce or its deadline. Proof: [InvalidNonce, mined](https://sepolia.basescan.org/tx/0xaeeb55989f1d46fb176f6528838c1b86638fa4699f067652d8fe4c8faf3897db).
