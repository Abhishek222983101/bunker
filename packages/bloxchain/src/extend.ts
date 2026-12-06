// BLX-H6 helpers: viem pieces that scripts/setup/blox-extend.ts needs (scripts cannot resolve viem from the repo root).
export { encodeDeployData, getContract, parseAbi } from "viem";
export { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
