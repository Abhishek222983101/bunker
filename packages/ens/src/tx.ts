import type { Hex, PublicClient, TransactionReceipt, WalletClient, WriteContractParameters } from "viem";

/** Sends a contract write and waits for it to be mined; throws if the receipt is reverted. */
export async function send(wallet: WalletClient, pub: PublicClient, params: WriteContractParameters): Promise<{ hash: Hex; receipt: TransactionReceipt }> {
  const hash = await wallet.writeContract(params);
  const receipt = await pub.waitForTransactionReceipt({ hash, timeout: 180_000 });
  if (receipt.status !== "success") throw new Error(`transaction reverted: ${hash}`);
  return { hash, receipt };
}
