// Ceremony status for the /ceremony page (operator).
import { connection } from "next/server";
import { bearer } from "@/lib/server/auth";
import { json, problem } from "@/lib/server/http";
import { getCeremony } from "@/lib/ceremony/request";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  await connection();
  if (!bearer(req, "OPERATOR_TOKEN")) return problem(401, "unauthorized", "operator token required");
  const { id } = await ctx.params;
  const row = await getCeremony(id);
  if (!row) return problem(404, "not_found", "unknown ceremony");
  return json({ id: row.id, kind: row.kind, status: row.status, exp: row.expiresAt?.getTime() ?? null, chain_refs: row.chainRefs });
}
