// Records the P7.7-fallback artefacts (SaucerSwap V2 LP range guard). Idempotent by name.
import "../lib/env.ts";
import { recordArtefact } from "../lib/proofs.ts";
const T = "https://hashscan.io/testnet/transaction/";
const M = "https://hashscan.io/testnet/topic/0.0.11757070/message/";
const base = { kind: "tx", chain: "hedera-testnet" };
await recordArtefact({ ...base, name: "cfo-lp-open", url: `${T}0.0.11757056%401796558050.385747767`, note: "SaucerSwap V2 position #567 minted by the CFO (USDC 0.0.5449 / WHBAR 0.3%, ticks 42720 to 42900): the live position for the range guard (P7.7 fallback; Bonzo blocked upstream). Decision on HCS message 18" });
await recordArtefact({ ...base, name: "cfo-lp-guard-exit", url: `${T}0.0.11757056%401796558310.047580556`, note: "LP range guard exit, DRILL-labelled trigger (threat L3 override, drill: true): decreaseLiquidity(all) + collect + burn, proceeds to the CFO's own account. Decision on HCS message 20. A price-based trigger could not be fired live: a 0.45 HBAR sell moved the deep V2 pool by 1 tick (tx 0.0.11757056@1796558214.578709928)" });
await recordArtefact({ ...base, name: "cfo-lp-guard-exit-first-try", url: `${T}0.0.11757056%401796558251.295546977`, note: "first exit attempt REVERTED (burn needs an NFT allowance for the position manager); recorded honestly as a HOLD decision, HCS message 19; fixed by approving the NFT first (success tx above)" });
await recordArtefact({ ...base, name: "cfo-lp-hcs-open", kind: "hcs", url: `${M}18`, note: "CFO decision anchor, kind cfo.lp_open" });
console.log("recorded");
process.exit(0);
