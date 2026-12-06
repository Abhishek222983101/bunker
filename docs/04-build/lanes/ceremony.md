# Lane: ceremony (P6.1 - P6.8)

Status 6 Dec ~14:50 IST. Everything below was run end to end with a **simulated phone** (test seed `32 x 0x07`, never the owner's seed). The owner's real-phone pass is still to do (see "How to run it").

## Status

| Sub-phase | State | Evidence |
|---|---|---|
| P6.1 vault + sealed | done (real phone pairing) | vault 0.0.11758134 (KeyList guard + phone, 2 of 2, 100 HBAR, 2 USDC); sealed-1 0.0.11758135, sealed-2 0.0.11758139 hollow (key null). Script `scripts/setup/hedera-vault.ts`; ids in `hedera.registry` kv |
| P6.2 request builder | done | `POST /api/ceremony/request` (operator). Exit request is 539 B in one QR. kinds `exit.commit`, `proposal`, `blox.review` |
| P6.3 phone scan + decode | done | `/key` > Scan a request. Decodes the frozen ScheduleCreate from the signed body bytes, plain words, policy (own exit list, typed confirm otherwise, auto-refuse) |
| P6.4 sign + animate | done | hold 0.8 s (DESIGN-SYSTEM §9), ECDSA then ML-DSA-65 then SLH-DSA-128s with stage list, 11,279 B response, 29 fragments at 400 B, 4/8/12 fps, step mode |
| P6.5 laptop read + submit | done | `/ceremony` zxing-wasm reads the phone, `POST /api/ceremony/submit` verifies all 3 families, desk pays (D35), guard anchors on HCS `ceremony` |
| P6.6 fire | done | `fireExit` (packages/agents/src/guard/fire.ts), `POST /api/ceremony/fire` |
| P6.7 phone as REVIEWER | done with simulated phone | a pending withdrawal cancelled and another approved by the test phone through `/ceremony`. REVIEWER is now moved to the REAL phone address (both vaults) |
| P6.8 pre-rotation | done (written by the ENS lane, checked here) | `scripts/demo/ceremony-pqnext.ts`: ENS `pq.next` of key.bunkerdesk.eth equals the phone's generation-1 commitment |

Proofs recorded (artefacts + rows): SDA-X2, SDA-H1, BLX-H4, artefacts `vault`, `sealed-1`, `sealed-2`, `ceremony-test-*`, `ceremony-pq-next-check`. Test schedules: exit pending then executed (`ceremony-test-exit-*`), proposal left pending (`ceremony-test-proposal-schedule`). Test vault `ceremony-test-vault` is labelled test.

## How it works

- Request (laptop to phone): JSON `{v,id,kind,chain,body_hex,summary,request_hash,exp[,review]}`. For Hedera `body_hex` is the **unsigned frozen Transaction** (one node 0.0.3, validStart = now + 10 s, validDuration 180 s). The phone decodes it, shows what IT decoded (the `summary` is labelled "not checked") and signs exactly `signableTransactionBodyBytes` of that transaction.
- Destination is written as the **EVM alias** of the sealed account inside the scheduled transfer, so the phone checks it against its own derived addresses offline.
- Response (phone to laptop): binary frame `BKR1 | decision | time | request_hash | secp sig | ML-DSA sig | SLH-DSA sig` in a bc-ur `bytes` fountain. The attestation both PQ keys sign is `{request_hash, decision, body_sha384}` (kind `ceremony`); the server recomputes `body_sha384` itself.
- Server verification: ECDSA over keccak256(body) against the paired phone key (D36 `signHederaEcdsa`), then `verifyEnvelope` with `requireSlh`. Only then is the phone signature added and desk executes.
- Hedera schedule is created with a 60-day expiry, `waitForExpiry=false`. Pending shows the phone signature; the vault needs the guard's second signature.
- Blox review: digest from `reviewMeta` + `phoneRequest`; the phone signs the raw 32-byte digest (65 B r||s||v); the server recovers the address and requires it equals the pairing `evm_reviewer`, then `submitPhoneSignature`.

## Decisions (labelled)

- **[OBSERVED]** Hold-to-approve is 0.8 s, from DESIGN-SYSTEM §9 (plan text said 1.5 s). Constant `ms` in `HoldButton`.
- **[OBSERVED]** `Transaction.fromBytes` on a ScheduleCreate loses `expirationTime` in the SDK's decoded view; the bytes (and the signature) are intact. The phone therefore does not display the 60-day schedule expiry.
- **[V10, OBSERVED]** For `blox.review` the phone receives only the digest, so it cannot verify that the digest binds the displayed withdrawal. It says **"Unverifiable"**; cancelling needs only the hold, approving needs typing the last 4 hex characters of the digest. README limit: "the phone signs a digest it cannot independently tie to the request; review in person".
- Funding of the vault came from `cfo` (owner-labelled seed, not a CFO decision). Desk is payer of every exit ScheduleCreate.
- The proposal path (`Transfer vault to cfo`) is signable only after a typed confirmation of the destination's last 4 characters.
- No schema changes; `ceremonies`, `schedules`, `kv` only. Test profile data lives in kv `ceremony.test` (test vault + test pairing).

## Open questions / limits

- **Prod bundling [VERIFY, needs main session]:** in a `next build` + `next start` server, `Transaction.fromBytes` on a ScheduleCreate throws `Cannot read properties of undefined (reading 'encode')` (the SDK's proto namespace is mis-bundled). `/api/ceremony/submit` fails there; dev server and `tsx` work. The phone (browser bundle) works under the real strict CSP in the production build. Proposed fix, not yet verified: add `serverExternalPackages: ["@hiero-ledger/sdk"]` to `apps/web/next.config.ts`, rebuild, rerun `CEREMONY_BASE=http://localhost:PORT CEREMONY_STRICT_CSP=1 pnpm tsx scripts/demo/ceremony-e2e.ts`.
- `@bunker/hedera` and `@bunker/agents` have no `./schedule`, `./vault`, `./guard` subpath exports; the code imports them by relative path. Adding the exports is a trivial follow-up.
- Scan speed on a real phone camera is unmeasured (`BarcodeDetector` on Android Chrome, `jsqr` otherwise). The laptop has no webcam: use **Capture a window** with scrcpy (9 fragments in 3 s measured before; 29 fragments of the ceremony response were read in about 14 s in the headless test).
- SLH-DSA signing is slow on a busy laptop (about 17 s in Node under load); expect 5 to 15 s on the phone. The request window is 190 s in total.
- The approve path of Bloxchain: the simulated approve completed the 0.1 USDC withdrawal (COMPLETED). It is not a drill step.

## How to run the ceremony with the real phone (on camera)

Pre-flight: `/key` installed and opened once online (service worker), screen brightness up, phone in airplane mode, laptop on the deployed or local `/ceremony`, `OPERATOR_TOKEN` at hand, scrcpy mirroring the phone.

1. Laptop `/ceremony`: Phone = **Owner phone**, type **Exit to sealed-1**, amount **1** for the test (the real exit is 100 for the drill), paste the operator token, **Show request**. One QR and a 3 minute countdown appear.
2. Phone: open Bunker Key, enter the PIN, **Scan a request**, point at the laptop QR. It shows `1 HBAR to your sealed account 1`, the full address in 4-character blocks, and "an exit you created".
3. Hold **Hold to approve** for under a second. Signing shows ECDSA, ML-DSA-65, SLH-DSA-128s. Then **Signed** and the animated QR (about 29 frames).
4. Laptop: **Capture a window** (pick the scrcpy window; or **Use the camera** if you have one). Fragments fill; Verify lists three green rows; Result says the schedule is pending, phone signed, guard has not. Open the HashScan link: the schedule shows the phone signature and no execution.
5. Click **Fire the exit (test)** (in the drill the guard fires it): guard signs, the transfer to sealed-1 executes. For the real exit repeat with amount 100 and let the drill's guard fire it.
6. Blox review (REVIEWER is now the real phone): create a PENDING withdrawal first with `scripts/bloxchain/phone-rehearsal.ts`-style `requestWithdrawal` (or let `/ceremony` do it: type **Review a withdrawal**, **Ask to cancel**, Show request; it creates the pending request itself). Phone: scan, read "Unverifiable", hold to cancel. Laptop: result "Cancelled by the phone", BaseScan link.
7. If the camera scan is flaky: raise brightness, use the **250 B** option (Smaller codes), or paste the request text on the phone and paste the response text on the laptop. If the animated QR fails entirely, the plan's fallback is a single QR with the secp256k1 signature plus sha384 of the attestation (not built; not needed so far).

## Test tooling

- `pnpm exec vitest run lib/ceremony` in `apps/web`: payload round trip, 539 B request, response frame, policy, 3-family verify and tamper, EVM review recovery.
- `pnpm tsx scripts/demo/ceremony-sim.ts [--kind proposal] [--amount 1] [--fire]`: headless simulated phone against the live testnet (test profile).
- `pnpm tsx scripts/demo/ceremony-e2e.ts [--fire] [--blox cancel|approve]`: Playwright, phone 390 px + laptop 1440 px, the laptop decodes the phone's real animated QR with zxing-wasm. Needs a dev server on :3101 (CSP bypassed) or `CEREMONY_BASE` + `CEREMONY_STRICT_CSP=1` against a production server.
- `pnpm tsx scripts/demo/ceremony-record.ts`, `ceremony-pqnext.ts`, `ceremony-testvault.ts` (one-off).

## P6.7 addendum (6 Dec, fix BLX-H4): the phone cancels an EXISTING pending request

`/ceremony` > **Review a withdrawal** > **Review a pending Bloxchain request** > **Load pending requests (Bunker Vault)** lists PENDING requests (`GET /api/ceremony/pending?vault=bunker`, operator token, reads through `listPending` in `packages/bloxchain/src/requests.ts` as the broadcaster, which holds a role). Pick one (`tx_id`), **Show request**: `POST /api/ceremony/request {kind:"blox.review", op, vault:"bunker", tx_id}` builds the meta-cancel digest for exactly that tx_id (no new withdrawal is opened). The phone side is unchanged (it signs the raw digest; strict CSP, no network). `Open a new test one` keeps the old behaviour (client vault). Verified with a simulated phone: `pnpm tsx scripts/demo/ceremony-blox-pending.ts [txId]` (needs the dev server on :3101): list, request binds #12, three signature families verify. The broadcast is refused because the Bunker Vault REVIEWER is the real phone, so the test phone cannot cancel it (that is the point).

Owner steps for the real-phone cancel on camera (drill attacker's withdrawal, REVIEWER = real phone):
1. Make sure a PENDING withdrawal exists on the Bunker Vault: `pnpm tsx scripts/demo/drill-attacker.ts --all` (leaves #N PENDING, 0.1 USDC), unless #11/#12 are still pending.
2. Laptop `/ceremony`: Phone = Owner phone, **Review a withdrawal**, **Ask to cancel**, **Review a pending Bloxchain request**, paste the operator token, **Load pending requests**, pick the attacker's #N, **Show request**.
3. Phone (airplane mode): Bunker Key, PIN, **Scan a request**. It reads "Unverifiable" and `Pending request #N`; hold to cancel (under a second). Animated QR appears.
4. Laptop: Capture a window (scrcpy) to read it. Result: "Cancelled by the phone" with the BaseScan link.
5. Record: `pnpm tsx scripts/setup/record-p2.ts "row|BLX-H4|base-sepolia||<basescan cancel tx url>|Real phone (Bunker Key, offline) cancelled the drill attacker's pending withdrawal #N on the Bunker Vault via meta-cancel; vault checked the signature on-chain" && pnpm proofs:sync`.

## P9b UI redesign (6 Dec, lane C)

- `/ceremony`: animated explainer (laptop, offline phone, three signatures, animated QR, verify, Hedera schedule 1 of 2, guard at L3, vault to sealed-1), proof strip (schedule 0.0.11759370, HCS message 8), three path cards: Watch it (`public/ceremony/recording.mp4` if present, else looping replay of the real run), Try it without a phone (`components/ceremony/VirtualPhone.tsx`, SIMULATION, throwaway keys, same sign/verify code, never submits), Run it for real (existing logic, mode cards, phone mock, "How the laptop reads the phone": camera, scrcpy 4-step, paste). A captured pairing code now shows an amber hint instead of the red mismatch. Emits `bunker:step-done`.
- `/key`: home is one huge "Scan a request" button with "Paired with this laptop"; "Show pairing code" moved under "Settings / pair again". SW cache is `bunker-key-v3`.
- `/drill`: DRILL banner, animated architecture diagram driven by `/api/data/drill`, "Replay last drill".

## Judge mode (6 Dec, lane J)

Judges run a REAL ceremony without the operator token. `/ceremony` > "Run it for real" now asks "I'm a judge" or "Owner" (owner flow unchanged).

Flow (UI `components/ceremony/JudgeFlow.tsx`, routes `app/api/ceremony/judge/{session,pair,sandbox,request,submit,fire}`, logic `lib/ceremony/judge.ts`):
1. Enter the judge code (`JUDGE_CODE`, same constant-time check as the judge call-me).
2. Phone: the judge opens `/key` on their own phone and the laptop captures the pairing code (camera / scrcpy / paste), or uses the in-browser virtual phone (SIMULATION-KEY, throwaway seed in sessionStorage; real signing code, real chain run). Pairing is stored at kv `judge.pairing.<session>`, never `pairing`.
3. Sandbox: new Hedera testnet account, key = 2-of-2 KeyList [guard, judge phone secp256k1], memo `bunker:JUDGE SANDBOX vault`, 0.5 HBAR from cfo (the funder the setup scripts use; the owner key is never on the server). The exit destination is the judge phone's own sealed-1 hollow account (0.1 HBAR to open it), so it is clearly not the owner's exit. Row: kv `judge.sandbox.<session>`.
4. Request: `createRequest` with a judge context (same payload builder, `exit.commit`, 0.1 HBAR fixed, memo `JUDGE-SANDBOX EXIT`, summary prefixed `JUDGE SANDBOX:`). Phone signs ECDSA + ML-DSA-65 + SLH-DSA; `submitResponse` (same verify + submit code) loads the judge pairing, writes `judge: true` in the ceremony and schedule rows and posts the HCS record with `x.judge = true`.
5. Fire as a drill: guard ScheduleSign on that session's own schedule only (`fireExit`), schedule row marked `drill: true, judge: true`, second HCS record `kind exit.fired`, `d: true`, `x.judge`.

Limits (in code, `lib/ceremony/judge.ts` + `lib/server/judge-gate.ts`): JUDGE_CODE on every call (Bearer or `x-judge-code`; session id in `x-judge-session`); never logged; fail closed when unset; 1 sandbox per session; MAX_SANDBOXES = 12 in total (counted from kv rows); per-IP rate limit per bucket (sandbox 10/h, request/submit 30/h, fire 20/h, others 200/h); amount, destination and memo fixed server-side; 3-minute request window; a submit is refused unless the ceremony belongs to the caller's session. Owner routes and `ceremony.test.ts` are untouched. `createVault` got an optional `memo` parameter.

Proof links: see the run record below (filled after the end-to-end run).
