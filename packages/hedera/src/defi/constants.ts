// DeFi addresses (DESIGN-KERNEL "DeFi (CFO)"). EVM form of a Hedera entity ID is the long-zero address.
export const JSON_RPC_URL = "https://testnet.hashio.io/api";
export const IDS = {
  swapRouter: "0.0.1414040",
  quoterV2: "0.0.1390002",
  whbarToken: "0.0.15058",
  whbarContract: "0.0.15057",
  usdcDefi: "0.0.5449",
  bonzoPool: "0.0.4999355",
} as const;

/** Long-zero EVM address of a 0.0.N entity. */
export const longZero = (id: string): `0x${string}` => {
  const n = BigInt(id.split(".")[2]!);
  return `0x${n.toString(16).padStart(40, "0")}`;
};

export const EVM = {
  swapRouter: longZero(IDS.swapRouter),
  quoterV2: longZero(IDS.quoterV2),
  whbar: longZero(IDS.whbarToken),
  whbarContract: longZero(IDS.whbarContract),
  usdc: longZero(IDS.usdcDefi), // 0x...1549
  bonzoPool: "0xf67DBe9bD1B331cA379c44b5562EAa1CE831EbC2",
  chainlinkHbarUsd: "0x59bC155EB6c6C415fE43255aF66EcF0523c92B4a",
} as const;

export const POOL_FEE = 3000; // the only WHBAR → 5449 pool [OBSERVED 6 Dec]
export const MAX_PRICE_AGE_SEC = 2 * 3600; // BUILD-PLAN P7.1: reject a Chainlink value older than 2 h
export const WHBAR_DECIMALS = 8;
export const USDC_DEFI_DECIMALS = 6;
