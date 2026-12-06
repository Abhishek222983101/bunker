// P2.6: an x402 buyer that is NOT one of our agents pays for one Check. It pays from the labelled demo buyer
// 0.0.11333306 (in OURS: the books count it as "ours", never outside revenue). Usage:
//   pnpm tsx scripts/demo/outside-buyer.ts [baseUrl] [target]
import { readFromEnvFile } from "../lib/env.ts";
import { x402Client, x402HTTPClient } from "@x402/core/client";
import { wrapFetchWithPayment } from "@x402/fetch";
import { createClientHederaSigner, PrivateKey } from "@x402/hedera";
import { ExactHederaScheme } from "@x402/hedera/exact/client";
import { OWNER_SOURCES, hashscan } from "@bunker/hedera/constants";

const base = process.argv[2] ?? process.env.APP_URL ?? "http://localhost:3100";
const target = process.argv[3] ?? "0.0.429274";
const key = PrivateKey.fromStringECDSA(readFromEnvFile("SEED_SOURCE_ENV_FILE", "HEDERA_BUYER_KEY"));
const signer = createClientHederaSigner(OWNER_SOURCES.demoBuyer, key, { network: "hedera:testnet" });
const client = new x402Client().register("hedera:*", new ExactHederaScheme(signer)).setSpendControls({ maxAmountPerPayment: "$0.05" });
const pay = wrapFetchWithPayment(fetch, client);

const url = `${base}/api/x402/check?target=${encodeURIComponent(target)}`;
const t0 = Date.now();
const res = await pay(url, { signal: AbortSignal.timeout(120_000) });
const ms = Date.now() - t0;
if (res.status !== 200) { console.error(`HTTP ${res.status}`, (await res.text()).slice(0, 400)); process.exit(1); }
const settle = new x402HTTPClient(client).getPaymentSettleResponse((n) => res.headers.get(n));
const body = (await res.json()) as { grade: string; headline: string; report_id: string; verify_url: string; envelope: { key_id: string; sigs: { ml_dsa_65: string } } };
console.log(`paid ${url}\n  in ${ms} ms · payer ${OWNER_SOURCES.demoBuyer} (labelled ours)`);
console.log(`  grade ${body.grade} — ${body.headline}`);
console.log(`  report ${body.report_id} · ML-DSA-65 sig ${body.envelope.sigs.ml_dsa_65.length} b64 chars · key ${body.envelope.key_id}`);
console.log(`  settlement ${settle.transaction}\n  ${hashscan.tx(settle.transaction)}\n  verify ${body.verify_url}`);
