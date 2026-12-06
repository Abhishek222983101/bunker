// Enhanced Access Control on the PermissionedResolver (INTEGRATION §5). `grantRoles` reverts on this resolver, so setter rights are
// granted with `grantSetterRoles(bytes setter, address account)`; the setter bytes are a no-op setter call for the key.
import { encodeFunctionData, keccak256, stringToHex, type Address, type Hex, type PublicClient, type WalletClient } from "viem";
import { resolverAbi } from "../abi.ts";
import { send } from "../tx.ts";

export const ROLE_SET_ADDRESS = 1n << 0n;
export const ROLE_SET_TEXT = 1n << 4n;
export const ROLE_SET_DATA = 1n << 24n;

export type SetterScope = { kind: "text"; key: string } | { kind: "data"; key: string } | { kind: "address"; coinType: bigint };

const ROOT_DNS = "0x00" as const;

export function setterRole(s: SetterScope): bigint {
  return s.kind === "text" ? ROLE_SET_TEXT : s.kind === "data" ? ROLE_SET_DATA : ROLE_SET_ADDRESS;
}

/** EAC resource for a setter scope: keccak256 of the key string (text, data) or of the 32-byte coin type (address). Verified on chain by `hasRoles`. */
export function setterResource(s: SetterScope): bigint {
  if (s.kind === "address") return BigInt(keccak256(`0x${s.coinType.toString(16).padStart(64, "0")}`));
  return BigInt(keccak256(stringToHex(s.key)));
}

export function encodeSetter(s: SetterScope): Hex {
  switch (s.kind) {
    case "text": return encodeFunctionData({ abi: resolverAbi, functionName: "setText", args: [ROOT_DNS, s.key, ""] });
    case "data": return encodeFunctionData({ abi: resolverAbi, functionName: "setData", args: [ROOT_DNS, s.key, "0x"] });
    case "address": return encodeFunctionData({ abi: resolverAbi, functionName: "setAddress", args: [ROOT_DNS, s.coinType, "0x"] });
  }
}

/** Signed by a holder of the root role on `resolver` (the owner). */
export async function grantSetter(wallet: WalletClient, pub: PublicClient, o: { resolver: Address; account: Address; scope: SetterScope }): Promise<Hex> {
  const { hash } = await send(wallet, pub, { address: o.resolver, abi: resolverAbi, functionName: "grantSetterRoles", args: [encodeSetter(o.scope), o.account], account: wallet.account!, chain: wallet.chain });
  return hash;
}

export async function mayWrite(pub: PublicClient, o: { resolver: Address; account: Address; scope: SetterScope }): Promise<boolean> {
  return pub.readContract({ address: o.resolver, abi: resolverAbi, functionName: "hasRoles", args: [setterResource(o.scope), setterRole(o.scope), o.account] });
}

export type MatrixRow = { resolver: Address; account: Address; scope: SetterScope };

/** The live EAC matrix: one `hasRoles` read per row. Shown as-is in the UI, never hard-coded. */
export async function readMatrix(pub: PublicClient, rows: MatrixRow[]): Promise<Array<MatrixRow & { allowed: boolean }>> {
  return Promise.all(rows.map(async (r) => ({ ...r, allowed: await mayWrite(pub, r) })));
}
