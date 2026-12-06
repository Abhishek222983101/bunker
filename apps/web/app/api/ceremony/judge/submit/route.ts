// Judge mode: verify the phone's three signatures against the judge pairing, then submit the ScheduleCreate (same code path as the owner flow).
import { connection } from "next/server";
import { z } from "zod";
import { json, problem } from "@/lib/server/http";
import { judgeGate } from "@/lib/server/judge-gate";
import { submitResponse } from "@/lib/ceremony/submit";
import { ownsCeremony, rememberSchedule } from "@/lib/ceremony/judge";

const Body = z.object({ id: z.string().min(10).max(40), frame_b64: z.string().min(40).max(40_000) });

export async function POST(req: Request) {
  await connection();
  const g = await judgeGate(req, "submit", 30);
  if ("res" in g) return g.res;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return problem(422, "invalid", "id and frame_b64 required");
  if (!(await ownsCeremony(g.sid, parsed.data.id))) return problem(403, "not_yours", "this request belongs to another session");
  const r = await submitResponse(parsed.data.id, new Uint8Array(Buffer.from(parsed.data.frame_b64, "base64")));
  if (r.ok) await rememberSchedule(g.sid, r.scheduleId);
  return json({ ...r, label: "JUDGE SANDBOX" }, { status: r.ok ? 200 : r.status === "failed" ? 502 : 422 });
}
