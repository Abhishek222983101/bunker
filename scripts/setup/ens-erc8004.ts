// P4.5: register each agent in the ERC-8004 IdentityRegistry on Hedera testnet (chain 296, via hashio) from its own Hedera ECDSA key,
// then write the ENSIP-25 `agent-registration[<ERC-7930>][<agentId>] = "1"` text on its name (owner-signed). check + notary share the desk id.
import "../lib/env.ts";
import {
  ERC8004_REGISTRY, HEDERA_TESTNET_ID, agentRegistrationKey, explorer, hederaPublic, hederaWallet, hederaSigner, parentName,
  readAgentUri, registerAgent, sepoliaPublic, sepoliaWallet, writeRecords, readEnsState, writeEnsState, type Hex,
} from "../../packages/ens/src/index.ts";
import { hashscan } from "@bunker/hedera";
import { recordArtefact } from "../lib/proofs.ts";
import { ownerAccount } from "../ens/lib.ts";
import { ORIGIN } from "../ens/facts.ts";

const parent = parentName();
const hpub = hederaPublic();
const spub = sepoliaPublic();
const owner = sepoliaWallet(ownerAccount());
const AGENTS = [["check", "desk"], ["watch", "watch"], ["cfo", "cfo"], ["guard", "guard"]] as const;

for (const [label, agent] of AGENTS) {
  let st = await readEnsState(parent);
  const entry = st.agents[label]!;
  if (!st.erc8004[label]) {
    const signer = await hederaSigner(agent);
    const agentURI = `${ORIGIN}/.well-known/agent-registration.json?agent=${label}`;
    const r = await registerAgent(hederaWallet(signer), hpub, agentURI);
    st = await writeEnsState(parent, (s) => ({ ...s, erc8004: { ...s.erc8004, [label]: { chainId: HEDERA_TESTNET_ID, registry: ERC8004_REGISTRY, agentId: r.agentId.toString(), registerTx: r.tx, agentURI } } }));
    console.log(`+ ${agent} agentId ${r.agentId}  ${explorer.hashscanEvmTx(r.tx)}  uri readback ${(await readAgentUri(hpub, r.agentId)) === agentURI ? "ok" : "MISMATCH"}`);
    await recordArtefact({ name: `erc8004-${label}`, kind: "erc8004", chain: "hedera-testnet", url: explorer.hashscanEvmTx(r.tx), id: r.agentId.toString(), note: `ERC-8004 register on ${ERC8004_REGISTRY} (chain 296) for ${entry.name}` });
  }
  const reg = st.erc8004[label]!;
  const key = agentRegistrationKey(HEDERA_TESTNET_ID, ERC8004_REGISTRY, reg.agentId);
  const names = label === "check" ? [st.agents.check!, st.agents.notary!] : [entry];
  for (const n of names) {
    const tx: Hex = await writeRecords(owner, spub, { resolver: n.resolver, name: n.name, records: { texts: { [key]: "1" } } });
    await writeEnsState(parent, (s) => ({ ...s, txs: { ...s.txs, [`ensip25:${n.label}`]: tx } }));
    console.log(`+ ${n.name} ENSIP-25 text set  ${explorer.sepoliaTx(tx)}`);
    await recordArtefact({ name: `ens-ensip25-${n.label}`, kind: "ens-tx", chain: "sepolia", url: explorer.sepoliaTx(tx), id: n.name, note: key });
  }
}
console.log(hashscan.account("0.0.7919997"));
process.exit(0);
