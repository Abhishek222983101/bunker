import { USDC, tx, usdc, type FleetKey, type Address } from "../../../packages/bloxchain/src/index.ts";
import { actorWallet, ctx, logEvent, ownerWallet } from "./store.ts";
import { recordArtefact } from "../../lib/proofs.ts";

/** Everything a flow script needs for one vault: read ctx, wallets, official definitions. */
export async function setup(key: FleetKey) {
  const { c, rec, vault } = await ctx(key);
  const [requester, broadcaster, reviewer] = await Promise.all([actorWallet("requester"), actorWallet("broadcaster"), actorWallet("reviewerDev")]);
  return { c, rec, vault, key, requester, broadcaster, reviewer, owner: ownerWallet(), defs: { guard: rec.official.definitions.guard, rbac: rec.official.definitions.rbac }, usdc: USDC };
}

/** Records one flow step in blox_events + artefacts, prints the BaseScan link. */
export async function note(vault: Address, kind: string, hash: string, status: string, inner: string | null, details: Record<string, unknown> = {}) {
  await logEvent(vault, kind, hash, status, inner, details);
  await recordArtefact({ name: `blox.${kind}.${vault.slice(2, 8)}`, kind: "tx", chain: "base-sepolia", url: tx(hash), id: hash, note: `${kind}: ${status}${inner ? ` / inner ${inner}` : ""}` });
  console.log(`${kind.padEnd(34)} ${status}${inner ? `/${inner}` : ""}  ${tx(hash)}`);
}
export { usdc };
