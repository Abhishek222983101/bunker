// P5.10 (mode A, owner script): remove the routine target and revoke the requester on a vault. Tighten-only.
// Usage: lockdown.ts [--fleet | bunker | client] [--rearm] [--probe]
//   --probe  afterwards, show a routine request reverting NoPermission (mined)   --rearm  owner-only undo for demo vaults
import "../lib/env.ts";
import { FLEET, lockdownNow, rearm, requestWithdrawal, usdc, type FleetKey } from "../../packages/bloxchain/src/index.ts";
import { note, setup } from "./lib/common.ts";
import { expectRevert, guardReader, transferParams, TRANSFER, ERC20_TRANSFER_OPERATION } from "../../packages/bloxchain/src/index.ts";

const args = process.argv.slice(2);
const keys: FleetKey[] = args.includes("--fleet") ? FLEET.map((f) => f.key) : [((args.find((a) => a === "bunker" || a === "client") ?? "client") as FleetKey)];
for (const key of keys) {
  const s = await setup(key);
  const common = { owner: s.owner, broadcaster: s.broadcaster, defs: s.defs, requester: s.requester.address, tokens: [s.usdc] };
  if (args.includes("--rearm")) {
    const r = await rearm(s.c, common);
    await note(s.vault, "rearm.guard", r.guard.hash, "success", r.guard.status!); await note(s.vault, "rearm.role", r.role.hash, "success", r.role.status!);
    continue;
  }
  const r = await lockdownNow(s.c, common);
  await note(s.vault, "lockdown.guard", r.guard.hash, "success", r.guard.status!, { drill: true, effect: "routine target removed from whitelist" });
  await note(s.vault, "lockdown.role", r.role.hash, "success", r.role.status!, { drill: true, effect: "AGENT_REQUESTER wallet revoked" });
  if (args.includes("--probe")) {
    const p = await expectRevert(s.c, (mode) => guardReader(s.c, s.requester.wallet).executeWithTimeLock(s.usdc, 0n, TRANSFER, transferParams(s.owner.address, usdc("0.1")), 300_000n, ERC20_TRANSFER_OPERATION, { from: s.requester.address, simulationMode: mode, gas: 1_000_000n }));
    await note(s.vault, "post-lockdown.rejected", p.hash, "reverted", p.revert, { drill: true });
  }
}
void requestWithdrawal;
