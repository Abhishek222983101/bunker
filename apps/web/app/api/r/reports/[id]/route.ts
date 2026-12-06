// Public verification record for a paid report: the payload, the PQ envelope, the HCS anchor and the public keys to check it with.
import { connection } from "next/server";
import { eq } from "drizzle-orm";
import { db, reports } from "@bunker/db";
import { verifyEnvelope, fromB64, type Envelope } from "@bunker/core";
import { pqPublic } from "@bunker/hedera/keys";
import { hashscan } from "@bunker/hedera/constants";
import { json, problem } from "@/lib/server/http";

export async function GET(_req: Request, ctx: RouteContext<"/api/r/reports/[id]">) {
  await connection();
  const { id } = await ctx.params;
  if (!/^[0-9A-HJKMNP-TV-Z]{26}$/.test(id)) return problem(400, "bad_id", "report ids are ULIDs");
  const [r] = await db().select().from(reports).where(eq(reports.id, id)).limit(1);
  if (!r) return problem(404, "not_found", "no such report");
  const env = r.envelope as Envelope;
  const key = (await pqPublic(db(), env.signer)).find((k) => k.key_id === env.key_id);
  const check = key ? verifyEnvelope(env, r.body, { mldsa: fromB64(key.ml_dsa_65), slh: fromB64(key.slh_dsa_sha2_128s) }) : null;
  const hcs = env.anchors?.hcs;
  return json({
    id: r.id, kind: r.kind, target: r.target, grade: r.grade, created_at: r.createdAt, payload: r.body, envelope: env,
    verification: check, signer_key: key ?? null,
    hcs: hcs ? { ...hcs, url: hashscan.topic(hcs.topic) } : null,
  }, { cache: hcs ? 3600 : 5 });
}
