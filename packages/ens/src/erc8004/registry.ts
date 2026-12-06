// ERC-8004 IdentityRegistry: register an agent URI and read it back (ENSIP-25 two-way link, INTEGRATION §6.2).
import { parseEventLogs, type Hex, type PublicClient, type WalletClient } from "viem";
import { ERC8004_REGISTRY } from "../config.ts";
import { identityRegistryAbi } from "../abi.ts";

export type AgentRegistration = { agentId: bigint; tx: Hex };

/** `register(agentURI)`; the agent id comes from the `Registered` event. The caller's account becomes the agent's owner. */
export async function registerAgent(wallet: WalletClient, pub: PublicClient, agentURI: string): Promise<AgentRegistration> {
  const hash = await wallet.writeContract({ address: ERC8004_REGISTRY, abi: identityRegistryAbi, functionName: "register", args: [agentURI], account: wallet.account!, chain: wallet.chain, gas: 600_000n });
  const receipt = await pub.waitForTransactionReceipt({ hash, timeout: 180_000 });
  if (receipt.status !== "success") throw new Error(`ERC-8004 register reverted: ${hash}`);
  const [ev] = parseEventLogs({ abi: identityRegistryAbi, logs: receipt.logs, eventName: "Registered" });
  if (!ev) throw new Error(`no Registered event in ${hash}`);
  return { agentId: ev.args.agentId, tx: hash };
}

export async function readAgentUri(pub: PublicClient, agentId: bigint): Promise<string> {
  return pub.readContract({ address: ERC8004_REGISTRY, abi: identityRegistryAbi, functionName: "tokenURI", args: [agentId] });
}
