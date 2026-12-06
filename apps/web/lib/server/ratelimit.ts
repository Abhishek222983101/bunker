// Fixed-window rate limit in Neon (`rate_limits`), keyed by sha256(ip + salt) so no IP is stored.
import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { db, rateLimits } from "@bunker/db";
import type { NextRequest } from "next/server";

export async function rateLimit(req: NextRequest, bucket: string, limit: number, windowSec: number) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  const key = `${bucket}:${createHash("sha256").update(ip + (process.env.CRON_SECRET ?? "bunker")).digest("hex").slice(0, 32)}`;
  const windowStart = new Date(Math.floor(Date.now() / (windowSec * 1000)) * windowSec * 1000);
  const [row] = await db().insert(rateLimits).values({ key, windowStart, count: 1 })
    .onConflictDoUpdate({ target: [rateLimits.key, rateLimits.windowStart], set: { count: sql`${rateLimits.count} + 1` } })
    .returning({ count: rateLimits.count });
  const count = row?.count ?? 1;
  return { ok: count <= limit, remaining: Math.max(0, limit - count), reset: new Date(windowStart.getTime() + windowSec * 1000) };
}
