// P8.6: operator buttons for the server-side drill steps. The Base lockdown, the ENS write, the attacker bot and the alert call run on the
// laptop (`scripts/demo/drill-run.ts`: owner keys and the Twilio env are local-only), so they answer 501 with the command to run.
import { connection } from "next/server";
import { z } from "zod";
import { db } from "@bunker/db";
import { bearer } from "@/lib/server/auth";
import { json, problem } from "@/lib/server/http";
import { Recorder, readDrill, runStep } from "@bunker/agents/guard";
import { exitStep, realLevel, rotateStep, setDrillLevel, tightenStep } from "@bunker/agents/guard";

const SERVER = ["level", "rotate", "tighten", "exit"] as const;
const LOCAL = ["lockdown", "ens", "alert", "owner-cancel", "regrow", "attacker"] as const;
const Body = z.object({ level: z.number().int().min(0).max(3).default(3), ttl_min: z.number().int().min(1).max(120).default(10) }).partial();

export async function POST(req: Request, ctx: { params: Promise<{ step: string }> }) {
  await connection();
  if (!bearer(req, "OPERATOR_TOKEN")) return problem(401, "unauthorized", "operator only");
  const { step } = await ctx.params;
  if ((LOCAL as readonly string[]).includes(step)) return problem(501, "local_only", `run on the laptop: pnpm tsx scripts/demo/drill-run.ts (step ${step} needs owner-side keys or the Twilio env)`);
  if (!(SERVER as readonly string[]).includes(step)) return problem(404, "unknown_step", `steps: ${[...SERVER, ...LOCAL].join(", ")}`);
  const body = Body.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return problem(400, "bad_body", body.error.issues.map((i) => i.message).join("; "));
  const d = db();
  const state = await readDrill(d);
  const rec = new Recorder(state, d);
  const id = step as (typeof SERVER)[number];
  const status = await runStep(rec, id, async () => {
    if (id === "level") { const l = await setDrillLevel(body.data.level ?? 3, { db: d, ttlMin: body.data.ttl_min, note: "drill button" }); await rec.patch((s) => { s.level = { real: s.level.real, shown: body.data.level ?? 3 }; }); return { detail: `drill override level ${body.data.level ?? 3}, expires ${l.expires_at.slice(11, 16)}Z`, proofs: [] }; }
    if (id === "rotate") return rotateStep({ db: d, force: true });
    if (id === "tighten") return tightenStep({ db: d, level: 2, drill: true });
    return exitStep({ db: d, ceremonyUrl: new URL("/ceremony", req.url).toString() });
  }, { force: true });
  await rec.idle();
  const real = await realLevel(d);
  await rec.patch((s) => { s.level.real = real; });
  return json({ drill: true, step: rec.step(id), status });
}
