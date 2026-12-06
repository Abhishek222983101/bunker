// P5.8: two REJECTED actions, mined on-chain (simulationMode "skip"): (a) the agent approves its own pending withdrawal -> NoPermission;
// (b) the agent's request targets a non-whitelisted token -> TargetNotWhitelisted. Usage: rejected.ts [bunker|client]
import "../lib/env.ts";
import { OTHER_TOKEN, nonWhitelistedTransfer, requestWithdrawal, selfApprove, statusOf, usdc, type FleetKey } from "../../packages/bloxchain/src/index.ts";
import { note, setup } from "./lib/common.ts";

const key = (process.argv[2] ?? "bunker") as FleetKey;
const s = await setup(key);
// (a) request a withdrawal (PENDING), then try to approve it with the same key
const w = await requestWithdrawal(s.c, { requester: s.requester, usdc: s.usdc, to: s.owner.address, amount: usdc("0.1") });
await note(s.vault, "withdrawal.requested.for-self-approve", w.hash, "success", "PENDING", { txId: String(w.txId) });
const a = await selfApprove(s.c, { requester: s.requester, txId: w.txId! });
await note(s.vault, "rejected.self-approve", a.hash, "reverted", a.revert, { txId: String(w.txId), expected: "NoPermission" });
// the withdrawal is still PENDING; clean it up through the reviewer so nothing is left dangling
const { review } = await import("../../packages/bloxchain/src/index.ts");
const cx = await review(s.c, { kind: "cancel", txId: w.txId!, reviewer: s.reviewer, broadcaster: s.broadcaster });
await note(s.vault, "review.cleanup-cancel", cx.hash, "success", cx.status!, { txId: String(w.txId), statusNow: await statusOf(s.c, w.txId!) });
// (b) non-whitelisted target
const b = await nonWhitelistedTransfer(s.c, { requester: s.requester, broadcaster: s.broadcaster, token: OTHER_TOKEN, to: s.owner.address, amount: usdc("0.1") });
await note(s.vault, "rejected.target-not-whitelisted", b.hash, "reverted", b.revert, { token: OTHER_TOKEN, expected: "TargetNotWhitelisted" });
console.log(`revert names: ${a.revert}, ${b.revert}`);
