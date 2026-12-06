// P8.6: live drill state for /drill. The laptop CLI (scripts/demo/drill-run.ts) writes kv `drill.state`; this route only reads it.
// Everything here is drill data (`drill: true`); the real scored level is returned beside the shown one so a drill never hides it.
import { connection } from "next/server";
import { db } from "@bunker/db";
import { currentThreat } from "@/lib/server/threat";
import { json } from "@/lib/server/http";
import { readDrill } from "@bunker/agents/guard";

export async function GET() {
  await connection();
  const [state, threat] = await Promise.all([readDrill(db()), currentThreat().catch(() => null)]);
  const real = threat ? (threat.drill ? (threat.real_level ?? state.level.real) : threat.level) : state.level.real;
  return json({ ...state, drill: true, as_of: new Date().toISOString(), level: { real: real ?? null, shown: threat?.level ?? state.level.shown ?? null } });
}
