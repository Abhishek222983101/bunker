// P5.1 + P5.3: resolve the official addresses in code, mint the two vaults (index 0 = Bunker Vault, 1 = Client Vault, labelled demo).
// Owner EOA = msg.sender. Recovery = the phone's real recovery_addr from pairing. Idempotent (deterministic addresses).
import "../lib/env.ts";
import { FLEET, REQUESTER_ROLE, REVIEWER_ROLE, USDC, addr, mintVault, resolveBase, tx, versions } from "../../packages/bloxchain/src/index.ts";
import { actorAccount, ensureActor, logEvent, ownerWallet, pairing, pubClient, writeVaults, type VaultsRecord } from "../bloxchain/lib/store.ts";
import { recordArtefact, recordProof } from "../lib/proofs.ts";

const base = resolveBase();
console.log("versions", JSON.stringify(versions));
console.log(`BasicFactory   ${base.factory}  ${addr(base.factory)}`);
console.log(`BasicAccount   ${base.implementation}  (catalog ${base.catalog}; mint gas limit ${base.mintGasLimit})`);

const pub = pubClient();
const owner = ownerWallet();
const pair = await pairing();
if (!pair.recovery_addr) throw new Error("no recovery_addr in kv pairing: pair the phone first (B0)");
const broadcaster = (await ensureActor("broadcaster")).address;
const requester = (await ensureActor("requester")).address;
const reviewer = (await actorAccount("reviewerDev")).address;

const vaults: VaultsRecord["vaults"] = {};
for (const v of FLEET) {
  const m = await mintVault({ pub, wallet: owner.wallet, owner: owner.address, broadcaster, recovery: pair.recovery_addr, index: v.index });
  vaults[v.key] = { address: m.address, name: v.name, index: v.index.toString(), ...(m.txHash ? { mintTx: m.txHash } : {}) };
  console.log(`${v.name.padEnd(20)} ${m.address}  ${m.reused ? "(exists)" : `minted ${tx(m.txHash!)} gas ${m.gasUsed}`}`);
  if (m.txHash) {
    await logEvent(m.address, "mint", m.txHash, "success", null, { index: v.index.toString(), gasUsed: String(m.gasUsed), label: v.name });
    await recordArtefact({ name: `blox.vault.${v.key}.mint`, kind: "tx", chain: "base-sepolia", url: tx(m.txHash), id: m.txHash, note: `${v.name} minted from BasicFactory (gas ${m.gasUsed})` });
  }
  await recordArtefact({ name: `blox.vault.${v.key}`, kind: "contract", chain: "base-sepolia", url: addr(m.address), id: m.address, note: `${v.name}, BasicAccount clone (timelock 86400 s)` });
}

await writeVaults((cur) => ({
  ...(cur ?? {}), chainId: 84532, updated: new Date().toISOString(),
  official: { factory: base.factory, implementation: base.implementation, ...(base.catalog ? { catalog: base.catalog } : {}), definitions: { guard: base.definitions.guard, rbac: base.definitions.rbac, secureOwnable: base.definitions.secureOwnable } },
  owner: owner.address, broadcaster, requester, recovery: pair.recovery_addr!, usdc: USDC,
  reviewer: { address: reviewer, temporary: true, source: "dev key in encrypted agent_keys (blox-reviewer-dev); P6.7 moves REVIEWER to the phone evm_reviewer" },
  roles: { AGENT_REQUESTER: REQUESTER_ROLE, REVIEWER: REVIEWER_ROLE }, vaults,
}));

const mintLinks = FLEET.flatMap((v) => (vaults[v.key]?.mintTx ? [{ label: `${v.name} mint`, url: tx(vaults[v.key]!.mintTx!), chain: "base-sepolia" }] : []));
await recordProof("BLX-Q1", { url: addr(base.factory), chain: "base-sepolia", note: `official addresses resolved in code from @bloxchain/contracts JSON; @bloxchain/sdk ${versions["@bloxchain/sdk"]}, @bloxchain/contracts ${versions["@bloxchain/contracts"]}, viem ${versions.viem}` });
const first = vaults.bunker!;
await recordProof("BLX-Q2", { url: first.mintTx ? tx(first.mintTx) : addr(first.address), chain: "base-sepolia", note: "Bunker Vault: BasicAccount clone from the official BasicFactory", links: mintLinks });
await recordProof("BLX-H3", { url: addr(first.address), chain: "base-sepolia", note: "fleet of two governed accounts: Bunker Vault + Client Vault (demo)", links: FLEET.map((v) => ({ label: v.name, url: addr(vaults[v.key]!.address), chain: "base-sepolia" })) });
console.log("saved kv blox.vaults");
