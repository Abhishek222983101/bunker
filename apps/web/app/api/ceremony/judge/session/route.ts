// Judge mode: what this session already has (so a reload resumes). Also confirms the code is right.
import { connection } from "next/server";
import { json } from "@/lib/server/http";
import { judgeGate } from "@/lib/server/judge-gate";
import { getSandbox } from "@/lib/ceremony/judge";
import { hashscan } from "@bunker/hedera";

export async function GET(req: Request) {
  await connection();
  const g = await judgeGate(req, "api", 200);
  if ("res" in g) return g.res;
  const s = await getSandbox(g.sid);
  return json({ ok: true, sandbox: s ? { vault: s.vault, dest: s.destId, links: { vault: hashscan.account(s.vault), dest: hashscan.account(s.destId) }, scheduleId: s.scheduleId, executed: !!s.executed } : null });
}
