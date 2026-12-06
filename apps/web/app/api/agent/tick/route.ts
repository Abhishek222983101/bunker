// Fallback tick + manual trigger for the watch agent (the worker wakes it on events in PE).
// Auth: Bearer CRON_SECRET (GitHub heartbeat, Vercel cron). Answers 202 at once; the run continues in after().
import { after, connection } from "next/server";
import { watch } from "@bunker/agents";
import { bearer } from "@/lib/server/auth";
import { json, problem } from "@/lib/server/http";

async function tick(req: Request) {
  await connection();
  if (!bearer(req, "CRON_SECRET")) return problem(401, "unauthorized", "Bearer CRON_SECRET required");
  const trigger = new URL(req.url).searchParams.get("trigger") ?? (req.headers.get("user-agent")?.includes("vercel-cron") ? "vercel-cron" : "heartbeat");
  after(() => watch.runWatch({ trigger }).then((r) => console.log("[tick]", JSON.stringify({ tick: r.tick, fresh: r.fresh, level: r.level, published: r.published, ms: r.ms, skipped: r.skipped }))).catch((e) => console.error("[tick] failed", e)));
  return json({ accepted: true, trigger, at: new Date().toISOString() }, { status: 202 });
}
export { tick as GET, tick as POST };
