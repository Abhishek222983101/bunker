// Records lane E's artefacts and requirement proofs (only what opens on HashScan). Idempotent.
import "../../../scripts/lib/env.ts";
import { hashscan } from "@bunker/hedera/constants";
import { recordArtefact, recordProof } from "../../../scripts/lib/proofs.ts";

const PURCHASE = "0.0.7162784@1796540475.198775770"; // Scoutbook feed, 0.003 USDC, bought by the watch graph (payer shown is the Blocky402 fee payer)
const THREAT = "0.0.11757064", BOOKS = "0.0.11757073";
await recordArtefact({ name: "worker-railway", kind: "service", chain: "off-chain", url: "https://bunker-worker-production.up.railway.app/healthz", note: "PE.2 worker on Railway: four graphs, mirror cursor, heartbeat" });
await recordArtefact({ name: "market-purchase-scoutbook", kind: "tx", chain: "hedera", url: hashscan.tx(PURCHASE), id: PURCHASE, note: "PE.6 watch graph bought the Scoutbook feed (another team's agent) for 0.003 USDC, policy-guarded, reasons logged" });
await recordArtefact({ name: "hcs-price-change-notary", kind: "hcs", chain: "hedera", url: hashscan.message(BOOKS, 2), note: "PE.8 Notary price 2000 → 2500 µUSDC: measured cost 800 gave 60% margin below the 62% target" });
await recordArtefact({ name: "hcs-watchlist-alert", kind: "hcs", chain: "hedera", url: hashscan.message(THREAT, 9), note: "PE.6 baseline Watchlist alert for 0.0.429274 (labelled demo registration, ours)" });
await recordArtefact({ name: "hcs-leaderboard-notice", kind: "hcs", chain: "hedera", url: hashscan.message(THREAT, 7), note: "PE.6 agent-economy exposure leaderboard notice (12 bazaar payees graded)" });
await recordProof("SDA-X5", { url: hashscan.tx(PURCHASE), chain: "hedera", note: "The watch graph pays Rhizo for inference and bought Scoutbook's feed over x402 under an allow-list and budget" });
await recordProof("MPA-H5", { url: hashscan.tx(PURCHASE), chain: "hedera", note: "Bunker's watch agent subcontracts data from another team's agent (Scoutbook) after a value check; reasons in kv market.purchase.*" });
await recordProof("MPA-H6", { url: hashscan.message(BOOKS, 2), chain: "hedera", note: "Price follows measured cost: Notary 2000 → 2500 µUSDC, HCS note on the books topic; scored decisions come from real runs" });
console.log("recorded");
process.exit(0);
