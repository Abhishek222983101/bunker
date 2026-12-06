// P5.2: pure key helpers. Persistence (encrypted agent_keys, chain "base") lives in scripts/bloxchain/lib/store.ts.
import { privateKeyToAccount, type PrivateKeyAccount } from "viem/accounts";
import { createPublicClient, createWalletClient, http, type Hex, type PublicClient, type WalletClient } from "viem";
import { CHAIN } from "./official.ts";

/** Actors in the fleet (agent_keys.agent names, chain "base"). */
export const ACTORS = { broadcaster: "blox-broadcaster", requester: "blox-requester", reviewerDev: "blox-reviewer-dev" } as const;

export const hex32 = (b: Uint8Array): Hex => `0x${Buffer.from(b).toString("hex")}`;
export const accountFromBytes = (b: Uint8Array): PrivateKeyAccount => privateKeyToAccount(hex32(b));
/** Accepts the owner key file contents, with or without 0x. */
export const accountFromText = (t: string): PrivateKeyAccount => privateKeyToAccount((t.trim().startsWith("0x") ? t.trim() : `0x${t.trim()}`) as Hex);

export function clients(rpcUrl: string | undefined, account?: PrivateKeyAccount): { pub: PublicClient; wallet: WalletClient } {
  const transport = http(rpcUrl);
  const pub = createPublicClient({ chain: CHAIN, transport });
  const wallet = createWalletClient({ chain: CHAIN, transport, ...(account ? { account } : {}) });
  return { pub: pub as PublicClient, wallet: wallet as WalletClient };
}
