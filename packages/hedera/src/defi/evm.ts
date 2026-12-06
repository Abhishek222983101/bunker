// Thin EVM layer: reads over hashio (viem), writes as Hiero ContractExecuteTransaction signed by the agent's own key
// (so the raw key never leaves the SDK and every secp256k1 signature goes through the SDK/D36 path).
import { createPublicClient, http, type Abi, type PublicClient } from "viem";
import { ContractExecuteTransaction, ContractId, Hbar, HbarUnit, type Client } from "@hiero-ledger/sdk";
import { JSON_RPC_URL } from "./constants.ts";

let pc: PublicClient | undefined;
export const publicClient = (): PublicClient => (pc ??= createPublicClient({ transport: http(JSON_RPC_URL, { retryCount: 3, timeout: 20_000 }) }) as PublicClient);

export type ExecResult = { txId: string; url: string; status: string };

const hashscan = (txId: string) => `https://hashscan.io/testnet/transaction/${encodeURIComponent(txId)}`;

/** One contract call. `payableTinybars` is the HBAR sent with it. Throws with the receipt status on failure (gas is still spent). */
export async function execute(client: Client, o: { contractId: string; data: `0x${string}`; gas: number; payableTinybars?: bigint }): Promise<ExecResult> {
  const tx = new ContractExecuteTransaction().setContractId(ContractId.fromString(o.contractId)).setGas(o.gas).setFunctionParameters(Buffer.from(o.data.slice(2), "hex"));
  if (o.payableTinybars && o.payableTinybars > 0n) tx.setPayableAmount(Hbar.from(o.payableTinybars.toString(), HbarUnit.Tinybar));
  const resp = await tx.execute(client);
  const txId = resp.transactionId.toString();
  const receipt = await resp.getReceipt(client).catch((e: Error) => { throw new Error(`${e.message} (${hashscan(txId)})`); });
  return { txId, url: hashscan(txId), status: receipt.status.toString() };
}

export type { Abi };
