// The forbidden-edit proof (INTEGRATION §9): an agent key writes a record it has no right to. An explicit `gas` skips
// estimation, so the revert is mined (and costs gas); a replay at the previous block decodes the error name.
import { BaseError, ContractFunctionRevertedError, decodeErrorResult, encodeFunctionData, type Address, type Hex, type PublicClient, type WalletClient } from "viem";
import { resolverAbi } from "../abi.ts";
import { dnsEncode } from "../util.ts";

export type ForbiddenEdit = { hash: Hex; status: "reverted" | "success"; blockNumber: bigint; error?: { name: string; args?: readonly unknown[] } };

export type ForbiddenTarget = { kind: "text"; key: string; value: string } | { kind: "address"; coinType: bigint; value: Hex };

export async function forbiddenEdit(wallet: WalletClient, pub: PublicClient, o: { resolver: Address; name: string; target: ForbiddenTarget }): Promise<ForbiddenEdit> {
  const dns = dnsEncode(o.name);
  const data = o.target.kind === "text"
    ? encodeFunctionData({ abi: resolverAbi, functionName: "setText", args: [dns, o.target.key, o.target.value] })
    : encodeFunctionData({ abi: resolverAbi, functionName: "setAddress", args: [dns, o.target.coinType, o.target.value] });
  const account = wallet.account!;
  const hash = await wallet.sendTransaction({ account, chain: wallet.chain, to: o.resolver, data, gas: 300_000n });
  const receipt = await pub.waitForTransactionReceipt({ hash, timeout: 180_000 });
  if (receipt.status === "success") return { hash, status: "success", blockNumber: receipt.blockNumber };
  const error = await replayError(pub, { to: o.resolver, data, account: account.address, block: receipt.blockNumber - 1n });
  return { hash, status: "reverted", blockNumber: receipt.blockNumber, ...(error ? { error } : {}) };
}

async function replayError(pub: PublicClient, o: { to: Address; data: Hex; account: Address; block: bigint }) {
  try {
    await pub.call({ to: o.to, data: o.data, account: o.account, blockNumber: o.block });
  } catch (e) {
    if (e instanceof BaseError) {
      const rev = e.walk((x) => x instanceof ContractFunctionRevertedError);
      const raw = (rev as { raw?: Hex } | null)?.raw ?? (e.walk((x) => typeof (x as { data?: unknown }).data === "string") as { data?: Hex } | null)?.data;
      if (raw && raw !== "0x") {
        try { const d = decodeErrorResult({ abi: resolverAbi, data: raw }); return { name: d.errorName, args: d.args }; } catch { /* unknown selector */ }
      }
    }
  }
  return undefined;
}
