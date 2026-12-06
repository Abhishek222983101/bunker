// Judge mode: create this session's sandbox vault (2-of-2 guard + judge phone), once per session, 12 in total.
import { connection } from "next/server";
import { json, problem } from "@/lib/server/http";
import { judgeGate } from "@/lib/server/judge-gate";
import { createSandbox } from "@/lib/ceremony/judge";

export async function POST(req: Request) {
  await connection();
  const g = await judgeGate(req, "create", 10);
  if ("res" in g) return g.res;
  const r = await createSandbox(g.sid);
  if (!r.ok) return problem(r.status, "sandbox_failed", r.error);
  const s = r.sandbox;
  return json({ label: s.label, vault: s.vault, dest: s.destId, links: r.links, keys: "2-of-2: guard + your phone", amount_hbar: 0.1 });
}
