// P6.6: guard fires a committed exit (operator). Used by the drill and the /ceremony "Fire" button.
import { connection } from "next/server";
import { z } from "zod";
import { bearer } from "@/lib/server/auth";
import { json, problem } from "@/lib/server/http";
import { fireExit } from "../../../../../../packages/agents/src/guard/fire";

const Body = z.object({ which: z.string().min(3).max(40) });

export async function POST(req: Request) {
  await connection();
  if (!bearer(req, "OPERATOR_TOKEN")) return problem(401, "unauthorized", "operator token required");
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return problem(422, "invalid", "which required (a memo like EXIT-1 or a schedule id)");
  try {
    return json(await fireExit(parsed.data.which));
  } catch (e) {
    return problem(409, "not_fireable", e instanceof Error ? e.message : "could not fire");
  }
}
