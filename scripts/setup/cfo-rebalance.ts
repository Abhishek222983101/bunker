// Internal rebalance (labelled, ours): HBAR from the desk account to the cfo account. Not an owner top-up: the books classify it `internal`.
// Usage: pnpm tsx scripts/setup/cfo-rebalance.ts [hbar=6]
import "../lib/env.ts";
import { Hbar, TransferTransaction, AccountId } from "@hiero-ledger/sdk";
import { asAgent, hashscan } from "@bunker/hedera";
import { recordArtefact } from "../lib/proofs.ts";
const hbar = Number(process.argv[2] ?? 6);
const desk = await asAgent("desk");
const cfoId = process.env.CFO_ACCOUNT_ID!;
const r = await new TransferTransaction().addHbarTransfer(AccountId.fromString(desk.accountId), new Hbar(-hbar)).addHbarTransfer(AccountId.fromString(cfoId), new Hbar(hbar)).setTransactionMemo("internal rebalance: desk -> cfo (HBAR for DeFi gas); not an owner top-up").execute(desk.client);
await r.getReceipt(desk.client);
const url = hashscan.tx(r.transactionId.toString());
console.log(url);
await recordArtefact({ name: "cfo-hbar-rebalance", kind: "tx", chain: "hedera-testnet", url, note: `internal, ours: ${hbar} HBAR desk -> cfo for DeFi gas (the books label it internal; not an owner top-up)` });
process.exit(0);
