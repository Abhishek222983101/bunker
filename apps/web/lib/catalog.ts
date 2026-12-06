// The one service catalogue. Discovery files (/llms.txt, /openapi.json, /.well-known/*) and the MCP tools are
// generated from it, so they cannot drift from the routes.
import { PRICES, USDC, X402_NETWORK } from "@bunker/hedera/constants";

export const BRAND = {
  name: "Bunker",
  tagline: "Post-quantum readiness desk for agents on Hedera, ENS and Bloxchain",
  rule: "Agents can pull the alarm. They can never pick the exit.",
  repo: "https://github.com/Abhishek222983101/bunker",
} as const;

export type Param = { name: string; in: "query"; required: boolean; description: string; example: string; pattern?: string };
export type Service = {
  id: "check" | "threat" | "notary";
  title: string; path: string; price: bigint; summary: string; params: Param[]; returns: string;
  free?: { path: string; note: string };
};

// Exact, never rounded: the label must equal what the 402 charges (6 decimals, trailing zeros trimmed, at least 2).
const usd = (micro: bigint) => `$${(Number(micro) / 1e6).toFixed(6).replace(/0+$/, "").replace(/\.(\d)$/, ".$10").replace(/\.$/, ".00")}`;
export const priceLabel = (s: Service) => `${usd(s.price)} USDC`;

export const SERVICES: Service[] = [
  {
    id: "check", title: "Check", path: "/api/x402/check", price: PRICES.check,
    summary: "Who can mint, freeze or move this money before you pay, and is its key quantum-exposed? Grade A–F with evidence links, a plain-words summary and fixes.",
    params: [{ name: "target", in: "query", required: true, description: "Hedera account or token id (0.0.N), EVM address (0x…) or ENS name (*.eth)", example: "0.0.429274" }],
    returns: "Signed report: grade, score, headline, findings[] with evidence URLs, actions[], summary, ML-DSA-65 envelope (SLH-DSA countersigned after), HCS anchor via verify_url",
    free: { path: "/api/free/check", note: "grade and headline only, 5 per hour" },
  },
  {
    id: "threat", title: "Threat", path: "/api/x402/threat", price: PRICES.threat,
    summary: "The current post-quantum threat level: 0 calm, 1 watch, 2 prepare, 3 move now. Scored from CISA, NSA, NIST, IACR ePrint, arXiv and prediction markets, with reasons.",
    params: [],
    returns: "level, label, score, reasons[], terms, as_of and the watch agent's PQ envelope",
  },
  {
    id: "notary", title: "Notary", path: "/api/x402/notary", price: PRICES.notary,
    summary: "A post-quantum timestamp for any sha256/sha384 digest: an ML-DSA-65 + SLH-DSA envelope anchored on Hedera HCS that survives the break of ECDSA and RSA.",
    params: [
      { name: "hash", in: "query", required: true, description: "sha256 (64 hex) or sha384 (96 hex) digest", example: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", pattern: "^([0-9a-f]{64}|[0-9a-f]{96})$" },
      { name: "label", in: "query", required: false, description: "optional label, ≤ 64 chars", example: "release-v1.2" },
    ],
    returns: "hash, alg, label, notarized_at, report_id, envelope, verify_url",
  },
];

export const PAYMENT = { protocol: "x402 v2", scheme: "exact", network: X402_NETWORK, asset: USDC.id, assetName: "USDC (Hedera testnet)", decimals: USDC.decimals, facilitator: "https://api.testnet.blocky402.com" } as const;
export const originFrom = (req: Request) => process.env.APP_URL?.replace(/\/$/, "") || new URL(req.url).origin;

/** Adaptive pricing (PE.8): overlay the live prices (kv `price.<id>`) on the catalogue. Discovery routes call this before rendering. */
export async function refreshLivePrices(): Promise<void> {
  const { market } = await import("@bunker/agents");
  const { db } = await import("@bunker/db");
  for (const s of SERVICES) s.price = await market.livePrice(s.id, db());
}
