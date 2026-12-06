// PE.5 proof: the guard graph pauses at interrupt() and is resumed with a test signature (drill data, drill: true everywhere).
//   pnpm tsx apps/worker/scripts/prove-interrupt.ts direct   → resumeThread() in this process
//   pnpm tsx apps/worker/scripts/prove-interrupt.ts queued   → queueResume(); the Railway worker executes the resume
import "../../../scripts/lib/env.ts";
import { eq } from "drizzle-orm";
import { db, kv, agentRuns } from "@bunker/db";
import { queueResume, REQUEST_KEY, registerDefaultGraphs, resumeThread, runAgent } from "@bunker/agents/runtime";

const mode = process.argv[2] === "queued" ? "queued" : "direct";
registerDefaultGraphs();
const id = `drill-${Date.now()}`;
await db().insert(kv).values({ key: REQUEST_KEY, value: { id, status: "pending", reason: "drill: PE.5 interrupt proof", drill: true } }).onConflictDoUpdate({ target: kv.key, set: { value: { id, status: "pending", reason: "drill: PE.5 interrupt proof", drill: true } } });
const first = await runAgent("guard", `drill:${mode}`);
console.log("1. run", first.runId, "→", first.status, JSON.stringify(first.interrupt));
if (first.status !== "interrupted") process.exit(1);
const payload = { by: "owner-phone", verified: true, signature: "drill-test-signature", requestId: id, drill: true };
if (mode === "direct") {
  const done = await resumeThread(first.runId, payload);
  console.log("2. resumeThread →", done.status, JSON.stringify((done.state as { approval?: unknown }).approval));
} else {
  await queueResume(first.runId, payload);
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const [run] = await db().select().from(agentRuns).where(eq(agentRuns.id, first.runId));
    if (run?.status !== "interrupted") { console.log("2. worker resumed →", run?.status, "after", (i + 1) * 2, "s"); break; }
  }
}
const [approved] = await db().select().from(kv).where(eq(kv.key, `vault.release.approved.${id}`));
console.log("3. authorisation record:", JSON.stringify(approved?.value));
process.exit(0);
