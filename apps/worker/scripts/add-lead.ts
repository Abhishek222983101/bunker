// Human config: adds an https resource to the market agent's leads (kv `market.leads`). The agent probes it for its 402
// and may buy from it only if its payee is also on the allow-list (allow-payee.ts). Usage: add-lead.ts <https://…>
import "../../../scripts/lib/env.ts";
import { eq } from "drizzle-orm";
import { db, kv } from "@bunker/db";

const url = process.argv[2];
if (!url || !/^https:\/\//.test(url)) { console.error("usage: add-lead <https url>"); process.exit(2); }
const [row] = await db().select().from(kv).where(eq(kv.key, "market.leads"));
const urls = [...new Set([...(((row?.value as { urls?: string[] } | undefined)?.urls) ?? []), url])];
await db().insert(kv).values({ key: "market.leads", value: { urls } }).onConflictDoUpdate({ target: kv.key, set: { value: { urls } } });
console.log(`leads: ${urls.length}`);
process.exit(0);
