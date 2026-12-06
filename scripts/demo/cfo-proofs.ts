// Records the CFO proofs (rows SDA-Q1, SDA-X3, SDA-X4, SDA-H2 + artefacts). Re-runnable.
import "../lib/env.ts";
import { recordProof, recordArtefact } from "../lib/proofs.ts";
const hs = (id: string) => `https://hashscan.io/testnet/transaction/${encodeURIComponent(id)}`;
const msg = (n: number) => `https://hashscan.io/testnet/topic/0.0.11757070/message/${n}`;
const swap = hs("0.0.11757056@1796549086.500860913");
await recordProof("SDA-Q1", { url: swap, chain: "hedera-testnet", note: "CFO graph run: HCS level L2 → LLM chose SWAP_HBAR_TO_USDC 25% → policy clipped → SaucerSwap V2 router swap of 4.55 HBAR for 6.264327 USDC (0.0.5449), scored +1 against the QuoterV2 quote. Bonzo deposit is vetoed by its simulation (the live pool reverts CALLER_NOT_AUTHORIZED for every caller since ~5 Dec)",
  links: [{ label: "decision envelope on HCS decisions (seq 3)", url: msg(3) }, { label: "Bonzo deposit reverted (USDC), evidence", url: hs("0.0.11757056@1796548369.401569344") }, { label: "Bonzo deposit reverted (WHBAR), evidence", url: hs("0.0.11757056@1796548459.030454395") }] });
await recordProof("SDA-X3", { url: msg(3), chain: "hedera-testnet", note: "every CFO decision is a PQ-signed envelope (ML-DSA-65 + SLH-DSA) anchored on the HCS decisions topic with inputs, options, rejected alternatives, expected value, policy checks and tx ids; full record at /api/data/decisions?id=", links: [3, 4, 5, 6, 12].map((n) => ({ label: `decision anchor seq ${n}`, url: msg(n) })) });
await recordProof("SDA-X4", { url: msg(6), chain: "hedera-testnet", note: "watch → cfo → guard: the CFO reads watch's level from the HCS threat topic (0.0.11757064 seq 10, not the DB) and posts a CFO→guard vault-release proposal on HCS decisions (drill-labelled L3 override); only the human ceremony can act on it",
  links: [{ label: "watch threat level read by the CFO (HCS seq 10)", url: "https://hashscan.io/testnet/topic/0.0.11757064/message/10" }, { label: "CFO→guard proposal (seq 6, drill)", url: msg(6) }, { label: "CFO→guard proposal (seq 12, drill, differs from naive rule)", url: msg(12) }] });
await recordProof("SDA-H2", { url: msg(3), chain: "hedera-testnet", note: "partial: news-driven trading. The CFO acts on watch's news-and-odds-derived threat level (CISA/NSA/NIST/IACR/arXiv + Polymarket), de-risking HBAR to USDC at L2" });
await recordArtefact({ name: "cfo-swap-1", kind: "tx", chain: "hedera-testnet", url: swap, note: "SaucerSwap swap decided by the CFO graph (decision 01M95AQBYFZ41JRXZ2E5C956ZQ)" });
await recordArtefact({ name: "cfo-swap-probe", kind: "tx", chain: "hedera-testnet", url: hs("0.0.11757056@1796548346.508216593"), note: "first 1 HBAR router swap (setup check, not a decision)" });
await recordArtefact({ name: "cfo-bonzo-deposit-reverted", kind: "tx", chain: "hedera-testnet", url: hs("0.0.11757056@1796548369.401569344"), note: "Bonzo deposit reverts CALLER_NOT_AUTHORIZED for all callers (mirror shows other accounts' deposits failing the same way since ~5 Dec)" });
process.exit(0);
