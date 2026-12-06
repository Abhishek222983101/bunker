// Paid Check ($0.01 USDC on Hedera via x402): quantum-exposure + control grade with evidence and actions, PQ-signed and anchored on HCS.
import { runCheck, NotFound } from "@bunker/agents/check";
import { signReport, recordPaidReport, summarize } from "@bunker/agents";
import { PRICES } from "@bunker/hedera/constants";
import { paidRoute } from "@/lib/server/x402";
import { checkInput } from "@/lib/server/check-input";
import { originOf } from "@/lib/server/origin";

export const GET = paidRoute({
  path: "/api/x402/check",
  price: PRICES.check,
  priceId: "check",
  description: "Bunker Check: who can mint, freeze or move this money before you pay, and is its key quantum-exposed? Grade A–F with evidence links and fixes. Post-quantum signed (ML-DSA-65 + SLH-DSA), anchored on Hedera HCS.",
  tags: ["security", "post-quantum", "due-diligence", "hedera", "ens"],
  discovery: {
    input: { target: "0.0.429274" },
    inputSchema: { type: "object", properties: { target: { type: "string", description: "Hedera account or token id (0.0.N), EVM address (0x…) or ENS name (*.eth)" } }, required: ["target"] },
    output: { example: { target: "0.0.429274", kind: "hedera-token", grade: "F", score: 0, headline: "One ED25519 key can mint or burn supply", actions: ["Ask the issuer to move supply_key to a KeyList/threshold key with a committed post-quantum successor"], report_id: "01J…", verify_url: "https://…/api/r/reports/01J…" } },
  },
  prepare: checkInput,
  async work({ target }, req) {
    try {
      const report = await runCheck(target);
      const summary = await summarize(report); // paid inference (Rhizo); omitted if it fails, never blocks the sale
      return { body: await signReport("report", summary ? { ...report, summary } : report, originOf(req)) };
    } catch (e) {
      if (e instanceof NotFound) return { status: 404, body: { error: { code: "not_found", detail: e.message } } as never };
      throw e;
    }
  },
  async record({ body, settlement }) {
    const { report_id, envelope, verify_url, ...payload } = body;
    await recordPaidReport({ kind: "check", target: body.target, targetKind: body.kind, grade: body.grade, payload, signed: { ...payload, report_id, envelope, verify_url } }, { route: "check", ...settlement });
  },
});
