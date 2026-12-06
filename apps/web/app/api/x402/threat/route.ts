// Paid Threat feed ($0.001): the current quantum threat level (0–3) with its reasons, signed by the watch agent.
import { currentThreat } from "@/lib/server/threat";
import { recordPayment } from "@bunker/agents";
import { PRICES } from "@bunker/hedera/constants";
import { paidRoute } from "@/lib/server/x402";

export const GET = paidRoute({
  path: "/api/x402/threat",
  price: PRICES.threat,
  priceId: "threat",
  description: "Bunker Threat: the current post-quantum threat level (0 calm … 3 move now) scored from CISA, NSA, NIST, IACR ePrint, arXiv and prediction markets, with reasons and a PQ-signed envelope anchored on Hedera HCS.",
  tags: ["security", "post-quantum", "threat-intel", "oracle"],
  discovery: { output: { example: { level: 1, label: "watch", score: 0.31, reasons: ["NIST IR 8547: deprecate RSA/ECC by 2030"], as_of: "2026-12-06T10:00:00Z", hcs: { topic: "0.0.11757064", seq: 12 } } } },
  prepare: () => ({}),
  async work() {
    const t = await currentThreat();
    if (!t) return { status: 503, body: { error: { code: "no_level_yet", detail: "The watch agent has not scored a level yet" } } as never };
    return { body: t };
  },
  async record({ settlement }) {
    await recordPayment({ route: "threat", ...settlement });
  },
});
