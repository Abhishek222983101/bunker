// ENSIP-28 owned-account consent: the account itself signs an EIP-712 `Consent`, stored as
// `accounts[<chainId>][<0xlowercase>] = abi.encode(uint256 expiresAt, bytes signature)`.
import { decodeAbiParameters, encodeAbiParameters, namehash, parseAbiParameters, recoverTypedDataAddress, type Address, type Hex, type LocalAccount } from "viem";
import { SEPOLIA_ID } from "../config.ts";

const TWO_YEARS_S = 2 * 365 * 24 * 3600;

export type ConsentInput = {
  name: string;
  accountChainId: number;
  account: Address;
  expiresAt: bigint;
  /** Chain where the name's records live (the EIP-712 domain chain id). */
  recordsChainId?: number;
};

export const consentTypedData = (c: ConsentInput) =>
  ({
    domain: { name: "ENS Name Owned Accounts", version: "1", chainId: c.recordsChainId ?? SEPOLIA_ID },
    types: { Consent: [
      { name: "node", type: "bytes32" }, { name: "accountChainId", type: "uint256" },
      { name: "account", type: "address" }, { name: "expiresAt", type: "uint256" },
    ] },
    primaryType: "Consent",
    message: { node: namehash(c.name), accountChainId: BigInt(c.accountChainId), account: c.account, expiresAt: c.expiresAt },
  }) as const;

/** The account signs its own consent. */
export async function signConsent(signer: LocalAccount, c: Omit<ConsentInput, "account">): Promise<Hex> {
  return signer.signTypedData(consentTypedData({ ...c, account: signer.address }));
}

export const encodeConsentRecord = (expiresAt: bigint, signature: Hex): Hex => encodeAbiParameters(parseAbiParameters("uint256, bytes"), [expiresAt, signature]);

export function decodeConsentRecord(value: Hex): { expiresAt: bigint; signature: Hex } {
  const [expiresAt, signature] = decodeAbiParameters(parseAbiParameters("uint256, bytes"), value);
  return { expiresAt, signature };
}

/** `accounts[<chainId>]`: consecutive 32-byte words, each an address. */
export const encodeAccountList = (accounts: Address[]): Hex =>
  encodeAbiParameters(accounts.map(() => ({ type: "address" as const })), accounts);

export function decodeAccountList(value: Hex): Address[] {
  const words = (value.length - 2) / 64;
  return decodeAbiParameters(Array.from({ length: words }, () => ({ type: "address" as const })), value) as Address[];
}

export type ConsentVerdict = { ok: true; expiresAt: bigint } | { ok: false; reason: string };

/** Offline check for EOA accounts (ecrecover). Contract accounts would need ERC-1271 and are not listed by Bunker. */
export async function verifyConsent(c: Omit<ConsentInput, "expiresAt">, record: Hex, nowS = Math.floor(Date.now() / 1000)): Promise<ConsentVerdict> {
  let decoded: { expiresAt: bigint; signature: Hex };
  try { decoded = decodeConsentRecord(record); } catch { return { ok: false, reason: "malformed record" }; }
  const { expiresAt, signature } = decoded;
  if (expiresAt === 0n) return { ok: false, reason: "expiresAt is zero" };
  if (signature === "0x") return { ok: false, reason: "empty signature" };
  if (BigInt(nowS) >= expiresAt) return { ok: false, reason: "expired" };
  if (expiresAt > BigInt(nowS + TWO_YEARS_S)) return { ok: false, reason: "expires more than two years ahead" };
  try {
    const signer = await recoverTypedDataAddress({ ...consentTypedData({ ...c, expiresAt }), signature });
    return signer.toLowerCase() === c.account.toLowerCase() ? { ok: true, expiresAt } : { ok: false, reason: "signature is not from the account" };
  } catch { return { ok: false, reason: "bad signature" }; }
}

/** `accounts-chains`: the chain ids that have an `accounts[<chainId>]` list, so readers need not scan logs. */
export const encodeChainList = (chainIds: number[]): Hex => encodeAbiParameters(chainIds.map(() => ({ type: "uint256" as const })), chainIds.map(BigInt));

export function decodeChainList(value: Hex): number[] {
  const words = (value.length - 2) / 64;
  return (decodeAbiParameters(Array.from({ length: words }, () => ({ type: "uint256" as const })), value) as bigint[]).map(Number);
}
