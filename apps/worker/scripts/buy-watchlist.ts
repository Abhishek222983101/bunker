// Buys one Watchlist registration ($0.05 USDC) from the labelled demo buyer (ours): pnpm tsx apps/worker/scripts/buy-watchlist.ts <baseUrl> [account]
import { readFromEnvFile } from "../../../scripts/lib/env.ts";
import { x402Client, x402HTTPClient } from "@x402/core/client";
import { wrapFetchWithPayment } from "@x402/fetch";
import { createClientHederaSigner, PrivateKey } from "@x402/hedera";
import { ExactHederaScheme } from "@x402/hedera/exact/client";
import { OWNER_SOURCES, hashscan } from "@bunker/hedera/constants";

const base = process.argv[2] ?? process.env.APP_URL ?? "http://localhost:3100";
const account = process.argv[3] ?? "0.0.429274";
const key = PrivateKey.fromStringECDSA(readFromEnvFile("SEED_SOURCE_ENV_FILE", "HEDERA_BUYER_KEY"));
const client = new x402Client().register("hedera:*", new ExactHederaScheme(createClientHederaSigner(OWNER_SOURCES.demoBuyer, key, { network: "hedera:testnet" }))).setSpendControls({ maxAmountPerPayment: "$0.06" });
const res = await wrapFetchWithPayment(fetch, client)(`${base}/api/x402/watch`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ account }), signal: AbortSignal.timeout(120_000) });
if (res.status !== 200) { console.error(`HTTP ${res.status}`, (await res.text()).slice(0, 400)); process.exit(1); }
const s = new x402HTTPClient(client).getPaymentSettleResponse((n) => res.headers.get(n));
console.log(JSON.stringify(await res.json(), null, 2), `\nsettlement ${s.transaction}\n${hashscan.tx(s.transaction)}`);
