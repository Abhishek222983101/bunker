// Judge mode: the exit request. No body: amount (0.1 HBAR), destination (the phone's own sealed-1) and memo are fixed server-side.
import { connection } from "next/server";
import { json, problem } from "@/lib/server/http";
import { judgeGate } from "@/lib/server/judge-gate";
import { createJudgeRequest } from "@/lib/ceremony/judge";

export async function POST(req: Request) {
  await connection();
  const g = await judgeGate(req, "request", 30);
  if ("res" in g) return g.res;
  try {
    const r = await createJudgeRequest(g.sid);
    if ("error" in r) return problem(r.status, "no_sandbox", r.error);
    const q = r.created.request;
    return json({ id: r.created.id, qr: r.created.qr, bytes: r.created.bytes, exp: q.exp, summary: q.summary, request_hash: q.request_hash, kind: q.kind, label: "JUDGE SANDBOX",
      /** only for the in-browser virtual phone (SIMULATION-KEY); a real phone decodes the QR itself */ sim_body_hex: r.bodyBytesHex });
  } catch (e) {
    return problem(500, "request_failed", e instanceof Error ? e.message : "could not build the request");
  }
}
