// P4.10: HCS-11 profile for the desk (account memo `hcs-11:...`) with an HCS-14 UAID inside. Records MPA-X5 and SDA-X6.
import "../lib/env.ts";
import { asAgent, agentUaid, deskProfile, publishProfile, hashscan } from "@bunker/hedera";
import { db as makeDb } from "@bunker/db";
import { parentName, readEnsState } from "../../packages/ens/src/index.ts";
import { recordArtefact, recordProof } from "../lib/proofs.ts";
import { ORIGIN } from "./facts.ts";

const db = makeDb();
const desk = await asAgent("desk", db);
const ens = await readEnsState(parentName(), db);
const reg = ens.erc8004.check!;
const uaid = await agentUaid({ name: "Bunker desk", version: "1.0.0", protocol: "mcp", accountId: desk.accountId, registry: "erc8004" });
console.log(`UAID ${uaid}`);
const out = await publishProfile({ accountId: desk.accountId, client: desk.client, profile: deskProfile({ accountId: desk.accountId, uaid, ensName: `check.${ens.parent}`, origin: ORIGIN, erc8004: { agentId: reg.agentId, chainId: reg.chainId, registry: reg.registry } }) });
console.log(`profile topic ${out.profileTopicId}  memo ${out.memo}  ${out.messages} chunks  memo tx ${out.memoTx}`);
const acct = await (await fetch(`https://testnet.mirrornode.hedera.com/api/v1/accounts/${desk.accountId}`)).json() as { memo: string };
console.log(`mirror account memo: ${acct.memo}`);
const topicUrl = hashscan.topic(out.profileTopicId);
await recordArtefact({ name: "hcs11-desk-profile", kind: "hcs-topic", chain: "hedera-testnet", url: topicUrl, id: out.profileTopicId, note: `HCS-11 profile; account memo ${acct.memo}; UAID ${uaid}` });
const links = [{ label: "desk account (memo hcs-11:...)", url: hashscan.account(desk.accountId), chain: "hedera-testnet" }, { label: "ERC-8004 registration (desk)", url: `https://hashscan.io/testnet/transaction/${reg.registerTx}`, chain: "hedera-testnet" }];
await recordProof("SDA-X6", { url: topicUrl, chain: "hedera-testnet", note: "HCS-11 profile topic for the desk with the HCS-14 UAID inside; account memo points at it", links });
await recordProof("MPA-X5", { url: `https://hashscan.io/testnet/transaction/${reg.registerTx}`, chain: "hedera-testnet", note: `ERC-8004 registration (agentId ${reg.agentId}) on chain 296 plus HCS-14 UAID in the HCS-11 profile`, links: [{ label: "HCS-11 profile topic", url: topicUrl, chain: "hedera-testnet" }] });
desk.client.close();
process.exit(0);
