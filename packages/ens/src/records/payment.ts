// ENSIP-31 `payment-preference`: USDC on Hedera first, then HBAR, then USDC on Base Sepolia (DESIGN-KERNEL).
import { numberToHex, pad, type Address, type Hex } from "viem";
import { BASE_SEPOLIA_ID, HEDERA_TESTNET_ID } from "../config.ts";
import { concatEntries, encodeErc7930 } from "./erc7930.ts";

/** A Hedera token id `0.0.N` as its long-zero EVM address (N left-padded to 20 bytes). */
export function hederaTokenEvmAddress(tokenId: string): Address {
  const m = /^0\.0\.(\d+)$/.exec(tokenId);
  if (!m) throw new Error(`not a Hedera entity id: ${tokenId}`);
  return pad(numberToHex(BigInt(m[1]!)), { size: 20 }) as Address;
}

export type PaymentAsset = { chainId: number; address?: Address };

export function paymentPreference(assets: PaymentAsset[]): Hex {
  return concatEntries(assets.map((a) => encodeErc7930(a.chainId, a.address)));
}

/** Circle USDC on Base Sepolia (checked on chain by scripts/ens/preflight.ts). */
export const USDC_BASE_SEPOLIA: Address = "0x036CbD53842c5426634e7929541eC2318f3dCF7e";

export const bunkerPaymentPreference = (hederaUsdcId: string): Hex =>
  paymentPreference([
    { chainId: HEDERA_TESTNET_ID, address: hederaTokenEvmAddress(hederaUsdcId) },
    { chainId: HEDERA_TESTNET_ID },
    { chainId: BASE_SEPOLIA_ID, address: USDC_BASE_SEPOLIA },
  ]);

/** Splits a `payment-preference` value into ERC-7930 entries; returns null when any entry is malformed (clients ignore the whole record). */
export function parsePaymentPreference(value: Hex): Array<{ chainId: number; address: Address | null }> | null {
  const b = Buffer.from(value.slice(2), "hex");
  const out: Array<{ chainId: number; address: Address | null }> = [];
  let i = 0;
  while (i < b.length) {
    if (i + 5 > b.length || b[i] !== 0 || b[i + 1] !== 1 || b[i + 2] !== 0 || b[i + 3] !== 0) return null;
    const refLen = b[i + 4]!;
    const refEnd = i + 5 + refLen;
    if (refLen === 0 || refEnd >= b.length) return null;
    const addrLen = b[refEnd]!;
    if ((addrLen !== 0 && addrLen !== 20) || refEnd + 1 + addrLen > b.length) return null;
    out.push({ chainId: Number(BigInt(`0x${b.subarray(i + 5, refEnd).toString("hex")}`)), address: addrLen ? (`0x${b.subarray(refEnd + 1, refEnd + 1 + addrLen).toString("hex")}` as Address) : null });
    i = refEnd + 1 + addrLen;
  }
  return out;
}
