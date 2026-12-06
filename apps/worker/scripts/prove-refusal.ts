// PE.3 proof: the CFO's Agent Kit toolkit (real account, real key) is asked to send HBAR to an account that is not a committed
// exit. The policy refuses before the transaction is built or signed; the refusal is logged in kv with its rule.
import "../../../scripts/lib/env.ts";
import { desc, like } from "drizzle-orm";
import { db, kv } from "@bunker/db";
import { asAgent } from "@bunker/hedera";
import { makeAgentToolkit } from "@bunker/agents/runtime";

const cfo = await asAgent("cfo", db());
const kit = await makeAgentToolkit("cfo", cfo.client, db());
const tool = kit.getTools().find((t) => t.name === "transfer_hbar_tool")!;
const out = await tool.invoke({ transfers: [{ accountId: "0.0.800", amount: 0.01 }] }); // 0.0.800 is not a committed exit
console.log("tool answered:", String(out).slice(0, 200));
const [row] = await db().select().from(kv).where(like(kv.key, "refusal.%")).orderBy(desc(kv.createdAt)).limit(1);
console.log("logged refusal:", JSON.stringify(row?.value));
cfo.client.close();
process.exit(0);
