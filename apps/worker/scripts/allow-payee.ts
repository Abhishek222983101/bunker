// Human config: puts a payee on the agents' allow-list (kv `policy.payees`) with a daily budget and per-payment cap.
// Agents can propose a purchase but can never edit this list. Usage:
//   pnpm tsx apps/worker/scripts/allow-payee.ts <0.0.N> "<label>" <dailyBudgetMicroUsdc> <maxPerPaymentMicroUsdc> [agent,agent]
import "../../../scripts/lib/env.ts";
import { eq } from "drizzle-orm";
import { db, kv } from "@bunker/db";

const [account, label, daily, max, agents] = process.argv.slice(2);
if (!account || !/^0\.0\.\d+$/.test(account) || !label || !/^\d+$/.test(daily ?? "") || !/^\d+$/.test(max ?? "")) { console.error("usage: allow-payee <0.0.N> <label> <dailyBudget> <maxPerPayment> [agents]"); process.exit(2); }
const [row] = await db().select().from(kv).where(eq(kv.key, "policy.payees"));
const value = { ...((row?.value as object) ?? {}), [account]: { label, dailyBudget: daily, maxPerPayment: max, ...(agents ? { agents: agents.split(",") } : {}) } };
await db().insert(kv).values({ key: "policy.payees", value }).onConflictDoUpdate({ target: kv.key, set: { value } });
console.log(`allow-listed ${account} (${label}) daily ${daily} max ${max}${agents ? ` for ${agents}` : ""}`);
process.exit(0);
