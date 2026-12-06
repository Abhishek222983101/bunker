// Paid Threat feed ($0.001): the current quantum threat level (0–3) with its reasons, signed by the watch agent.
import { desc } from "drizzle-orm";
import { db, threatLevels } from "@bunker/db";
import { recordPayment } from "@bunker/agents";
import { PRICES } from "@bunker/hedera/constants";
import { paidRoute } from "@/lib/server/x402";

export const GET = paidRoute({
  path: "/api/x402/threat",
  price: PRICES.threat,
  description: "Bunker Threat: the current post-quantum threat level (0 calm … 3 move now) scored from CISA, NSA, NIST, IACR ePrint, arXiv and prediction markets, with reasons and a PQ-signed envelope anchored on Hedera HCS.",
  tags: ["security", "post-quantum", "threat-intel", "oracle"],
  discovery: { output: { example: { level: 1, label: "watch", score: 0.31, reasons: ["NIST IR 8547: deprecate RSA/ECC by 2030"], as_of: "2026-12-06T10:00:00Z", hcs: { topic: "0.0.11757064", seq: 12 } } } },
  prepare: () => ({}),
  async work() {
    const [row] = await db().select().from(threatLevels).orderBy(desc(threatLevels.createdAt)).limit(1);
    if (!row) return { status: 503, body: { error: { code: "no_level_yet", detail: "The watch agent has not scored a level yet" } } as never };
    const labels = ["calm", "watch", "prepare", "move now"] as const;
    return {
      body: {
        level: row.level, label: labels[row.level] ?? "unknown", score: row.score, reasons: row.reasons, terms: row.terms,
        drill: row.drill || undefined, envelope: row.envelope ?? undefined, hcs: row.hcsSeq ? { seq: row.hcsSeq } : undefined, as_of: row.createdAt.toISOString(),
      },
    };
  },
  async record({ settlement }) {
    await recordPayment({ route: "threat", ...settlement });
  },
});
