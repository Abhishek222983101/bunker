// Judge mode: store the judge phone's pairing (public keys only) under `judge.pairing.<session>`. Never touches the owner's `pairing`.
import { connection } from "next/server";
import { json, problem } from "@/lib/server/http";
import { judgeGate } from "@/lib/server/judge-gate";
import { storeJudgePairing } from "@/lib/ceremony/judge";

export async function POST(req: Request) {
  await connection();
  const g = await judgeGate(req, "api", 200);
  if ("res" in g) return g.res;
  const r = await storeJudgePairing(g.sid, await req.json().catch(() => null));
  return r.ok ? json({ ok: true, key_id: r.key_id, label: "JUDGE SANDBOX" }) : problem(422, "invalid", r.error);
}
