// Bunker worker (PE.2): one Node process (tsx, no framework) running all four agent graphs on Railway.
// Event loop: one multiplexed mirror cursor polled every 3 s (backoff on errors) + timers + queued resumes.
// /healthz for Railway and the GitHub watchdog; a heartbeat row every 30 s (visible on /status via /api/data/status).
import { createServer } from "node:http";
import { db, workerHeartbeats } from "@bunker/db";
import { drainResumes, registerDefaultGraphs, registeredAgents } from "@bunker/agents/runtime";
import { registerCfo } from "@bunker/agents/cfo";
import { EventPoller } from "./events.ts";
import { Runner } from "./runner.ts";

const started = Date.now();
const worker = process.env.WORKER_NAME ?? "railway-1";
const commit = process.env.RAILWAY_DEPLOYMENT_ID ?? process.env.RAILWAY_GIT_COMMIT_SHA ?? "local";
const poller = new EventPoller();
const runner = new Runner();
let lastBeat = 0; let lastPoll = 0; let polls = 0;

registerCfo();
registerDefaultGraphs();

async function beat() {
  try {
    await db().insert(workerHeartbeats).values({ worker, commit, cursors: { mirror: poller.cursor, polls, errors: poller.errors, uptime_s: Math.round((Date.now() - started) / 1000), graphs: registeredAgents(), runs: runner.counts } });
    lastBeat = Date.now();
  } catch (e) { console.error("[worker] heartbeat failed:", (e as Error).message.slice(0, 120)); }
}

createServer((req, res) => {
  if (req.url === "/healthz") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true, worker, commit, uptime_s: Math.round((Date.now() - started) / 1000), last_heartbeat_s: lastBeat ? Math.round((Date.now() - lastBeat) / 1000) : null, last_poll_s: lastPoll ? Math.round((Date.now() - lastPoll) / 1000) : null, cursor: poller.cursor, graphs: registeredAgents(), runs: runner.counts }));
    return;
  }
  res.writeHead(404).end();
}).listen(Number(process.env.PORT ?? 8080), () => console.log(`[worker] up on ${process.env.PORT ?? 8080}`));

// Timers (feeds every 5 min, the market scan every 3 h, books every 10 min, guard/CFO observers, pricing every 6 h).
const every = (ms: number, first: number, fn: () => void) => { setTimeout(() => { fn(); setInterval(fn, ms); }, first); };
every(5 * 60_000, 15_000, () => void runner.wake("watch", "timer:feeds"));
every(3 * 3600_000, 120_000, () => void runner.wake("watch", "market:timer"));
every(10 * 60_000, 30_000, () => void runner.wake("desk", "timer:books"));
every(6 * 3600_000, 6 * 3600_000, () => void runner.wake("desk", "timer:pricing"));
every(5 * 60_000, 45_000, () => void runner.wake("guard", "timer:guard"));
every(10 * 60_000, 60_000, () => void runner.wake("cfo", "timer:cfo"));
// Smart DCA (SDA-H3): checked every 30 min; pacing (6 h apart, 4 a day, kv cfo.caps tighten-only) decides if a tranche runs. A skipped check costs nothing on chain.
every(30 * 60_000, 5 * 60_000, () => void runner.wake("cfo", "timer:dca"));
// LP range guard (P7.7 fallback): free while no position is open; exits for real when the trigger fires (cfo/lpguard.ts).
every(5 * 60_000, 75_000, () => void runner.wake("cfo", "timer:lp"));
setInterval(beat, 30_000);

async function loop() {
  for (;;) {
    try {
      if (!poller.cursor) await poller.init();
      const events = await poller.poll();
      polls++; lastPoll = Date.now();
      poller.ok();
      if (events.length) { console.log(`[worker] ${events.length} event(s)`); runner.route(events); }
      for (const r of await drainResumes()) console.log(`[worker] resumed ${r.runId} → ${r.status}`);
    } catch (e) {
      poller.fail();
      console.error(`[worker] poll failed (retry in ${poller.delayMs} ms):`, (e as Error).message.slice(0, 120));
    }
    await new Promise((r) => setTimeout(r, poller.delayMs));
  }
}
process.on("unhandledRejection", (e) => console.error("[worker] unhandled:", (e as Error)?.message?.slice(0, 200)));
process.on("SIGTERM", () => { console.log("[worker] SIGTERM"); process.exit(0); });
await beat();
void loop();
