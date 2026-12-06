// Register the parent name on Sepolia ENSv2, paying in MockUSDC (INTEGRATION §2). The real resolver goes into the
// commitment and the registration, so the name resolves (the zero-resolver trap).
import { randomBytes } from "node:crypto";
import { toHex, zeroAddress, zeroHash, type Address, type Hex, type PublicClient, type WalletClient } from "viem";
import { ENS_V2 } from "../config.ts";
import { erc20Abi, ethRegistrarAbi } from "../abi.ts";
import { send } from "../tx.ts";
import { sleep } from "../util.ts";

export const ONE_YEAR = 31_536_000n;

export async function isLabelAvailable(pub: PublicClient, label: string): Promise<boolean> {
  return pub.readContract({ address: ENS_V2.ethRegistrar, abi: ethRegistrarAbi, functionName: "isAvailable", args: [label] });
}

export type Registration = { commitTx: Hex; registerTx: Hex; price: bigint };

export async function registerParent(wallet: WalletClient, pub: PublicClient, o: { label: string; owner: Address; resolver: Address; duration?: bigint }): Promise<Registration> {
  const duration = o.duration ?? ONE_YEAR;
  const account = wallet.account!;
  const base = { account, chain: wallet.chain } as const;
  const [price, premium] = await pub.readContract({ address: ENS_V2.ethRegistrar, abi: ethRegistrarAbi, functionName: "getRegisterPrice", args: [o.label, duration, ENS_V2.mockUsdc] });
  const total = price + premium;
  await send(wallet, pub, { ...base, address: ENS_V2.mockUsdc, abi: erc20Abi, functionName: "mint", args: [o.owner, total] });
  await send(wallet, pub, { ...base, address: ENS_V2.mockUsdc, abi: erc20Abi, functionName: "approve", args: [ENS_V2.ethRegistrar, total] });
  const secret = toHex(randomBytes(32));
  const args = [o.label, o.owner, secret, zeroAddress, o.resolver, duration, zeroHash] as const;
  const commitment = await pub.readContract({ address: ENS_V2.ethRegistrar, abi: ethRegistrarAbi, functionName: "makeCommitment", args });
  const { hash: commitTx } = await send(wallet, pub, { ...base, address: ENS_V2.ethRegistrar, abi: ethRegistrarAbi, functionName: "commit", args: [commitment] });
  await sleep(70_000);
  const { hash: registerTx } = await send(wallet, pub, {
    ...base, address: ENS_V2.ethRegistrar, abi: ethRegistrarAbi, functionName: "register",
    args: [o.label, o.owner, secret, zeroAddress, o.resolver, duration, ENS_V2.mockUsdc, zeroHash],
  });
  return { commitTx, registerTx, price: total };
}
