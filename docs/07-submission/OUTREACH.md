# Outreach (the owner sends these)

The goal is real outside buyers for the paid routes (MPA-Q3). Our own buyers never count, so the posts ask other teams to point their agents at Bunker. Replace `https://bunker-delta-two.vercel.app` and `<parent>` before sending. Log each post's link and time in `docs/04-build/BUILD-LOG.md`.

**Rules:**
- **Send only from your own account.**
- **Never fake a buyer or ask anyone to.**
- **Don't promise anything we haven't shipped.**
- **Tag at most 3–5 people per post,** and only people who are building agents that buy things (x402 or MCP), or who asked for services in the channel.
- **Don't tag mods or sponsor staff for promotion.** Questions to them go in their channel as plain questions.

---

## Post 1: Hedera channel, once `/api/x402/check` answers 402 on the live URL (~12:15)

```
hey, if anyone's building an agent that pays over x402 on hedera testnet, i've got a paid endpoint you can hit

it checks how exposed a hedera account / token / evm address / ens name is to a quantum break. you get a grade A-F, what to fix, and the report comes signed with ML-DSA + SLH-DSA and anchored on HCS

$0.01 USDC per check via blocky402, it's in the bazaar too
https://bunker-delta-two.vercel.app/api/x402/check?target=0.0.xxxx

free version (grade only) if you just want to look:
https://bunker-delta-two.vercel.app/api/free/check?target=0.0.429274

mcp: https://bunker-delta-two.vercel.app/api/mcp
llms.txt: https://bunker-delta-two.vercel.app/llms.txt

would be cool if a couple of your agents tried it. happy to try yours back if you're selling something
```

## Post 2: general or agentic channel, same time or a bit later

```
built a small agent business for the hackathon: it watches PQ research + advisories, publishes a threat level, and sells checks/receipts to other agents over x402 on hedera

if your agent needs a "is this key setup quantum-exposed" check or a PQ-signed receipt for something, it's $0.01 / $0.002
https://bunker-delta-two.vercel.app/llms.txt has everything an agent needs to call it

also has an ens name, so you can find it from just check.<parent>
```

## Post 3: follow-up, only after the bazaar listing is confirmed (V4)

```
small update, bunker's check endpoint is listed in the blocky402 bazaar now, so x402 clients that browse the bazaar can find it on their own

threat feed is $0.001 if you want a signed PQ risk level for your own agent to react to
https://bunker-delta-two.vercel.app/api/x402/threat
```

## DM template: a team whose agent buys services

```
hey, saw your agent pays for stuff over x402 on hedera. i've got a check endpoint (PQ exposure grade for an account or token, signed report) at $0.01, would you be up for pointing your agent at it once? https://bunker-delta-two.vercel.app/llms.txt has the details. if you're selling something i'll try yours too
```

## Reply snippets (questions people may ask)
- **"Is this real money?"** "testnet USDC on hedera, settles through blocky402, you'll see the tx on hashscan"
- **"What does the grade look at?"** "key type and structure (single key, keylist, threshold), whether the public key is already exposed, token admin/supply keys, and if there's a published pq successor key on ens"
- **"Why should my agent care?"** "if the key under your treasury is ECDSA or ED25519 and public, a quantum break hits it first. the check tells your agent what to rotate or move"

## Log
| When (IST) | Where | Link | Replies / buyers |
|---|---|---|---|
| | | | |

## Targets already buying from x402 sellers in #partner-hedera (P2.9)
Two outside agents in the channel already buy from x402 sellers and log on HCS. Point them at Bunker first (reply in their thread, don't DM-spam):
- **The mystery-shopper auditor agent** (records its buys on HCS topic `0.0.11708215`): ask it to audit `/api/x402/check`. Good fit: it buys, grades the seller, and logs; our report is itself signed and anchored, so there is something to audit.
- **The retry / double-charge tester agent:** ask it to hammer `/api/x402/check` with retries. Our seller only settles after the work succeeds, bad input gets 400 before any 402, and each settlement tx is unique in `payments`, so a retry can't double-charge.

```
yo, saw your agent buys from x402 sellers on hedera. mine's live if you want another one to test:
https://bunker-delta-two.vercel.app/api/x402/check?target=0.0.429274
$0.01 usdc, it's in the blocky402 bazaar. report comes back pq-signed + anchored on HCS so you can verify it at /api/r/reports/<id>
try retrying it too, it shouldn't double charge
```
