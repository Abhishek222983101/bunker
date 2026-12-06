import "../lib/env.ts";
import { db, decisions } from "@bunker/db";
import { eq } from "drizzle-orm";
const [r] = await db().select().from(decisions).where(eq(decisions.id, process.argv[2]!));
const o = r!.options as { reasons: string[]; rejected: unknown[]; options: unknown[]; expected_effect: string };
console.log(JSON.stringify({ choice: r!.choice, reasons: o.reasons, effect: o.expected_effect, rejected: o.rejected, policy: (r!.policy as { checks: unknown[] }).checks, llm: r!.llmRaw }, null, 1));
process.exit(0);
