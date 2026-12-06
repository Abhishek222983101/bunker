// HCS-14 UAID for an agent, built with the standards SDK (AID from canonical agent data, routing params appended).
import { HCS14Client, createUaid } from "@hashgraphonline/standards-sdk";

export type UaidInput = { name: string; version: string; protocol: string; accountId: string; registry: string; network?: "testnet" | "mainnet" };

/** `uaid:aid:<hash>;uid=<account>;registry=<registry>;proto=<protocol>;nativeId=hedera:<network>:<account>` */
export async function agentUaid(i: UaidInput): Promise<string> {
  const nativeId = `hedera:${i.network ?? "testnet"}:${i.accountId}`;
  const { normalized } = new HCS14Client().canonicalizeAgentData({ registry: i.registry, name: i.name, version: i.version, protocol: i.protocol, nativeId: i.accountId, skills: [] });
  return createUaid(normalized, { uid: i.accountId, registry: i.registry, proto: i.protocol, nativeId });
}
