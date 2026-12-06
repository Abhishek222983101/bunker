// P4.4: one owner-signed multicall per name with the ENSIP-26/31, address and pq.* records (DESIGN-KERNEL "ENS"). Re-runnable: it rewrites the same values.
import "../lib/env.ts";
import { FLEET_LABELS, USDC_BASE_SEPOLIA, agentRecords, bunkerPaymentPreference, explorer, parentName, sepoliaPublic, sepoliaWallet, writeRecords, readEnsState, writeEnsState, type Address, type Hex } from "../../packages/ens/src/index.ts";
import { USDC } from "@bunker/hedera";
import { recordArtefact } from "../lib/proofs.ts";
import { ownerAccount } from "../ens/lib.ts";
import { AGENT_OF, ORIGIN, hederaFacts, pqFacts, readPairing } from "../ens/facts.ts";

const parent = parentName();
const pub = sepoliaPublic();
const wallet = sepoliaWallet(ownerAccount());
const st = await readEnsState(parent);
const hedera = await hederaFacts();
const vault = (process.env.BLOX_BUNKER_VAULT || undefined) as Address | undefined;

for (const label of FLEET_LABELS) {
  const agent = AGENT_OF[label];
  const entry = st.agents[label];
  if (!entry) throw new Error(`${label} is not created; run scripts/setup/ens-fleet.ts`);
  const sepolia = agent ? st.keys[agent] : (await readPairing()).evm_reviewer;
  const alias = agent ? (hedera.accounts[agent]?.evm as Address | undefined) : undefined;
  const records = agentRecords({
    label, origin: ORIGIN, sepolia, ...(alias ? { hederaAlias: alias } : {}),
    pq: await pqFacts(label),
    ...(label === "check" || label === "notary" ? { payment: bunkerPaymentPreference(USDC.id) } : {}),
    ...(vault && (label === "cfo" || label === "guard") ? { vault } : {}),
  });
  const tx: Hex = await writeRecords(wallet, pub, { resolver: entry.resolver, name: entry.name, records });
  await writeEnsState(parent, (s) => ({ ...s, txs: { ...s.txs, [`records:${label}`]: tx } }));
  console.log(`+ ${entry.name.padEnd(26)} ${Object.keys(records.texts ?? {}).length} text, ${records.coins?.length ?? 0} addr, ${Object.keys(records.data ?? {}).length} data  ${explorer.sepoliaTx(tx)}`);
  await recordArtefact({ name: `ens-records-${label}`, kind: "ens-tx", chain: "sepolia", url: explorer.sepoliaTx(tx), id: entry.name, note: "ENSIP-26/31, addr 60/3030 and pq.* records in one multicall" });
}
console.log(`USDC Base Sepolia in payment-preference: ${USDC_BASE_SEPOLIA}; vault.base ${vault ? "written" : "skipped (BLOX_BUNKER_VAULT unset)"}`);
process.exit(0);
