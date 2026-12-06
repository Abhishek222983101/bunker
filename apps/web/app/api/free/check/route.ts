// Free Check preview: grade and headline only, 5 per hour per caller. The full report (evidence, actions, signature) is paid.
import { connection, type NextRequest } from "next/server";
import { runCheck, NotFound } from "@bunker/agents/check";
import { json, problem } from "@/lib/server/http";
import { checkInput } from "@/lib/server/check-input";
import { rateLimit } from "@/lib/server/ratelimit";

export async function GET(req: NextRequest) {
  await connection();
  const input = checkInput(req);
  if (input instanceof Response) return input;
  const rl = await rateLimit(req, "free-check", 5, 3600);
  if (!rl.ok) return problem(429, "rate_limited", `5 free checks per hour; next at ${rl.reset.toISOString()}. The paid Check is $0.01 at /api/x402/check`);
  try {
    const r = await runCheck(input.target);
    return json({ target: r.target, kind: r.kind, grade: r.grade, score: r.score, headline: r.headline, findings: r.findings.length, full_report: `/api/x402/check?target=${encodeURIComponent(r.target)}`, price_usdc: "0.01", as_of: r.as_of }, { headers: { "x-ratelimit-remaining": String(rl.remaining) } });
  } catch (e) {
    if (e instanceof NotFound) return problem(404, "not_found", e.message);
    throw e;
  }
}
