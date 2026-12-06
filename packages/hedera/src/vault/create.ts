// P6.1: the 2-of-2 vault {guard, phone} and the sealed hollow accounts (ARCH §3.3, §9.8).
import {
  AccountCreateTransaction, AccountId, Hbar, KeyList, PublicKey, TokenId, TransferTransaction, type Client,
} from "@hiero-ledger/sdk";
import { USDC } from "../constants.ts";

export type Funder = { client: Client; accountId: string };

/** vault = KeyList([guardPub, phonePub], threshold 2). Token associations are automatic (-1), so no vault signature is needed. */
export async function createVault(funder: Funder, guardPub: PublicKey, phonePubCompressed: string, hbar: bigint, memo = "bunker:vault"): Promise<{ vaultId: string; txId: string }> {
  const phonePub = PublicKey.fromBytesECDSA(Buffer.from(phonePubCompressed, "hex"));
  const resp = await new AccountCreateTransaction()
    .setKeyWithoutAlias(new KeyList([guardPub, phonePub], 2))
    .setInitialBalance(Hbar.fromTinybars(hbar.toString()))
    .setMaxAutomaticTokenAssociations(-1)
    .setAccountMemo(memo)
    .execute(funder.client);
  const receipt = await resp.getReceipt(funder.client);
  return { vaultId: receipt.accountId!.toString(), txId: resp.transactionId.toString() };
}

export async function fundVaultUsdc(funder: Funder, vaultId: string, micro: bigint): Promise<string> {
  const resp = await new TransferTransaction()
    .setTransactionMemo("bunker vault USDC seed")
    .addTokenTransfer(TokenId.fromString(USDC.id), AccountId.fromString(funder.accountId), -Number(micro))
    .addTokenTransfer(TokenId.fromString(USDC.id), AccountId.fromString(vaultId), Number(micro))
    .execute(funder.client);
  await resp.getReceipt(funder.client);
  return resp.transactionId.toString();
}

/** Sending HBAR to an EVM alias that has no account creates a hollow account (no key until the phone first signs). */
export async function createSealed(funder: Funder, evmAddress: string, tinybar: bigint, label: string): Promise<string> {
  const resp = await new TransferTransaction()
    .setTransactionMemo(`bunker ${label} (hollow)`)
    .addHbarTransfer(AccountId.fromString(funder.accountId), Hbar.fromTinybars((-tinybar).toString()))
    .addHbarTransfer(AccountId.fromEvmAddress(0, 0, evmAddress), Hbar.fromTinybars(tinybar.toString()))
    .execute(funder.client);
  await resp.getReceipt(funder.client);
  return resp.transactionId.toString();
}
