import type { NextRequest } from "next/server";
import { parseTarget, TargetError } from "@bunker/agents/check";
import { badRequest } from "./x402";

/** Free validation shared by the paid and free Check: a bad target never triggers a 402. */
export function checkInput(req: NextRequest): { target: string } | Response {
  const raw = req.nextUrl.searchParams.get("target") ?? "";
  try {
    parseTarget(raw);
    return { target: raw.trim() };
  } catch (e) {
    if (e instanceof TargetError) return badRequest("bad_target", e.message);
    throw e;
  }
}
