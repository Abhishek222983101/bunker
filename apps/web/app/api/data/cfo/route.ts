// CFO panel data: balances, prices (Chainlink context + SaucerSwap quote), Bonzo state, threat level read from HCS, caps.
import { connection } from "next/server";
import { db } from "@bunker/db";
import { cfo } from "@bunker/agents";
import { json } from "@/lib/server/http";

export async function GET() {
  await connection();
  return json(await cfo.cfoData(db()), { cache: 5 });
}
