// P8.2 / P8.6: the drill orchestrator (laptop only: the Twilio env never leaves this machine). Drives every step, writes live state to kv
// `drill.state` (served by GET /api/data/drill, polled by /drill) and prints the step table with proof links. Whole run target: < 2 minutes.
//   pnpm tsx scripts/demo/drill-run.ts [--call] [--lockdown client|bunker|fleet] [--attack-vault bunker|client] [--owner-wait 90] [--regrow] [--judge-calls] [--dry-call]
//   pnpm tsx scripts/demo/drill-run.ts --reset        end the drill: ENS pq.status back to ok, drill level expired, state idle
//   pnpm tsx scripts/demo/drill-run.ts --judge-calls --only-judge      dial queued judge requests (no drill)
// --call places the ONE real owner call (OWNER_PHONE only; caps 10 total, 3 per hour). Without it the alert step reports "no call placed".
import "../lib/env.ts";
import { db as makeDb } from "@bunker/db";
import { Recorder, freshState, onLevel, runStep, writeDrill, type DrillState } from "../../packages/agents/src/guard/index.ts";
import { exitStep, realLevel, rotateStep, setDrillLevel, tightenStep } from "../../packages/agents/src/guard/steps.ts";
import { callOwner, drainJudgeCalls, shortHash } from "../../packages/agents/src/alert/index.ts";
import { attackA, attackB, attackCD, attackE, ensResetStep, ensStep, lockdownStep, ownerCancelStatus, regrowStep } from "./drill-lib.ts";
import { recordArtefact } from "../lib/proofs.ts";

const argv = process.argv.slice(2);
const has = (f: string) => argv.includes(f);
const val = (f: string, d: string) => (argv.includes(f) ? argv[argv.indexOf(f) + 1]! : d);
const database = makeDb();
const APP = (process.env.APP_URL ?? "https://bunker-delta-two.vercel.app").replace(/\/$/, "");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const sec = (t0: number) => `${((Date.now() - t0) / 1000).toFixed(1)}s`;

function print(s: DrillState) {
  console.log("\nstep           status        detail");
  for (const st of s.steps) console.log(`${st.id.padEnd(14)} ${st.status.padEnd(13)} ${st.detail ?? ""}${st.proofs.map((p) => `\n               - ${p.label}: ${p.url}`).join("")}`);
  console.log(`\nattacker       ${s.attacker.filter((a) => a.result === "rejected").length}/${s.attacker.length} rejected (all labelled drill)`);
  console.log(`call           ${s.call.status}${s.call.sid_hash ? ` (sid#${s.call.sid_hash})` : ""}`);
}

if (has("--judge-calls") && has("--only-judge")) {
  const out = await drainJudgeCalls({ dryRun: has("--dry-call") });
  for (const o of out) console.log(`judge ${o.hash8}: ${o.outcome.placed ? `placed (${o.outcome.status})` : `${o.outcome.reason}: ${o.outcome.detail}`}`);
  if (!out.length) console.log("no judge requests queued");
  process.exit(0);
}

if (has("--reset")) {
  const s = freshState();
  const url = await ensResetStep().catch((e) => `ENS reset failed: ${e instanceof Error ? e.message : e}`);
  await setDrillLevel(0, { ttlMin: 0, note: "drill ended" }); // an already-expired override: the real scored level shows again
  s.level = { real: await realLevel(database), shown: await realLevel(database) };
  await writeDrill(s, database);
  console.log(`drill ended. ENS pq.status -> ok: ${url}`);
  process.exit(0);
}

const t0 = Date.now();
const state = freshState();
state.run_id = `drill-${t0.toString(36)}`; state.active = true; state.started_at = new Date().toISOString();
state.level.real = await realLevel(database);
const rec = new Recorder(state, database);
await rec.patch(() => undefined);
console.log(`DRILL ${state.run_id} (labelled drill; testnets only)`);

const lockdownArg = val("--lockdown", "client");
const attackVault = val("--attack-vault", "bunker") as "bunker" | "client";
const ownerWait = Number(val("--owner-wait", "0"));
const call = has("--call");

// level 3 (drill override, expires in 10 min; the real scored level keeps running underneath)
await runStep(rec, "level", async () => {
  const l = await setDrillLevel(3, { note: `drill ${state.run_id}`, ttlMin: 10 });
  await rec.patch((s) => { s.level.shown = 3; });
  return { detail: `drill override level 3 (real level ${state.level.real ?? "n/a"} keeps running), expires ${l.expires_at.slice(11, 16)}Z`, proofs: [{ label: "served threat level", url: `${APP}/api/data/threat` }] };
});
console.log(`[${sec(t0)}] level 3 (drill)`);

// the attacker bot starts at once; (a) needs the retired key, so it waits for the rotation; the lockdown waits for (c)/(d) on the shared requester wallet
let rotated!: () => void; const rotatedP = new Promise<void>((r) => { rotated = r; });
const settle = <T,>(p: Promise<T>, id: string) => p.catch(async (e) => { await rec.patch((s) => { s.attacker = [...s.attacker.filter((r) => r.id !== id), { id, attempt: `DRILL ATTACKER (${id})`, chain: "-", expected: "-", result: "error", error_code: String(e instanceof Error ? e.message : e).slice(0, 120), drill: true }]; }); return null; });
const attackCDp = settle(attackCD(rec, attackVault), "c");
const attackers = Promise.all([settle(attackB(rec), "b"), attackCDp, settle(attackE(rec), "e"), rotatedP.then(() => settle(attackA(rec), "a"))]);

await onLevel(3, {
  rotate: async () => { try { return await rotateStep({ force: true }); } finally { rotated(); } },
  tighten: () => tightenStep({ level: 2, drill: true }),
  exit: async () => {
    for (let i = 0; ; i++) {
      const r = await exitStep({ db: database, ceremonyUrl: `${APP}/ceremony` });
      if (r.status !== "needs_owner" || i * 5 >= ownerWait) return r;
      await sleep(5000);
    }
  },
  lockdown: async () => { await attackCDp; return lockdownStep(lockdownArg); },
  ens: () => ensStep(),
  alert: async () => {
    const out = await callOwner({ drill: true, allowCall: call || has("--dry-call"), dryRun: has("--dry-call") });
    const at = new Date().toISOString();
    if (out.placed) { await rec.patch((s) => { s.call = { status: out.status, at, sid_hash: out.sidHash }; }); return { detail: `call placed to number #${shortHash(process.env.OWNER_PHONE!)} (status ${out.status}); the phone should ring now`, proofs: [] }; }
    await rec.patch((s) => { s.call = { status: out.reason, at }; });
    return { status: out.reason === "disabled" || out.reason === "dry_run" ? "idle" : undefined, detail: `no call placed (${out.reason}): ${out.detail}` } as const;
  },
}, rec);
rotated();
console.log(`[${sec(t0)}] L1-L3 reactions done`);
await attackers;
console.log(`[${sec(t0)}] attacker bot done`);

// P8.4: the owner's phone cancels the attacker's pending withdrawal (needs the owner at /ceremony; labelled needs_owner until then)
const pendingNote = (await database.query.kv.findFirst({ where: (k, { eq }) => eq(k.key, "drill.owner-review") }))?.value as { txId?: string; pending?: string; vault?: string } | undefined;
await runStep(rec, "owner-cancel", async () => {
  for (let i = 0; ; i++) {
    const done = await ownerCancelStatus(state.started_at!);
    if (done) return done;
    if (i * 5 >= ownerWait) return { status: "needs_owner", detail: `the attacker's withdrawal #${pendingNote?.txId ?? "?"} on the ${pendingNote?.vault ?? attackVault} vault is PENDING and cannot be approved by any agent; the owner's phone cancels it at /ceremony (Review a withdrawal, Ask to cancel)`, proofs: [{ label: "Open /ceremony", url: `${APP}/ceremony` }, ...(pendingNote?.pending ? [{ label: "attacker's pending withdrawal", url: pendingNote.pending }] : [])] };
    await sleep(5000);
  }
});
if (has("--regrow")) await runStep(rec, "regrow", regrowStep);

const elapsed = Date.now() - t0;
await rec.patch((s) => { s.active = false; s.finished_at = new Date().toISOString(); s.elapsed_ms = elapsed; });
await rec.idle();
const rejected = rec.state.attacker.filter((a) => a.result === "rejected").length;
print(rec.state);
console.log(`\nelapsed ${(elapsed / 1000).toFixed(1)} s (target under 120 s); attacker ${rejected}/5 rejected`);
const at = rec.state.steps.find((s) => s.id === "exit")?.proofs[0]?.url;
await recordArtefact({ name: "drill.run.last", kind: "drill", chain: "multi", url: at ?? `${APP}/drill`, note: `P8.2/P8.6 drill ${state.run_id}: ${rec.state.steps.map((s) => `${s.id}=${s.status}`).join(" ")}; ${(elapsed / 1000).toFixed(0)} s; attacker ${rejected}/5 rejected [drill]` });

if (has("--judge-calls")) {
  const out = await drainJudgeCalls({ dryRun: has("--dry-call") });
  for (const o of out) console.log(`judge ${o.hash8}: ${o.outcome.placed ? `placed (${o.outcome.status})` : `${o.outcome.reason}: ${o.outcome.detail}`}`);
}
process.exit(0);
