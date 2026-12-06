// Simulated phone for P6.2 -> P6.6, headless. Uses a TEST seed (never the owner's) derived exactly like /key.
// Usage: pnpm tsx scripts/demo/ceremony-sim.ts [--amount 1] [--fire]
// Needs a vault built against the test phone: see scripts/demo/ceremony-testvault.ts
import "../lib/env.ts";
import { db as makeDb } from "@bunker/db";
import { fromHex } from "@bunker/core";
import { createRequest } from "../../apps/web/lib/ceremony/request.ts";
import { decodeRequest } from "../../apps/web/lib/ceremony/payload.ts";
import { describeSchedule } from "../../apps/web/lib/ceremony/decode.ts";
import { judge } from "../../apps/web/lib/ceremony/policy.ts";
import { signHederaRequest } from "../../apps/web/lib/ceremony/sign.ts";
import { submitResponse } from "../../apps/web/lib/ceremony/submit.ts";
import { fireExit } from "../../packages/agents/src/guard/fire.ts";
import { recordArtefact, recordProof } from "../lib/proofs.ts";
import { loadCtx } from "../../apps/web/lib/ceremony/profile.ts";

const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : undefined; };
const db = makeDb();
const seed = new Uint8Array(32).fill(Number(process.env.TEST_SEED_BYTE ?? 7));
const ctx = await loadCtx(db, "test");
const sealed = [ctx.sealed1.evm];

const kind = (arg("kind") ?? "exit.commit") as "exit.commit" | "proposal";
const created = await createRequest({ kind, amountTinybar: BigInt(Math.round(Number(arg("amount") ?? "1") * 1e8)), memo: arg("memo") ?? (kind === "exit.commit" ? "EXIT-1-TEST" : "PROPOSAL-TEST"), profile: "test" }, db);
console.log(`request ${created.id}  ${created.bytes} B in one QR`);
const req = decodeRequest(created.qr);
const view = describeSchedule(fromHex(req.body_hex));
const verdict = judge(req, view, sealed);
console.log(`phone verdict: ${verdict.t}  ${view.simple?.tinybar} tinybar -> ${view.simple?.to}`);
console.log(verdict.t === "confirm" ? `phone asks to type "${verdict.expect}" (simulated: typed)` : "");
if (verdict.t === "refuse") throw new Error("policy refused");
const t0 = Date.now();
const frame = signHederaRequest(seed, req, "approve", (s) => console.log(`  signing: ${s} +${Date.now() - t0} ms`));
console.log(`response frame ${frame.length} B`);
const res = await submitResponse(created.id, frame, db);
console.log(JSON.stringify(res, (_k, v) => (v instanceof Uint8Array ? undefined : v)));
if (res.ok) {
  console.log(`schedule pending after phone signature: ${res.pending}`);
  const tag = kind === "exit.commit" ? "exit" : "proposal";
  await recordArtefact({ name: `ceremony-test-${tag}-schedule`, kind: "schedule", chain: "hedera-testnet", url: res.links.schedule, id: res.scheduleId, note: `P6.5 ${tag} via simulated phone (test seed): ScheduleCreate paid by desk, phone-signed, verified ECDSA+ML-DSA+SLH-DSA, pending until guard fires` });
  if (res.links.hcs) await recordArtefact({ name: `ceremony-test-${tag}-hcs`, kind: "hcs-message", chain: "hedera-testnet", url: res.links.hcs, note: "P6.5 ceremony envelope anchored on HCS by guard" });
  if (kind === "proposal") await recordProof("SDA-H1", { url: res.links.schedule, chain: "hedera-testnet", note: "Treasury proposal: Transfer vault -> cfo as a ScheduleCreate, phone-signed (typed confirmation for a non-exit destination), pending until the guard signs. Simulated-phone run (test seed).", links: res.links.hcs ? [{ label: "ceremony record on HCS", url: res.links.hcs, chain: "hedera-testnet" }] : [] });
  if (process.argv.includes("--fire")) {
    const f = await fireExit(res.scheduleId, db);
    console.log(JSON.stringify(f));
    if (kind === "exit.commit" && f.executed) await recordProof("SDA-X2", { url: res.links.schedule, chain: "hedera-testnet", note: "Human approval gate: vault exit needs the Bunker Key phone signature (ECDSA+ML-DSA-65+SLH-DSA verified), then guard fires. Simulated-phone run (test seed); the owner's real-phone pass is the drill.", links: [{ label: "guard ScheduleSign (executed)", url: f.links.fireTx, chain: "hedera-testnet" }, ...(res.links.hcs ? [{ label: "ceremony record on HCS", url: res.links.hcs, chain: "hedera-testnet" }] : [])] });
    await recordArtefact({ name: `ceremony-test-${tag}-fire`, kind: "tx", chain: "hedera-testnet", url: f.links.fireTx, note: `P6.6 guard ScheduleSign on ${f.scheduleId}; executed=${f.executed}` });
  }
}
process.exit(res.ok ? 0 : 1);
