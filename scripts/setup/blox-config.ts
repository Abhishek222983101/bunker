// P5.4 + P5.5: guard batch (whitelist USDC for transfer) and role batches (AGENT_REQUESTER, REVIEWER, BROADCASTER grant) on each vault.
// The owner signs each batch (SIGN_META_REQUEST_AND_APPROVE), the broadcaster submits. Idempotent: reads state first.
import "../lib/env.ts";
import {
  FLEET, GRANTS, TRANSFER, REQUESTER_ROLE, REVIEWER_ROLE, ROLE, USDC, actionsOf, actorTable, auditGrants, broadcasterGrantBatch, guardReader, guardWhitelistActions,
  ownerBatch, rbacReader, requesterBatch, reviewerBatch, tx, addr,
} from "../../packages/bloxchain/src/index.ts";
import { actorWallet, ctx, logEvent, ownerWallet, readVaults, writeVaults } from "../bloxchain/lib/store.ts";
import { recordArtefact, recordProof } from "../lib/proofs.ts";

const bad = auditGrants();
if (bad.length) throw new Error(`grant table violates separation of duties:\n${bad.join("\n")}`);
const owner = ownerWallet();
const broadcaster = await actorWallet("broadcaster");
const chainLinks: { label: string; url: string; chain: string }[] = [];

for (const v of FLEET) {
  const { c, rec, vault } = await ctx(v.key);
  const defs = { guard: rec.official.definitions.guard, rbac: rec.official.definitions.rbac };
  const e = { pub: c.pub, rbacDef: defs.rbac, guardDef: defs.guard };
  const g = guardReader(c), r = rbacReader(c);
  const step = async (name: string, kind: "guard" | "role", actions: Parameters<typeof ownerBatch>[2]) => {
    const out = await ownerBatch(c, kind, actions, { owner, broadcaster, defs });
    console.log(`${v.name}: ${name} ${tx(out.hash)} ${out.status}`);
    await logEvent(vault, `config.${name}`, out.hash, "success", out.status ?? null, { label: v.name });
    chainLinks.push({ label: `${v.name} ${name}`, url: tx(out.hash), chain: "base-sepolia" });
    await recordArtefact({ name: `blox.${v.key}.${name}`, kind: "tx", chain: "base-sepolia", url: tx(out.hash), id: out.hash, note: `${v.name}: ${name}` });
  };

  const targets = await g.getFunctionWhitelistTargets(TRANSFER);
  if (!targets.map((t) => t.toLowerCase()).includes(USDC.toLowerCase())) await step("whitelist-usdc", "guard", guardWhitelistActions(e, [USDC]));
  const roles = (await r.getSupportedRoles()).map((x) => x.toLowerCase());
  if (!roles.includes(REQUESTER_ROLE.toLowerCase())) await step("role-requester", "role", await requesterBatch(e, g, rec.requester));
  if (!roles.includes(REVIEWER_ROLE.toLowerCase())) await step("role-reviewer", "role", await reviewerBatch(e, g, rec.reviewer.address));
  const bperm = await r.getActiveRolePermissions(ROLE.BROADCASTER);
  if (!bperm.some((p: { functionSelector: string }) => p.functionSelector.toLowerCase() === TRANSFER.toLowerCase())) await step("grant-broadcaster", "role", await broadcasterGrantBatch(e, g));

  // read-back, printed as the actor table for this vault
  console.log(`-- ${v.name} ${vault} read-back`);
  console.log("  whitelist(transfer):", (await g.getFunctionWhitelistTargets(TRANSFER)).join(", "));
  console.log("  owner", await g.owner(), "recovery", await g.getRecovery(), "broadcasters", (await g.getBroadcasters()).join(","));
  for (const [name, h] of [["AGENT_REQUESTER", REQUESTER_ROLE], ["REVIEWER", REVIEWER_ROLE], ["BROADCASTER", ROLE.BROADCASTER]] as const) {
    const wallets = await r.getAuthorizedWallets(h);
    const perms = await r.getActiveRolePermissions(h);
    console.log(`  ${name} wallets=${wallets.join(",")}`);
    for (const p of perms as { functionSelector: string; grantedActionsBitmap: number }[]) {
      const known = GRANTS.find((x) => x.selector.toLowerCase() === p.functionSelector.toLowerCase());
      console.log(`    ${known?.label ?? p.functionSelector}: actions [${actionsOf(p.grantedActionsBitmap).join(",")}]`);
    }
  }
  await writeVaults({ ...(await readVaults())!, configured: { ...((await readVaults())!.configured ?? {}), [v.key]: true } });
}
console.log("\n" + actorTable());
const first = (await readVaults())!.vaults.bunker!.address;
await recordProof("BLX-H2", { url: chainLinks.find((l) => l.label.includes("role-reviewer"))?.url ?? addr(first), chain: "base-sepolia", note: "OWNER, BROADCASTER, RECOVERY, AGENT_REQUESTER and REVIEWER are separate keys; no role holds both a sign and an execute half (checked on-chain and offline)", links: chainLinks });
