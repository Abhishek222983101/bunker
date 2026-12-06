// Shared gate for every /api/ceremony/judge/* route: per-IP rate limit first (so wrong codes are throttled), then the JUDGE_CODE (constant time, never logged), then the session id.
import type { NextRequest } from "next/server";
import { rateLimit } from "@/lib/server/ratelimit";
import { problem } from "@/lib/server/http";
import { judgeCodeFrom, judgeCodeOk, SESSION_RE } from "@/lib/ceremony/judge";

export async function judgeGate(req: Request, bucket: string, limit: number): Promise<{ sid: string } | { res: Response }> {
  const rl = await rateLimit(req as NextRequest, `judge-${bucket}`, limit, 3600);
  if (!rl.ok) return { res: problem(429, "rate_limited", "too many tries from this address; wait a while") };
  if (!process.env.JUDGE_CODE) return { res: problem(503, "not_configured", "judge mode is not enabled") };
  if (!judgeCodeOk(judgeCodeFrom(req))) return { res: problem(401, "bad_code", "the judge code is missing or wrong") };
  const sid = req.headers.get("x-judge-session") ?? "";
  if (!SESSION_RE.test(sid)) return { res: problem(400, "bad_session", "send header x-judge-session (16 to 64 chars: letters, digits, - _)") };
  return { sid };
}
