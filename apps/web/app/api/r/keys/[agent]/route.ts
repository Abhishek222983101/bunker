// Public post-quantum keys of an agent: the current generation and the committed successor (pq.next).
import { connection } from "next/server";
import { db } from "@bunker/db";
import { pqPublic } from "@bunker/hedera/keys";
import { AGENTS, type AgentName } from "@bunker/hedera/constants";
import { json, problem } from "@/lib/server/http";

export async function GET(_req: Request, ctx: RouteContext<"/api/r/keys/[agent]">) {
  await connection();
  const { agent } = await ctx.params;
  if (!AGENTS.includes(agent as AgentName)) return problem(404, "unknown_agent", `agents: ${AGENTS.join(", ")}`);
  const keys = await pqPublic(db(), agent);
  return json({ agent, algorithms: { sign: "ML-DSA-65 (FIPS 204)", countersign: "SLH-DSA-SHA2-128s (FIPS 205)" }, keys }, { cache: 60 });
}
