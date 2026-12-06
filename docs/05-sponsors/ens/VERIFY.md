# ENS: check it yourself in five minutes

No keys needed. Network: Sepolia. Parent: `bunkerdesk.eth`.

## 1. Look at the names
| Open | What you should see |
|---|---|
| https://sepolia.app.ens.domains/bunkerdesk.eth | The parent, registered |
| https://sepolia.app.ens.domains/check.bunkerdesk.eth | Records: endpoints, `agent-registration[...]`, `accounts`, `payment-preference`, `pq.*` |
| https://sepolia.app.ens.domains/watch.bunkerdesk.eth | `threat.level` written by the watch agent's own key |
| https://sepolia.app.ens.domains/key.bunkerdesk.eth | `pq.next` equal to the phone's generation-1 commitment |

## 2. Live data from our app
```bash
curl -s https://bunker-delta-two.vercel.app/api/data/ens                                  # fleet, EAC matrix, tx links
curl -s "https://bunker-delta-two.vercel.app/api/data/ens?name=check.bunkerdesk.eth"      # full verified profile
curl -s "https://bunker-delta-two.vercel.app/.well-known/agent-registration.json?agent=check"  # ERC-8004 agentURI file (registry to name)
```

## 3. EAC: allowed and forbidden, on-chain
| What | Link |
|---|---|
| Allowed: `watch` writes `threat.level` | https://sepolia.etherscan.io/tx/0x94043776cfac99ee9c5c76fb75be1373f39c60b1a560ef066df1cba3a2775b5c |
| Forbidden: `watch` writes `pq.next` (reverts `EACUnauthorizedAccountRoles`) | https://sepolia.etherscan.io/tx/0xa498fd0f376af503de15610fb4e6a91dd9f6a6bab5b104e8d29bb90f66130947 |
| Forbidden: `watch` writes `addr(60)` | https://sepolia.etherscan.io/tx/0x95427c407143cc3ed2111d2b1f644e9ced5c3b31d9d5dffc5f95bff1770bdd83 |
| Drill: stolen `watch` key tries `setAddress` | https://sepolia.etherscan.io/tx/0x4b6f7ffb4357a6b36ca12bf7e0ca6ac5011493a94b799d528a1c41a3c35a1a27 |

## 4. Two-way link to the registry
Registry to name: the ERC-8004 registration (`agentId` 501) on Hedera testnet: https://hashscan.io/testnet/transaction/0xc537850512fae2b9bae482ecbfea0d36c21f1e18004977c35e65bef158429d61. Name to registry: the ENSIP-25 text on `check`: https://sepolia.etherscan.io/tx/0xc3cb592ec3802234c119aaf60bfa4fa45f9faf23cf28687d2708a1e60a408856.

## 5. Fleet: spawn, prune, regrow (labelled TEST CUSTOMER)
[spawn](https://sepolia.etherscan.io/tx/0x870c7dcecf6c891c51d27b43217ae0397db72c5098e7ddb33cb38720ff9510ae) · [prune](https://sepolia.etherscan.io/tx/0x316b396c6f7b2ffc7d123774bed43a459da4019870a4e9611d98916c3cc1f12b) · [regrow](https://sepolia.etherscan.io/tx/0xe77347a6d578f40b968a548b64dd03be407681fe1795a01e4b9df1c85acb36de)

## 6. Run the cold agent (the strongest check)
```bash
pnpm install
pnpm cold-agent check.bunkerdesk.eth   # resolve, verify, read the 402 challenge; exit 0 = pass
```
It starts from the name only and reads everything else from ENS and the chain. It does not pay (no-paid-calls rule). Whether it needs any `.env` value is `[VERIFY]` on a fresh clone.

## 7. An outside agent found through ENS
Our desk read an outside team's auditor endpoint from `auditor.mysteryshopper-x402.eth` and paid its report 0.002 USDC: https://hashscan.io/testnet/transaction/0.0.9185802%401796549402.051958915
