// BLX-H4 helper: the phone as REVIEWER of an EXISTING pending Bloxchain request (the drill attacker's withdrawal on the Bunker Vault).
// Simulated phone (TEST seed, never the owner's). The Bunker Vault REVIEWER is the owner's REAL phone, so the vault must refuse the test
// phone's signature: this run proves list -> pick tx_id -> request binds that exact tx_id -> phone signs -> laptop verifies -> broadcast attempt,
// and that nobody but the real phone can settle it. Nothing is cancelled. Usage: pnpm tsx scripts/demo/ceremony-blox-pending.ts [txId]
import "../lib/env.ts";
import { decodeRequest } from "../../apps/web/lib/ceremony/payload.ts";
import { signReview } from "../../apps/web/lib/ceremony/sign.ts";

// Talks to a running web server (dev :3101 by default; CEREMONY_BASE overrides), like the /ceremony page does.
const base = process.env.CEREMONY_BASE ?? "http://localhost:3101";
const h = { "content-type": "application/json", authorization: `Bearer ${process.env.OPERATOR_TOKEN}` };
const call = async (path: string, body?: unknown) => { const r = await fetch(base + path, { method: body ? "POST" : "GET", headers: h, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, j: await r.json().catch(() => ({})) }; };
const b64 = (u: Uint8Array) => Buffer.from(u).toString("base64");

const list = await call("/api/ceremony/pending?vault=bunker");
console.log(`Bunker Vault ${list.j.vault}: ${list.j.pending?.length} pending: ${(list.j.pending ?? []).map((p: { tx_id: string; amount_usdc: number }) => `#${p.tx_id} ${p.amount_usdc} USDC`).join(", ") || "none"}`);
const txId: string | undefined = process.argv[2] ?? list.j.pending?.[0]?.tx_id;
if (!txId) throw new Error("nothing pending; run: pnpm tsx scripts/demo/drill-attacker.ts --all");
const made = await call("/api/ceremony/request", { kind: "blox.review", op: "cancel", vault: "bunker", tx_id: txId, profile: "test" });
if (made.status !== 200) throw new Error(`request failed: ${JSON.stringify(made.j)}`);
const req = decodeRequest(made.j.qr);
console.log(`request ${made.j.id} ${made.j.bytes} B: ${req.summary}`);
if (req.review?.tx_id !== txId || !req.summary.includes(`#${txId}`)) throw new Error("request does not carry the picked tx_id");
if (made.j.pending_tx) throw new Error("a new withdrawal was opened; expected to target the existing one");
console.log(`binds tx_id ${req.review.tx_id}, digest ${req.body_hex.slice(0, 16)}..., no new withdrawal opened`);
const seed = new Uint8Array(32).fill(Number(process.env.TEST_SEED_BYTE ?? 7));
const frame = signReview(seed, req, "approve", (s) => console.log(`  signing: ${s}`));
const submit = () => call("/api/ceremony/submit", { id: made.j.id, frame_b64: b64(frame) });
// signing takes ~20 s, so the keep-alive socket of the earlier call is stale: retry once
const res = await submit().catch(submit).catch((e) => { console.log("submit fetch failed:", e.cause?.code ?? e.cause?.message ?? e.message); return { status: 0, j: {} }; });
console.log(res.status, JSON.stringify(res.j).slice(0, 500));
process.exit(0);
