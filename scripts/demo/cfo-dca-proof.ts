// Records SDA-H3 (Smart DCA) with every tranche link (swap tx + HCS anchor). Re-run is idempotent.
import "../lib/env.ts";
import { recordProof } from "../lib/proofs.ts";
const T = "https://hashscan.io/testnet/transaction/";
const M = "https://hashscan.io/testnet/topic/0.0.11757070/message/";
await recordProof("SDA-H3", {
  url: `${M}15`, chain: "hedera",
  note: "Smart DCA: de-risk tranches at real L2 sized by threat level x pool/Chainlink volatility, capped by kv cfo.caps, slippage under 1%, three real HBAR to USDC swaps on SaucerSwap V2 (0.25 HBAR each, 25 s to 3 min apart), each a PQ-signed decision of kind cfo.dca on the HCS decisions topic; one drill-labelled L0 accumulate tranche (USDC to HBAR) proves the other direction. Runs on a worker timer",
  links: [
    { label: "tranche 1 swap", url: `${T}0.0.11757056%401796557197.721466850`, chain: "hedera" },
    { label: "tranche 1 decision on HCS", url: `${M}14`, chain: "hedera" },
    { label: "tranche 2 swap", url: `${T}0.0.11757056%401796557406.022062261`, chain: "hedera" },
    { label: "tranche 3 swap", url: `${T}0.0.11757056%401796557570.569008019`, chain: "hedera" },
    { label: "tranche 3 decision on HCS", url: `${M}16`, chain: "hedera" },
    { label: "drill L0 accumulate swap (USDC to HBAR, drill: true)", url: `${T}0.0.11757056%401796557641.375000483`, chain: "hedera" },
    { label: "drill accumulate decision on HCS", url: `${M}17`, chain: "hedera" },
  ],
});
console.log("recorded");
process.exit(0);
