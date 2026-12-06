// Constants for ENSv2 on Sepolia and ERC-8004 (DESIGN-KERNEL.md, ens/INTEGRATION.md §1). The parent name is the only name in config.
import type { Address } from "viem";

export const SEPOLIA_ID = 11155111;
export const HEDERA_TESTNET_ID = 296;
export const BASE_SEPOLIA_ID = 84532;
/** SLIP-44 coin type for Hedera (ENSIP-9 address records). */
export const HEDERA_COIN = 3030n;
export const ETH_COIN = 60n;

export const ENS_V2 = {
  ethRegistrar: "0xf633e7fc17e2bbe0d0965d18ec1821dcb754a3d3",
  ethRegistry: "0xd4ebcbbdf463c9c45784603db0ddd499bc44a8b4",
  universalResolver: "0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe",
  verifiableFactory: "0xda70306c98e97ece36f997a21368e53298572991",
  permissionedResolverImpl: "0x115eb53f0c60696633855f90b138178fb40b2b2c",
  userRegistryImpl: "0x0822d199699f0a9d378617817a1439663234a126",
  mockUsdc: "0x240b0316df57887dbbe58b586508b19e633a14aa",
} as const satisfies Record<string, Address>;

/** ERC-8004 IdentityRegistry: same address on Hedera testnet (0.0.7919997) and Sepolia. */
export const ERC8004_REGISTRY: Address = "0x8004A818BFB912233c491871b3d84c89A494BD9e";
export const HASHIO_RPC = "https://testnet.hashio.io/api";
export const PUBLIC_SEPOLIA_RPC = "https://ethereum-sepolia-rpc.publicnode.com";

export const sepoliaRpc = () => process.env.SEPOLIA_RPC_URL || PUBLIC_SEPOLIA_RPC;
export const hederaRpc = () => process.env.HEDERA_JSON_RPC || HASHIO_RPC;
export const parentName = () => process.env.ENS_PARENT || "bunkerdesk.eth";

/** The agent subnames under the parent (DESIGN-KERNEL "Agents"). `check` and `notary` are served by the desk agent. */
export const FLEET_LABELS = ["watch", "check", "notary", "cfo", "guard", "key"] as const;
export type FleetLabel = (typeof FLEET_LABELS)[number];

export const explorer = {
  sepoliaTx: (h: string) => `https://sepolia.etherscan.io/tx/${h}`,
  sepoliaAddress: (a: string) => `https://sepolia.etherscan.io/address/${a}`,
  ensApp: (name: string) => `https://sepolia.app.ens.domains/${name}`,
  hashscanEvmTx: (h: string) => `https://hashscan.io/testnet/transaction/${h}`,
};
