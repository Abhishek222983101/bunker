// Judge mode: "Fire as a drill". The guard signs this session's own pending sandbox schedule; nothing else can be fired from here.
import { connection } from "next/server";
import { json, problem } from "@/lib/server/http";
import { judgeGate } from "@/lib/server/judge-gate";
import { fireJudge } from "@/lib/ceremony/judge";

export async function POST(req: Request) {
  await connection();
  const g = await judgeGate(req, "fire", 20);
  if ("res" in g) return g.res;
  try { return json(await fireJudge(g.sid)); } catch (e) { return problem(409, "not_fireable", e instanceof Error ? e.message : "could not fire"); }
}
