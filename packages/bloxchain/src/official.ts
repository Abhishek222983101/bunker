// P5.1: official Bloxchain addresses, resolved from the JSON that ships with @bloxchain/contracts. Never hard-coded.
import official from "@bloxchain/contracts/official-deployed-addresses.json" with { type: "json" };
import contractsPkg from "@bloxchain/contracts/package.json" with { type: "json" };
import sdkPkg from "@bloxchain/sdk/package.json" with { type: "json" };
import viemPkg from "viem/package.json" with { type: "json" };
import {
  resolveOfficialNetwork, assertNetworkIsOfficial, getOfficialBasicMint, getOfficialAddress, basicFactorySendGasLimit,
  type OfficialAddressesFile,
} from "@bloxchain/sdk";
import type { Address } from "viem";
import { baseSepolia } from "viem/chains";

export const CHAIN = baseSepolia;
export const EXPLORER = "https://sepolia.basescan.org";
export const tx = (hash: string) => `${EXPLORER}/tx/${hash}`;
export const addr = (a: string) => `${EXPLORER}/address/${a}`;

export const versions = {
  "@bloxchain/sdk": sdkPkg.version as string,
  "@bloxchain/contracts": contractsPkg.version as string,
  viem: viemPkg.version as string,
};

export type OfficialBase = {
  factory: Address; implementation: Address; engineBlox: Address;
  definitions: { guard: Address; rbac: Address; secureOwnable: Address };
  mintGasLimit: bigint; catalog: string | undefined;
};

export function resolveBase(): OfficialBase {
  const network = resolveOfficialNetwork(official as unknown as OfficialAddressesFile, CHAIN.id); // 84532
  assertNetworkIsOfficial(network);
  const { factory, implementation } = getOfficialBasicMint(network);
  return {
    factory, implementation,
    engineBlox: getOfficialAddress(network, "EngineBlox"),
    definitions: {
      guard: getOfficialAddress(network, "GuardControllerDefinitions"),
      rbac: getOfficialAddress(network, "RuntimeRBACDefinitions"),
      secureOwnable: getOfficialAddress(network, "SecureOwnableDefinitions"),
    },
    mintGasLimit: basicFactorySendGasLimit(network),
    catalog: network.catalog,
  };
}
