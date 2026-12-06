// Agent-economy exposure leaderboard (PE.6): bazaar payee accounts graded by the same Check we sell, worst first, with the HCS notice.
import { connection } from "next/server";
import { eq } from "drizzle-orm";
import { db, kv } from "@bunker/db";
import { market } from "@bunker/agents";
import { json, problem } from "@/lib/server/http";

export async function GET() {
  await connection();
  const [row] = await db().select().from(kv).where(eq(kv.key, market.LEADERBOARD_KEY));
  if (!row) return problem(404, "no_leaderboard_yet", "The watch agent has not graded the bazaar yet");
  const { hash: _h, ...board } = row.value as { hash?: string };
  return json({ ...board, note: "Graded with Bunker Check (deterministic). A grade is evidence about key control and quantum exposure, not a judgement of the team." }, { cache: 30 });
}
