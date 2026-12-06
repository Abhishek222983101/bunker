// Bunker's desk buys a trust report on an x402 seller from another team's auditor agent ("Mystery Shopper",
// auditor.mysteryshopper-x402.eth) before paying an unfamiliar seller. Owner-approved payee (6 Dec), added to the
// human-owned allow-list kv `policy.payees` with a tight budget. The endpoint is read from the auditor's ENS record.
//   pnpm tsx scripts/demo/buy-audit-report.ts [sellerName]
import { eq } from "drizzle-orm";
import "../lib/env.ts";
import { kv, db as makeDb } from "@bunker/db";
import { hashscan } from "@bunker/hedera/constants";
import { buy } from "@bunker/agents/market";

const AUDITOR = "0.0.11708160";
const base = (process.env.AUDITOR_URL ?? "").replace(/\/$/, "");
if (!/^https:\/\//.test(base)) { console.error("set AUDITOR_URL to the auditor's ENS agent-endpoint[web]"); process.exit(1); }
const seller = process.argv[2] ?? "h402-search.mysteryshopper-x402.eth";
const db = makeDb();

const [row] = await db.select().from(kv).where(eq(kv.key, "policy.payees"));
const payees = { ...((row?.value ?? {}) as Record<string, unknown>), [AUDITOR]: { label: "Mystery Shopper auditor (outside team)", dailyBudget: "10000", maxPerPayment: "2500", agents: ["desk", "watch"] } };
await db.insert(kv).values({ key: "policy.payees", value: payees }).onConflictDoUpdate({ target: kv.key, set: { value: payees } });

const url = `${base}/report?seller=${encodeURIComponent(seller)}`;
const r = await buy(db, "desk", { action: "buy_data", kind: "payment", payee: AUDITOR, amount: "2000", asset: "USDC",
  reason: "check an unfamiliar x402 seller's track record before paying it", params: { resource: url, label: "Mystery Shopper auditor", decidedBy: "owner", relevance: 1 } });
console.log(r.ok ? `paid ${r.amount} µUSDC · ${hashscan.tx(r.tx!)}` : `failed: ${r.error}`);
process.exit(r.ok ? 0 : 1);
