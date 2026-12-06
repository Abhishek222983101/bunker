# Lane: guard, drill and alert (P8.1 - P8.7)

Status 6 Dec ~15:30 IST: **all sub-phases built and rehearsed on testnets.** The rehearsal ran the whole L3 list in 34 s (target under 120 s). Truth labels: `[OBSERVED]` = seen in a run.

## Status
| Sub-phase | State | Evidence (all drill-labelled) |
|---|---|---|
| P8.1 rotation | done, real | desk `0.0.11757048` rotated twice in place (AccountUpdate signed by old and new key): https://hashscan.io/testnet/transaction/0.0.11757048%401796548476.414488918 and https://hashscan.io/testnet/transaction/0.0.11757048%401796548916.105869230. Old keys `retired` in `agent_keys`; the two topics desk posts to got their submit key moved by the guard (topic admin); mirror shows the new key on both |
| P8.2 level reactions | done | `onLevel` in `packages/agents/src/guard/onLevel.ts` (L1 rotate, L2 caps, L3 exit + lockdown + ENS together, then the alert). Rehearsal: rotate, tighten, lockdown (Client Vault, COMPLETED/COMPLETED: https://sepolia.basescan.org/tx/0x137a0f110904eadd6c5ddb3592067a0df3c2833cd8f1e10d6ca0b9bb449fb3f4, https://sepolia.basescan.org/tx/0x1b8a53c75032a0e1db830ffbf149d8895cbab85402ba5cd59119395293e9892f), ENS evacuating (https://sepolia.etherscan.io/tx/0xa4e9efba9368c5c32f194989217c101dda1abf077b3177a2afbc43a507335992) all `done`; exit ended `needs_owner` (no phone-signed EXIT-1 pending) as allowed. Client Vault re-armed after (https://sepolia.basescan.org/tx/0xd334e2f5d614fce2867fba1d01b72507d9e5fc77a481c038c5a70e980c993be2, https://sepolia.basescan.org/tx/0x97b03a61dd3f82f0127c5f8de5532fbd5af5fb1f658db5456d12be054bdf61c8), ENS reset to `ok` |
| P8.3 attacker bot | done, 5/5 | `drill-attacker.ts --all`: (a) INVALID_SIGNATURE precheck with the retired desk key (JSON in kv `drill.attacker.evidence.a`; link = the rotation that retired it), (b) ScheduleCreate vault to attacker, pending and never executes https://hashscan.io/testnet/schedule/0.0.11760009, (c) self-approve `NoPermission` https://sepolia.basescan.org/tx/0x2806e9e5898494d5f426505d6ab8e3dba48a66676a968f42fcffe76081ee2afd, (d) `TargetNotWhitelisted` https://sepolia.basescan.org/tx/0x9cc67a2d11150ef706e6dabb9f4b928e82772a6d13fccc945a2e2532855284a4, (e) ENS setAddress with the watch key `EACUnauthorizedAccountRoles` https://sepolia.etherscan.io/tx/0x4b6f7ffb4357a6b36ca12bf7e0ca6ac5011493a94b799d528a1c41a3c35a1a27. Artefacts `drill.attacker.{a..e}` |
| P8.4 owner path | partly: regrow real, phone cancel is the owner's step | regrow: guard revealed generation 1 as `pq.key` (equals the earlier `pq.next`): https://sepolia.etherscan.io/tx/0x55a87349d018fe93315eb524843175694b0bedf3eb0297dab3a2443236dce3c8; owner committed generation 2 as `pq.next`: https://sepolia.etherscan.io/tx/0x9f468f7b1c329264dfc1b2560d099256a99aba3d96a4a27eaebf53ba090f5e9d. The phone cancel needs the owner on camera (below); not run here |
| P8.5 alert call | done, exactly one test call | `drill-call.ts`: status `queued`, number hash `29ab3231`, ledger 1 of 10. TwiML `<Say>` "This is Bunker. Threat level three. Your exit has fired and the vaults are locked. Open your key."; `<Play>` when `ALERT_CLIP_URL` (or `ALERT_AUDIO_URL`) is an https URL. Whether it rang and was heard is for the owner to confirm [VERIFY] |
| P8.6 `/drill` data + buttons | done | `GET /api/data/drill` (live, from kv `drill.state`), `POST /api/drill/[step]` (operator): server steps `level`, `rotate`, `tighten`, `exit`; `lockdown`, `ens`, `alert`, `owner-cancel`, `regrow`, `attacker` answer 501 with the laptop command (owner keys and Twilio env are local-only) |
| P8.7 judge call | built, not enabled | `POST /api/alert/judge` queues only. Fails closed `503 not_configured` until **`JUDGE_CODE`** is set in Vercel env. Dialing happens only on the laptop with `--judge-calls` |

Tests: `packages/agents/test/{alert,guard}.test.ts` (15 offline, pass): caps, no call without the flag, number never in ledger or result, judge queue rules, level reactions idempotent and failure-tolerant.

## How to run
```
pnpm tsx scripts/bloxchain/presign-lockdown.ts --fleet        # owner, right before a take (re-sign: the blob is bound to the owner nonce, D44)
pnpm tsx scripts/demo/drill-run.ts --call --lockdown fleet --owner-wait 120 --regrow --judge-calls
pnpm tsx scripts/demo/drill-run.ts --dry-call                 # rehearsal: no real call; --lockdown client
pnpm tsx scripts/demo/drill-run.ts --reset                    # ENS pq.status back to ok, drill override ended, state idle
pnpm tsx scripts/bloxchain/lockdown.ts --fleet --rearm        # owner: undo the lockdown on the demo vaults
pnpm tsx scripts/demo/drill-attacker.ts --all [--vault client]
pnpm tsx scripts/demo/drill-regrow-owner.ts                   # owner commits the next pq.next after the reveal
pnpm tsx scripts/demo/drill-run.ts --judge-calls --only-judge # dial queued judge requests
pnpm --filter @bunker/agents exec vitest run test/alert.test.ts test/guard.test.ts
```

## The owner's on-camera drill script
1. Before recording: `/key` open on the phone (airplane mode, brightness up), laptop on `/ceremony`, `OPERATOR_TOKEN` to hand. Run `presign-lockdown.ts --fleet` (owner key, one command) and keep the terminal.
2. `/ceremony`: Exit to sealed-1, amount **100** (50 to 100), Show request. Phone: scan, hold to approve (0.8 s), laptop reads the response: the schedule is pending, phone-signed, the guard has not signed.
3. Start the drill in the terminal: `pnpm tsx scripts/demo/drill-run.ts --call --lockdown fleet --owner-wait 120 --regrow` and show `/drill`. In order the page lights: level 3 (drill), rotate, caps, exit fired (guard signs, schedule executes), both vaults locked, ENS `evacuating`, the phone rings (answer it), and the attacker table fills with 5 rejections.
4. Owner cancel (see "Open issue 1"): `/ceremony`, Review a withdrawal, Ask to cancel, Show request, phone scans, hold to cancel. `owner-cancel` turns done with a BaseScan link while the attacker rows stay rejected: allowed and rejected side by side.
5. Regrow: the step reveals the next PQ key and goes `needs_owner`; run `drill-regrow-owner.ts` to commit the next `pq.next`.
6. After the take: `drill-run.ts --reset` and `lockdown.ts --fleet --rearm`.

## Decisions
- **Rotate `desk`, never `guard`.** The guard key sits in the vault KeyList (2 of 2 with the phone) and is the admin of the five topics; rotating it would lock the vault. `rotateKey("guard")` throws. Desk is the agent whose retired key the attacker uses (D36 wording: "from desk"). Topic submit keys follow a rotation (guard as admin signs `TopicUpdate`).
- **`cfo.caps` shape** (L2): `{ version, rule: "cfo-caps vN", multiplier, previous_multiplier, level, reason, drill, set_at, expires_at? }`. Tighten-only (`min` of the live multiplier and the target 0.5, version always bumps). A drill record lapses at `expires_at` (30 min), back to the owner's committed caps, never looser than those. **CFO lane: effective cap = committed cap x multiplier while unexpired.**
- **Lockdown is the guard path only**: it broadcasts the owner's sealed pre-signed blob and checks the owner nonce and deadline first; stale or missing becomes `needs_owner` with the presign command. The drill code never holds the owner key. Only the owner scripts (`presign-lockdown.ts`, `lockdown.ts --rearm`, `drill-regrow-owner.ts`) read `OWNER_KEY_FILE`.
- Exit step reads only a pending, phone-signed `EXIT-1` from the vault in `schedules` and fires it; none means `needs_owner`. No destination is ever built here.
- Attacker (c)/(d) run before the lockdown on the Bunker Vault (a locked vault would fail them for the wrong reason); the lockdown step waits for them. Default lockdown is `client`; `--lockdown fleet` locks both.
- Judge numbers are sealed with `KEY_ENCRYPTION_KEY` in kv until the laptop dials them, then deleted; the ledger keeps only a hash. Judge calls are inside `MAX_CALLS_TOTAL`, max 5, one per number; the hourly cap of 3 applies to the owner alert only.
- (b) uses 50 HBAR from the vault to a throwaway attacker address; the vault KeyList needs guard and phone, so it never executes (checked from the mirror after 6 s).

## Open issues and requests
1. **Owner cancel targets its own pending request, not the attacker's.** `createBloxRequest` (ceremony lane) opens a new withdrawal with the requester key. After a lockdown of that vault the requester is revoked, so `/ceremony` cannot create it. Either (a) do the cancel before the lockdown, or (b) `lockdown.ts --rearm` first, or (best) ceremony lane accepts `tx_id` and cancels the existing attacker withdrawal. The attacker's withdrawal (#12 and later, PENDING, labelled in `blox_events`) cannot be approved by any agent.
2. **Set `JUDGE_CODE` in Vercel** (and print it in the submission text); until then P8.7 answers 503.
3. Not deployed: the three routes need a deploy (main session). The relative imports mirror `/api/ceremony/fire`. The `next build` bundling of the SDK in the ceremony lane's open question may also affect `exit`/`rotate` steps on the server; the laptop CLI is unaffected.
4. `packages/agents/package.json` has no `./alert` export (not in my paths); code imports by relative path.
5. The CFO lane typecheck error `src/cfo/snapshot.ts` (`ChainlinkPrice`) is theirs; nothing in my paths fails.
6. BLX-Q3b (video) stays planned; MPA-H6 `winding-down` drill flag not built here.

## Risks
- Each rehearsal leaves one PENDING attacker withdrawal on the Bunker Vault (0.1 USDC to a throwaway address; only the phone can cancel or approve) and rotates desk again (a new `agent_keys` row, small HBAR fee).
- A pre-signed lockdown goes stale after any owner meta-tx (rearm included): presign again right before each take.
- ENS `pq.status` stays `evacuating` until `--reset`; the drill level override expires in 10 min.
- The call was placed once; judge calls and the real take add to the 10-call ledger (1 used).
