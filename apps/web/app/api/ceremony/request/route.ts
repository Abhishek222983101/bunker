// P6.2: build a ceremony request (operator). Returns the single-QR payload and its deadline.
import { connection } from "next/server";
import { z } from "zod";
import { bearer } from "@/lib/server/auth";
import { json, problem } from "@/lib/server/http";
import { createRequest } from "@/lib/ceremony/request";
import { createBloxRequest } from "@/lib/ceremony/blox";

const Body = z.object({
  kind: z.enum(["exit.commit", "proposal", "blox.review"]),
  op: z.enum(["approve", "cancel"]).optional(),
  vault: z.enum(["bunker", "client"]).optional(),
  tx_id: z.string().regex(/^\d{1,12}$/).optional(),
  amount_hbar: z.number().positive().max(1000).optional(),
  memo: z.string().max(40).optional(),
  to: z.string().regex(/^0\.0\.\d+$/).optional(),
  drill: z.boolean().optional(),
  profile: z.enum(["real", "test"]).optional(),
  thread_id: z.string().max(80).optional(),
});

export async function POST(req: Request) {
  await connection();
  if (!bearer(req, "OPERATOR_TOKEN")) return problem(401, "unauthorized", "operator token required");
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return problem(422, "invalid", parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  const b = parsed.data;
  try {
    if (b.kind === "blox.review") {
      const r = await createBloxRequest({ op: b.op ?? "cancel", vault: b.vault, profile: b.profile, txId: b.tx_id });
      return json({ id: r.id, qr: r.qr, bytes: r.bytes, exp: r.request.exp, summary: r.request.summary, request_hash: r.request.request_hash, kind: r.request.kind, pending_tx: r.pendingTx });
    }
    const r = await createRequest({ kind: b.kind, amountTinybar: b.amount_hbar ? BigInt(Math.round(b.amount_hbar * 1e8)) : undefined, memo: b.memo, to: b.to, drill: b.drill, profile: b.profile, threadId: b.thread_id });
    return json({ id: r.id, qr: r.qr, bytes: r.bytes, exp: r.request.exp, summary: r.request.summary, request_hash: r.request.request_hash, kind: r.request.kind });
  } catch (e) {
    return problem(500, "request_failed", e instanceof Error ? e.message : "could not build the request");
  }
}
