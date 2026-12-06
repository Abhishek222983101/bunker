// P7.9: scores a CFO swap decision after the fact (expected quote vs realised receipt on the mirror). Usage: cfo-score.ts <decisionId>
import "../lib/env.ts";
import { db } from "@bunker/db";
import { scoreDecision } from "@bunker/agents/cfo";
console.log(JSON.stringify(await scoreDecision(db(), process.argv[2]!), null, 1));
process.exit(0);
