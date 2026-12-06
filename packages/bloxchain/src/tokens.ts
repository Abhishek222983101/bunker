import type { Address } from "viem";

/** Circle testnet USDC on Base Sepolia, 6 decimals ([OBSERVED 6 Dec], re-checked on BaseScan before whitelisting). Not a Bloxchain address. */
export const USDC: Address = "0x036CbD53842c5426634e7929541eC2318f3dCF7e";
/**
 * A deliberately NON-whitelisted ERC-20 for the TargetNotWhitelisted proof: the canonical OP-stack WETH predeploy.
 * It is never funded or used for anything else.
 */
export const OTHER_TOKEN: Address = "0x4200000000000000000000000000000000000006";
export const USDC_DECIMALS = 6;
export const usdc = (whole: number | string): bigint => {
  const [w, f = ""] = String(whole).split(".");
  return BigInt(w!) * 1_000_000n + BigInt((f + "000000").slice(0, 6));
};
export const fmtUsdc = (n: bigint): string => `${n / 1_000_000n}.${(n % 1_000_000n).toString().padStart(6, "0")}`;

import { parseAbi, type PublicClient, type WalletClient } from "viem";
const erc20 = parseAbi(["function balanceOf(address) view returns (uint256)", "function transfer(address,uint256) returns (bool)"]);
export const tokenBalance = (pub: PublicClient, token: Address, who: Address): Promise<bigint> =>
  pub.readContract({ address: token, abi: erc20, functionName: "balanceOf", args: [who] });
/** Plain EOA ERC-20 transfer (used for the float, P5.6). Returns the mined hash. */
export async function tokenTransfer(pub: PublicClient, wallet: WalletClient, token: Address, to: Address, amount: bigint) {
  const hash = await wallet.writeContract({ address: token, abi: erc20, functionName: "transfer", args: [to, amount], account: wallet.account!, chain: pub.chain });
  const receipt = await pub.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`transfer reverted ${hash}`);
  return hash;
}
