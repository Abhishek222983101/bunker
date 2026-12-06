// P8.7: the gated judge "call me". This route only QUEUES a request (kv `judge.queue`); it never calls Twilio (the Twilio env is local-only).
// The owner's laptop service dials the queue with `drill-run.ts --judge-calls`. Needs the judge code from the submission text, an E.164 number,
// one request per number, at most 5 in total, inside the global MAX_CALLS_TOTAL. The number is sealed (never stored raw) and hashed in logs.
import { connection, type NextRequest } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/lib/server/ratelimit";
import { json, problem } from "@/lib/server/http";
import { queueJudgeCall } from "@bunker/agents/alert";

const Body = z.object({ code: z.string().min(1).max(100), number: z.string().min(8).max(24) });

export async function POST(req: NextRequest) {
  await connection();
  const rl = await rateLimit(req, "judge-call", 8, 3600);
  if (!rl.ok) return problem(429, "rate_limited", "too many tries from this address");
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return problem(400, "bad_body", "send { code, number } with the number as +<country><digits>");
  const r = await queueJudgeCall(body.data);
  if (!r.ok) return problem(r.status, r.code, r.detail);
  return json({ queued: true, drill: true, position: r.position, number_hash: r.hash8, note: "The owner's laptop service places the call when it is running. The number is not stored." }, { status: 202 });
}
