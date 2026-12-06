// viem clients for Sepolia (ENS) and Hedera testnet JSON-RPC (ERC-8004).
import { createPublicClient, createWalletClient, defineChain, http, type Account, type PublicClient, type WalletClient } from "viem";
import { sepolia } from "viem/chains";
import { HEDERA_TESTNET_ID, hederaRpc, sepoliaRpc } from "./config.ts";

export const hederaTestnet = defineChain({
  id: HEDERA_TESTNET_ID,
  name: "Hedera Testnet",
  nativeCurrency: { name: "HBAR", symbol: "HBAR", decimals: 18 },
  rpcUrls: { default: { http: ["https://testnet.hashio.io/api"] } },
});

export const sepoliaPublic = (): PublicClient => createPublicClient({ chain: sepolia, transport: http(sepoliaRpc()) });
export const hederaPublic = (): PublicClient => createPublicClient({ chain: hederaTestnet, transport: http(hederaRpc()) });

export const sepoliaWallet = (account: Account): WalletClient => createWalletClient({ account, chain: sepolia, transport: http(sepoliaRpc()) });
export const hederaWallet = (account: Account): WalletClient => createWalletClient({ account, chain: hederaTestnet, transport: http(hederaRpc()) });
