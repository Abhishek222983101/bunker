// P5.3: mint the fleet from the official BasicFactory. The owner EOA must be msg.sender (RestrictedOwner otherwise).
import { BasicFactory, assertOwnedAccount } from "@bloxchain/sdk";
import type { Address, PublicClient, WalletClient } from "viem";
import { CHAIN, resolveBase } from "./official.ts";

export const TIMELOCK_SEC = 86_400n; // BasicAccount floor is 1 day
export const FLEET = [{ key: "bunker", name: "Bunker Vault", index: 0n }, { key: "client", name: "Client Vault (demo)", index: 1n }] as const;
export type FleetKey = (typeof FLEET)[number]["key"];

export type MintInput = { pub: PublicClient; wallet: WalletClient; owner: Address; broadcaster: Address; recovery: Address; index: bigint };
export type Minted = { address: Address; index: bigint; txHash?: `0x${string}`; gasUsed?: bigint; reused: boolean };

export async function mintVault(i: MintInput): Promise<Minted> {
  const base = resolveBase();
  const f = new BasicFactory(i.pub, i.wallet, base.factory, CHAIN, base.mintGasLimit);
  const predicted = await f.predictClone({ deployer: i.owner, initialOwner: i.owner, index: i.index });
  if (((await i.pub.getCode({ address: predicted })) ?? "0x") !== "0x") {
    await assertOwnedAccount(i.pub, predicted, i.owner);
    return { address: predicted, index: i.index, reused: true };
  }
  const r = await f.cloneBloxDeterministic(
    { initialOwner: i.owner, broadcaster: i.broadcaster, recovery: i.recovery, timeLockPeriodSec: TIMELOCK_SEC, index: i.index },
    { from: i.owner },
  );
  const receipt = await r.wait();
  if (receipt.status !== "success") throw new Error(`mint reverted: ${r.hash}`);
  const address = f.cloneAddressFromReceipt(receipt) ?? predicted;
  await assertOwnedAccount(i.pub, address, i.owner);
  return { address, index: i.index, txHash: r.hash, gasUsed: receipt.gasUsed, reused: false };
}
