// P5.0 spike (Client Vault). A (REVIEWER mapping) is proven by review.ts / rejected.ts on the Bunker Vault: meta-cancel + meta-approve
// signed by a RUNTIME role and broadcast by the relayer. B (this script) tests whether a pre-signed lockdown goes stale after the next
// vault transaction: 1) owner pre-signs; 2) the vault processes another request (txCounter moves); 3) the pre-signed blob is broadcast;
// 4) a routine request now reverts; 5) a second blob is made stale by an OWNER nonce move (rearm) and is rejected; 6) vault left re-armed.
import "../lib/env.ts";
import {
  broadcastLockdown, expectRevert, guardReader, lockdownNow, presignLockdown, rearm, routineTransfer, usdc, tokenBalance, fmtUsdc,
  TRANSFER, ERC20_TRANSFER_OPERATION, transferParams,
} from "../../packages/bloxchain/src/index.ts";
import { note, setup } from "./lib/common.ts";

const s = await setup("client");
const common = { owner: s.owner, broadcaster: s.broadcaster, defs: s.defs, requester: s.requester.address, tokens: [s.usdc] };
const g = guardReader(s.c);
const counter = async () => (await g.getTransactionHistory(1n, 1000n)).length;

const blob1 = await presignLockdown(s.c, { ...common, ttlSec: 3600 });
console.log(`blob1 signed at owner nonce ${blob1.ownerNonce}; vault txCounter ${await counter()}`);
const r = await routineTransfer(s.c, { requester: s.requester, broadcaster: s.broadcaster, usdc: s.usdc, to: s.owner.address, amount: usdc("0.05") });
await note(s.vault, "allowed.client", r.hash, "success", r.status!, { purpose: "spike: moves txCounter after blob1 was signed" });
console.log(`vault txCounter now ${await counter()} (blob1 was signed before this)`);

const l = await broadcastLockdown(s.c, blob1, s.broadcaster);
await note(s.vault, "lockdown.presigned.guard", l.guard.hash, "success", l.guard.status!, { drill: true, spike: "pre-signed BEFORE another vault tx; still valid (txId signed as 0)" });
await note(s.vault, "lockdown.presigned.role", l.role.hash, "success", l.role.status!, { drill: true });
const wl = await g.getFunctionWhitelistTargets(TRANSFER);
console.log(`whitelist after lockdown: [${wl.join(",")}]`);

const p = await expectRevert(s.c, (mode) => guardReader(s.c, s.requester.wallet).executeWithTimeLock(s.usdc, 0n, TRANSFER, transferParams(s.owner.address, usdc("0.05")), 300_000n, ERC20_TRANSFER_OPERATION, { from: s.requester.address, simulationMode: mode, gas: 1_000_000n }));
await note(s.vault, "post-lockdown.rejected", p.hash, "reverted", p.revert, { drill: true, request: "routine requester call after lockdown" });

// stale-by-owner-nonce: blob2 signed, then the owner acts (rearm), then blob2 is broadcast
const blob2 = await presignLockdown(s.c, { ...common, ttlSec: 3600 });
const ra = await rearm(s.c, common);
await note(s.vault, "rearm.guard", ra.guard.hash, "success", ra.guard.status!); await note(s.vault, "rearm.role", ra.role.hash, "success", ra.role.status!);
const stale = await expectRevert(s.c, (mode) => guardReader(s.c, s.broadcaster.wallet).guardConfigBatchRequestAndApprove(blob2.guard, { from: s.broadcaster.address, simulationMode: mode, gas: 3_000_000n }));
await note(s.vault, "lockdown.presigned.stale-owner-nonce", stale.hash, "reverted", stale.revert, { drill: true, ownerNonceSigned: blob2.ownerNonce });
console.log(`SPIKE RESULT: pre-signed lockdown survived a vault tx (txCounter not bound); owner-nonce move makes it stale (${stale.revert}). client float ${fmtUsdc(await tokenBalance(s.c.pub, s.usdc, s.vault))}`);
void lockdownNow;
