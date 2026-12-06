// The few viem helpers repo scripts need (the repo root has no direct viem dependency).
export { parseEther, formatEther, formatUnits, isAddress, getAddress, keccak256, toHex, hexToBytes, bytesToHex } from "viem";
export { privateKeyToAccount, generatePrivateKey } from "viem/accounts";
export type { Address, Hex, Account } from "viem";
