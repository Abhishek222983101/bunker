// Drill override (P3.5), operator only: { level 0–3, ttl_min ≤ 120, note } is stored with drill:true and expires.
// The real scored level keeps running underneath and is returned alongside, so a drill can never hide it.
import { connection } from "next/server";
import { z } from "zod";
import { db, threatLevels } from "@bunker/db";
import { bearer } from "@/lib/server/auth";
import { json, problem } from "@/lib/server/http";

const Body = z.object({ level: z.number().int().min(0).max(3), ttl_min: z.number().int().min(1).max(120).default(20), note: z.string().max(200).default("drill") });

export async function POST(req: Request) {
  await connection();
  if (!bearer(req, "OPERATOR_TOKEN")) return problem(401, "unauthorized", "operator only");
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return problem(400, "bad_body", p.error.issues.map((i) => i.message).join("; "));
  const expires_at = new Date(Date.now() + p.data.ttl_min * 60_000).toISOString();
  const [row] = await db().insert(threatLevels).values({ level: p.data.level, score: -1, drill: true, terms: { drill: true, expires_at, note: p.data.note }, reasons: [`DRILL: ${p.data.note}`] }).returning({ id: threatLevels.id });
  return json({ drill: true, id: row!.id, level: p.data.level, expires_at });
}
