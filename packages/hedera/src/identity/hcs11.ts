// HCS-11 agent profile for the desk account. The profile is stored as an HCS-1 file (a topic whose memo is `<sha256>:none:base64`, one
// `{o,c}` message per chunk of a base64 data URI) and the account memo points at it (`hcs-11:hcs://1/<topic>`). The HCS-14 UAID rides
// inside the profile. The standards SDK's own inscriber needs a Kiloscribe login (401 for our key), so the HCS-1 write is done here
// directly with the Hiero SDK; the SDK is still used for the profile types and the UAID. The desk pays the (tiny) HCS fees.
import { createHash } from "node:crypto";
import { AccountUpdateTransaction, TopicCreateTransaction, TopicMessageSubmitTransaction, type Client } from "@hiero-ledger/sdk";
import { ProfileType, AIAgentType, AIAgentCapability, type AIAgentProfile } from "@hashgraphonline/standards-sdk";

export type DeskProfileInput = { accountId: string; uaid: string; ensName: string; origin: string; erc8004: { agentId: string; chainId: number; registry: string } };

export function deskProfile(i: DeskProfileInput): AIAgentProfile {
  return {
    version: "1.0",
    type: ProfileType.AI_AGENT,
    display_name: "Bunker desk",
    alias: "bunker-desk",
    bio: "Sells post-quantum readiness to other agents over x402 on Hedera: Check, Notary and Threat. Agents can pull the alarm; they can never pick the exit.",
    uaid: i.uaid,
    base_account: i.accountId,
    properties: {
      ens: i.ensName, endpoints: { web: i.origin, mcp: `${i.origin}/api/mcp`, a2a: `${i.origin}/.well-known/agent-card.json` },
      erc8004: i.erc8004, x402: { network: "hedera:testnet", payTo: i.accountId },
    },
    aiAgent: { type: AIAgentType.AUTONOMOUS, capabilities: [AIAgentCapability.MARKET_INTELLIGENCE, AIAgentCapability.TRANSACTION_ANALYTICS, AIAgentCapability.SMART_CONTRACT_AUDIT], model: "Bunker desk (deterministic checks, ML-DSA-65 + SLH-DSA signatures)", creator: "Bunker" },
  };
}

export type PublishedProfile = { profileTopicId: string; memo: string; messages: number; createTx: string; memoTx: string };

const CHUNK = 700;

/** Stores the profile as an HCS-1 file and sets the desk's account memo. `client` must be operated by the desk (its key signs the memo update). */
export async function publishProfile(o: { accountId: string; client: Client; profile: AIAgentProfile }): Promise<PublishedProfile> {
  const json = JSON.stringify(o.profile);
  const hash = createHash("sha256").update(json).digest("hex");
  const uri = `data:application/json;base64,${Buffer.from(json).toString("base64")}`;
  const create = await new TopicCreateTransaction().setTopicMemo(`${hash}:none:base64`).execute(o.client);
  const profileTopicId = (await create.getReceipt(o.client)).topicId!.toString();
  const chunks = uri.match(new RegExp(`.{1,${CHUNK}}`, "gs")) ?? [];
  for (const [i, c] of chunks.entries()) {
    const m = await new TopicMessageSubmitTransaction().setTopicId(profileTopicId).setMessage(JSON.stringify({ o: i, c })).execute(o.client);
    await m.getReceipt(o.client);
  }
  const memo = `hcs-11:hcs://1/${profileTopicId}`;
  const upd = await new AccountUpdateTransaction().setAccountId(o.accountId).setAccountMemo(memo).execute(o.client);
  await upd.getReceipt(o.client);
  return { profileTopicId, memo, messages: chunks.length, createTx: create.transactionId.toString(), memoTx: upd.transactionId.toString() };
}
