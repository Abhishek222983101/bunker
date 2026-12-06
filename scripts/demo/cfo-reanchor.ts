// Recovery: anchors a CFO decision row whose HCS publish was interrupted (Neon/network flake). Usage: cfo-reanchor.ts <decisionId>
import "../lib/env.ts";
import { db } from "@bunker/db";
import { asAgent } from "@bunker/hedera";
import { reanchorDecision } from "@bunker/agents/cfo";
const cfo = await asAgent("cfo");
console.log(await reanchorDecision(db(), cfo, process.argv[2]!));
process.exit(0);
