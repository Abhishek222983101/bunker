// PE.6 proof of the monitor/alert path without a payment: registers an account on the Watchlist as the labelled demo buyer
// (ours, never outside revenue) and runs the watch graph once; it checks the account and pushes the baseline alert over HCS.
// The paid route itself: apps/worker/scripts/buy-watchlist.ts <baseUrl> <account>.
import "../../../scripts/lib/env.ts";
import { db } from "@bunker/db";
import { market } from "@bunker/agents";
import { OWNER_SOURCES } from "@bunker/hedera";
import { registerDefaultGraphs, runAgent } from "@bunker/agents/runtime";

registerDefaultGraphs();
const account = process.argv[2] ?? "0.0.429274";
console.log("registered:", await market.addToWatchlist(db(), { account, payer: OWNER_SOURCES.demoBuyer }));
const r = await runAgent("watch", "timer:feeds");
console.log(r.status, JSON.stringify((r.state as { result?: { watchlist?: unknown } }).result?.watchlist));
process.exit(0);
