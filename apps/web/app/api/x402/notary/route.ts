// Paid Notary ($0.002): post-quantum timestamp for any hash. ML-DSA-65 + SLH-DSA signature, anchored on Hedera HCS.
import type { NextRequest } from "next/server";
import { signReport, recordPaidReport } from "@bunker/agents";
import { PRICES } from "@bunker/hedera/constants";
import { paidRoute, badRequest } from "@/lib/server/x402";
import { originOf } from "@/lib/server/origin";

function input(req: NextRequest): { hash: string; label: string } | Response {
  const hash = (req.nextUrl.searchParams.get("hash") ?? "").trim().toLowerCase().replace(/^0x/, "");
  const label = (req.nextUrl.searchParams.get("label") ?? "").slice(0, 64);
  if (!/^([0-9a-f]{64}|[0-9a-f]{96})$/.test(hash)) return badRequest("bad_hash", "hash must be a sha256 (64 hex) or sha384 (96 hex) digest");
  if (/[^\w .:/@-]/.test(label)) return badRequest("bad_label", "label: letters, digits, space and . : / @ - _ only");
  return { hash, label };
}

export const GET = paidRoute({
  path: "/api/x402/notary",
  price: PRICES.notary,
  priceId: "notary",
  description: "Bunker Notary: a post-quantum timestamp for any sha256/sha384 digest. Returns an ML-DSA-65 + SLH-DSA envelope and anchors it on Hedera HCS, so the proof survives the break of ECDSA and RSA.",
  tags: ["notary", "post-quantum", "timestamp", "hedera"],
  discovery: {
    input: { hash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", label: "release-v1.2" },
    inputSchema: { type: "object", properties: { hash: { type: "string", pattern: "^([0-9a-f]{64}|[0-9a-f]{96})$" }, label: { type: "string", maxLength: 64 } }, required: ["hash"] },
    output: { example: { hash: "e3b0…", alg: "sha256", label: "release-v1.2", notarized_at: "2026-12-06T10:00:00Z", report_id: "01J…", verify_url: "https://…/api/r/reports/01J…" } },
  },
  prepare: input,
  async work({ hash, label }, req) {
    const payload = { hash, alg: hash.length === 64 ? "sha256" : "sha384", label: label || undefined, notarized_at: new Date().toISOString() };
    return { body: await signReport("notary", payload, originOf(req)) };
  },
  async record({ body, settlement }) {
    const { report_id, envelope, verify_url, ...payload } = body;
    await recordPaidReport({ kind: "notary", target: body.hash, targetKind: body.alg, payload, signed: { ...payload, report_id, envelope, verify_url } }, { route: "notary", ...settlement });
  },
});
