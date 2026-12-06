// Stores the phone's pairing JSON (public keys only) in kv['pairing'].
// Operator-only for now: Bearer OPERATOR_TOKEN (a cookie login comes later).
// No `runtime` export: Next 16 rejects it with cacheComponents on (Node is the default).
import { timingSafeEqual, createHash } from "node:crypto";
import { connection } from "next/server";
import { db, kv } from "@bunker/db";
import { pairingSchema } from "@/lib/ur/pairing-schema";

const digest = (s: string) => createHash("sha256").update(s).digest();

function authorised(req: Request): boolean {
  const token = process.env.OPERATOR_TOKEN;
  if (!token) return false; // fail closed when unset
  const m = /^Bearer (.+)$/.exec(req.headers.get("authorization") ?? "");
  if (!m) return false;
  // Hash both sides so the compare is constant-time regardless of length.
  return timingSafeEqual(digest(m[1]), digest(token));
}

export async function POST(req: Request) {
  await connection();
  if (!authorised(req)) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "invalid JSON" }, { status: 400 });
  }
  const parsed = pairingSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ ok: false, error: "invalid pairing", issues: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) }, { status: 422 });
  }
  const p = parsed.data;

  try {
    await db().insert(kv).values({ key: "pairing", value: p }).onConflictDoUpdate({ target: kv.key, set: { value: p } });
  } catch {
    return Response.json({ ok: false, error: "could not store pairing" }, { status: 500 });
  }
  return Response.json({ ok: true, evm_reviewer: p.evm_reviewer, key_id: p.key_id });
}
