import { toHex, type Hex } from "viem";
import { packetToBytes } from "viem/ens";

/** DNS wire encoding the PermissionedResolver setters take (not the namehash). */
export const dnsEncode = (name: string): Hex => toHex(packetToBytes(name));

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
