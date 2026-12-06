// Internal top-up (labelled): 0.1 USDC (x402 USDC 0.0.429274) from the watch account to the cfo account, so the CFO can pay Rhizo inference.
import "../lib/env.ts";
import { TransferTransaction, TokenId, AccountId } from "@hiero-ledger/sdk";
import { asAgent, USDC, hashscan } from "@bunker/hedera";
import { recordArtefact } from "../lib/proofs.ts";
const watch = await asAgent("watch");
const cfoId = process.env.CFO_ACCOUNT_ID!;
const t = TokenId.fromString(USDC.id);
const r = await new TransferTransaction().addTokenTransfer(t, AccountId.fromString(watch.accountId), -100_000).addTokenTransfer(t, AccountId.fromString(cfoId), 100_000).setTransactionMemo("internal top-up: watch -> cfo (CFO inference budget)").execute(watch.client);
await r.getReceipt(watch.client);
const url = hashscan.tx(r.transactionId.toString());
console.log(url);
await recordArtefact({ name: "cfo-inference-topup", kind: "tx", chain: "hedera-testnet", url, note: "internal, ours: 0.1 USDC watch -> cfo so the CFO can pay Rhizo for decisions" });
process.exit(0);
