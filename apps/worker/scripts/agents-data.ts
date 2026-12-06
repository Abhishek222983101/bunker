// Prints the /api/data/agents payload from the laptop (same function the route calls): pnpm tsx apps/worker/scripts/agents-data.ts
import "../../../scripts/lib/env.ts";
import { db } from "@bunker/db";
import { market } from "@bunker/agents";
const d = await market.agentsData(db());
console.log(JSON.stringify(d, (_k, v) => (typeof v === "bigint" ? v.toString() : v), 2));
process.exit(0);
