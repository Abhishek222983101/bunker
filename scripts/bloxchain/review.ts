// P5.9: review-before-settle. Two 1 USDC withdrawals go PENDING; the reviewer meta-cancels one (CANCELLED) and meta-approves the other
// (COMPLETED, funds move). Temporary dev reviewer until P6.7 redoes it with the phone. Usage: review.ts [bunker|client] [amountUSDC]
import "../lib/env.ts";
import { fmtUsdc, requestWithdrawal, review, statusOf, tokenBalance, usdc, type FleetKey } from "../../packages/bloxchain/src/index.ts";
import { note, setup } from "./lib/common.ts";

const key = (process.argv[2] ?? "bunker") as FleetKey;
const amount = usdc(process.argv[3] ?? "1");
const s = await setup(key);
const req = async (tag: string) => {
  const w = await requestWithdrawal(s.c, { requester: s.requester, usdc: s.usdc, to: s.owner.address, amount });
  await note(s.vault, `withdrawal.requested.${tag}`, w.hash, "success", "PENDING", { txId: String(w.txId), amountMicro: amount.toString(), status: await statusOf(s.c, w.txId!) });
  return w.txId!;
};
const toCancel = await req("to-cancel");
const toApprove = await req("to-approve");
const cancel = await review(s.c, { kind: "cancel", txId: toCancel, reviewer: s.reviewer, broadcaster: s.broadcaster });
await note(s.vault, "review.cancelled", cancel.hash, "success", cancel.status!, { txId: String(toCancel), from: "PENDING", reviewer: s.reviewer.address, temporaryReviewer: true });
const before = await tokenBalance(s.c.pub, s.usdc, s.owner.address);
const approve = await review(s.c, { kind: "approve", txId: toApprove, reviewer: s.reviewer, broadcaster: s.broadcaster });
await note(s.vault, "review.completed", approve.hash, "success", approve.status!, { txId: String(toApprove), from: "PENDING", reviewer: s.reviewer.address, temporaryReviewer: true });
console.log(`tx ${toCancel}: ${await statusOf(s.c, toCancel)}; tx ${toApprove}: ${await statusOf(s.c, toApprove)}; owner +${fmtUsdc((await tokenBalance(s.c.pub, s.usdc, s.owner.address)) - before)} USDC`);
