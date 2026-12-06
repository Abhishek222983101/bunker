// ERC-7930 interoperable addresses for EVM chains (ENSIP-25 keys, ENSIP-31 payment entries).
// Layout: version(2)=0001 | chain type(2)=0000 (eip155) | ref length(1) | ref (minimal big-endian chain id) | address length(1) | address.
import { bytesToHex, hexToBytes, isAddress, concatHex, toHex, type Address, type Hex } from "viem";

export function encodeErc7930(chainId: number | bigint, address?: Address): Hex {
  const ref = hexToBytes(toHex(BigInt(chainId)));
  if (address !== undefined && !isAddress(address, { strict: false })) throw new Error(`not an address: ${address}`);
  const addr = address ? hexToBytes(address) : new Uint8Array();
  return bytesToHex(Uint8Array.from([0x00, 0x01, 0x00, 0x00, ref.length, ...ref, addr.length, ...addr]));
}

/** ENSIP-25 text key linking a name to an ERC-8004 agent: `agent-registration[<erc7930 registry>][<agentId>]`. */
export const agentRegistrationKey = (chainId: number, registry: Address, agentId: string | bigint): string =>
  `agent-registration[${encodeErc7930(chainId, registry)}][${agentId}]`;

/** Concatenates entries with no delimiter (ENSIP-31 `payment-preference`). */
export const concatEntries = (entries: Hex[]): Hex => concatHex(entries);

/** Inverse of `encodeErc7930` for EVM entries; null when malformed. */
export function decodeErc7930(value: string): { chainId: number; address: Address | null } | null {
  const m = /^0x0001(0000)([0-9a-f]{2})([0-9a-f]*)$/i.exec(value);
  if (!m) return null;
  const refLen = parseInt(m[2]!, 16);
  const rest = m[3]!;
  if (refLen === 0 || rest.length < refLen * 2 + 2) return null;
  const addrLen = parseInt(rest.slice(refLen * 2, refLen * 2 + 2), 16);
  const addr = rest.slice(refLen * 2 + 2);
  if (addr.length !== addrLen * 2 || (addrLen !== 0 && addrLen !== 20)) return null;
  return { chainId: Number(BigInt(`0x${rest.slice(0, refLen * 2)}`)), address: addrLen ? (`0x${addr}` as Address) : null };
}
