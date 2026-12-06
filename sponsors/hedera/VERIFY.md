# Hedera: check it yourself in five minutes

No keys needed for steps 1 to 5. Network: Hedera testnet. HashScan: https://hashscan.io/testnet

## 1. Accounts and topics
| Open | What you should see |
|---|---|
| [desk 0.0.11757048](https://hashscan.io/testnet/account/0.0.11757048) | Incoming USDC from x402 settlements (the facilitator `0.0.7162784` pays fees) and outgoing to Rhizo |
| [vault 0.0.11758134](https://hashscan.io/testnet/account/0.0.11758134) | KeyList, threshold 2 (guard plus the phone) |
| [sealed-1 0.0.11758135](https://hashscan.io/testnet/account/0.0.11758135) | Hollow account; key null, never signed; received the 1 HBAR exit |
| [threat topic](https://hashscan.io/testnet/topic/0.0.11757064), [reports](https://hashscan.io/testnet/topic/0.0.11757068), [books](https://hashscan.io/testnet/topic/0.0.11757073), [ceremony](https://hashscan.io/testnet/topic/0.0.11757074) | Signed JSON anchors with sequence numbers |

## 2. The real-phone exit
Open [schedule 0.0.11759370](https://hashscan.io/testnet/schedule/0.0.11759370): signed by the phone's key, then executed after the guard's [ScheduleSign](https://hashscan.io/testnet/transaction/0.0.11757057%401796545766.788209165). The [HCS ceremony message 8](https://hashscan.io/testnet/topic/0.0.11757074/message/8) holds the anchor of the three-signature record.

## 3. The books (MPA)
```bash
curl -s https://bunker-delta-two.vercel.app/api/data/books | head -c 1500     # every line from the mirror node, outside vs ours apart
curl -s https://bunker-delta-two.vercel.app/api/data/agents | head -c 1500    # economics.break_even, leaderboard, interrupts
```
Outside buyer: https://hashscan.io/testnet/transaction/0.0.7162784@1796546709.196266493 (an outside team's auditor agent bought a Check). Bunker buying from them: https://hashscan.io/testnet/transaction/0.0.9185802%401796549402.051958915.

## 4. Discovery
```bash
curl -s https://bunker-delta-two.vercel.app/llms.txt
curl -s https://bunker-delta-two.vercel.app/.well-known/ucp
curl -s https://bunker-delta-two.vercel.app/.well-known/agent-card.json
curl -s "https://bunker-delta-two.vercel.app/api/free/check?target=0.0.429274"   # free grade, no payment
curl -si "https://bunker-delta-two.vercel.app/api/x402/check?target=0.0.429274" | head -20   # expect HTTP 402 with a PAYMENT-REQUIRED header
curl -s https://api.testnet.blocky402.com/discovery/resources                     # our Check route is listed in the bazaar
```

## 5. Live threat level and status
```bash
curl -s https://bunker-delta-two.vercel.app/api/data/threat
curl -s https://bunker-delta-two.vercel.app/api/data/status       # heartbeat, worker age
curl -s https://bunker-worker-production.up.railway.app/healthz
curl -s https://bunker-delta-two.vercel.app/api/data/drill
```

## 6. Buy a Check yourself (testnet USDC, about $0.01)
The account must be associated with USDC `0.0.429274` and hold at least $0.01 of it (Circle faucet, "Hedera Testnet").
```bash
HEDERA_ACCOUNT_ID=0.0.<your-account> HEDERA_PRIVATE_KEY_ECDSA=<your-key> \
  pnpm tsx scripts/demo/buy-check.ts --target 0.0.429274 --url https://bunker-delta-two.vercel.app/api/x402/check
```
The plan named `scripts/demo/buy-check.ts`; it is not in the repo at the time of writing, so use `scripts/demo/outside-buyer.ts` as the reference buyer or any x402 v2 client for `hedera:testnet`. `[VERIFY]`. Never paste a real key into a shared place.

## 7. CFO decision and swap
[SaucerSwap swap](https://hashscan.io/testnet/transaction/0.0.11757056%401796549086.500860913) and its [decision on HCS (seq 3)](https://hashscan.io/testnet/topic/0.0.11757070/message/3); more decisions: [seq 4](https://hashscan.io/testnet/topic/0.0.11757070/message/4), [5](https://hashscan.io/testnet/topic/0.0.11757070/message/5), [6 (drill)](https://hashscan.io/testnet/topic/0.0.11757070/message/6), [12 (drill)](https://hashscan.io/testnet/topic/0.0.11757070/message/12). Bonzo deposit reverts: [USDC](https://hashscan.io/testnet/transaction/0.0.11757056%401796548369.401569344), [WHBAR](https://hashscan.io/testnet/transaction/0.0.11757056%401796548459.030454395).
```bash
curl -s https://bunker-delta-two.vercel.app/api/data/decisions   # decision records
curl -s https://bunker-delta-two.vercel.app/api/data/cfo         # snapshot, Bonzo simulation
```

## 8. Drill evidence (labelled)
[Rotation 1](https://hashscan.io/testnet/transaction/0.0.11757048%401796548476.414488918) and [rotation 2](https://hashscan.io/testnet/transaction/0.0.11757048%401796548916.105869230) of the live desk account; [attacker's vault-to-attacker schedule, pending, never executes](https://hashscan.io/testnet/schedule/0.0.11760009).

## 9. Rerun the footprint
```bash
pnpm install
pnpm doctor          # on-chain footprint check (needs the repo .env)
pnpm sponsor:check --track hedera   # [VERIFY] flag name
```
