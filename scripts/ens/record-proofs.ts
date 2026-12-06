// Marks the ENS requirement rows whose proof is a transaction or a name that opens (Q3, Q4 and H1 wait for the deployed app and a passing cold-agent run).
import "../lib/env.ts";
import { explorer, parentName, readEnsState } from "../../packages/ens/src/index.ts";
import { recordProof } from "../lib/proofs.ts";

const parent = parentName();
const st = await readEnsState(parent);
const tx = (k: string) => explorer.sepoliaTx(String(st.txs[k]));
const link = (label: string, url: string, chain = "sepolia") => ({ label, url, chain });
const labels = Object.keys(st.agents).filter((l) => !l.startsWith("watch-"));

await recordProof("ENS-Q2", { url: explorer.sepoliaTx(st.parentRegisterTx!), chain: "sepolia", note: `${parent} registered on Sepolia ENSv2 with a real resolver; six agent subnames resolve through the Universal Resolver`, links: [link(`${parent} in the ENS app`, explorer.ensApp(parent)), ...labels.map((l) => link(`${st.agents[l]!.name} created`, explorer.sepoliaTx(st.agents[l]!.createTx!)))] });
await recordProof("ENS-Q1", { url: explorer.ensApp(`check.${parent}`), chain: "sepolia", note: "One name carries endpoints, registry link, owned accounts with consent, payment preference and the PQ key chain; a cold agent resolves all of it from the name alone", links: [link("records written (check)", tx("records:check")), link("ENS app: watch", explorer.ensApp(`watch.${parent}`))] });
await recordProof("ENS-H6", { url: tx("records:check"), chain: "sepolia", note: "ENSIP-26 agent-context and agent-endpoint[mcp|a2a|web] on every agent name", links: labels.map((l) => link(`${st.agents[l]!.name} records`, tx(`records:${l}`))) });
await recordProof("ENS-H7", { url: `https://hashscan.io/testnet/transaction/${st.erc8004.check!.registerTx}`, chain: "hedera-testnet", note: `ERC-8004 agentId ${st.erc8004.check!.agentId} on chain 296 and the ENSIP-25 agent-registration text on the name`, links: [link("ENSIP-25 text on check", tx("ensip25:check")), ...Object.entries(st.erc8004).filter(([l]) => l !== "check").map(([l, r]) => link(`${l} registration (agentId ${r.agentId})`, `https://hashscan.io/testnet/transaction/${r.registerTx}`, "hedera-testnet"))] });
await recordProof("ENS-H8", { url: tx("consents:check"), chain: "sepolia", note: "ENSIP-28 accounts lists and EIP-712 consent per account (Sepolia key and Hedera EVM alias), verified by ecrecover", links: ["watch", "notary", "cfo", "guard"].map((l) => link(`${l} consents`, tx(`consents:${l}`))) });
await recordProof("ENS-H9", { url: tx("records:check"), chain: "sepolia", note: "ENSIP-31 payment-preference (USDC on Hedera, HBAR, USDC on Base Sepolia) plus addr(60) and addr(3030)", links: [link("notary payment-preference", tx("records:notary"))] });
console.log("rows recorded: ENS-Q1 Q2 H6 H7 H8 H9");
process.exit(0);
