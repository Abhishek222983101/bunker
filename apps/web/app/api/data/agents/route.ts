// /agents data (PE.7): each agent's graph, its current node, runs, spend vs earn, refusals, purchases, scores, break-even and adaptations.
import { connection } from "next/server";
import { db } from "@bunker/db";
import { market } from "@bunker/agents";
import { json } from "@/lib/server/http";

export async function GET() {
  await connection();
  return json(await market.agentsData(db()), { cache: 3 });
}
