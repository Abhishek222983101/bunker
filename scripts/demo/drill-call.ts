// P8.5: place (or dry-run) the L3 alert call on its own. Dials OWNER_PHONE only; caps 10 total / 3 per hour (the `calls` table); the number is hashed in every line.
// Usage: drill-call.ts [--dry]      without --dry this places ONE real call (Twilio env from the laptop .env)
import "../lib/env.ts";
import { callOwner, dbLedger } from "../../packages/agents/src/alert/index.ts";
import { recordArtefact } from "../lib/proofs.ts";

const dry = process.argv.includes("--dry");
const before = await dbLedger().total();
const r = await callOwner({ drill: true, allowCall: true, dryRun: dry });
console.log(r.placed ? `call placed: status ${r.status}, sid#${r.sidHash}, number#${r.toHash.slice(0, 8)}` : `no call: ${r.reason}: ${r.detail}`);
console.log(`ledger: ${before} -> ${await dbLedger().total()} of ${process.env.MAX_CALLS_TOTAL ?? 10}`);
if (r.placed) await recordArtefact({ name: "drill.alert.test-call", kind: "alert", chain: "twilio", url: "https://bunker-delta-two.vercel.app/drill", note: `P8.5 one test call to the owner's own phone (number hash ${r.toHash.slice(0, 8)}, sid hash ${r.sidHash}, status ${r.status}) [drill]` });
process.exit(r.placed || dry ? 0 : 1);
