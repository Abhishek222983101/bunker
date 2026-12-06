// Read-only: is Bonzo's testnet LendingPool the one from the docs, paused, and who is the emergency admin?
import "../lib/env.ts";
import { parseAbi } from "../../packages/hedera/node_modules/viem/_esm/index.js";
import { publicClient } from "@bunker/hedera/defi";
const c = publicClient();
const ap = "0x873575d4AeeBe015AcF3BB17AAa9DD248cc76D68" as const;
const abi = parseAbi(["function getLendingPool() view returns (address)", "function getPoolAdmin() view returns (address)", "function getEmergencyAdmin() view returns (address)", "function paused() view returns (bool)", "function getReservesList() view returns (address[])", "function getLendingPoolConfigurator() view returns (address)"]);
for (const fn of ["getLendingPool", "getPoolAdmin", "getEmergencyAdmin", "getLendingPoolConfigurator"] as const) console.log(fn, await c.readContract({ address: ap, abi, functionName: fn }).catch((e) => "ERR " + String(e.shortMessage ?? e).slice(0, 80)));
const pool = "0xf67DBe9bD1B331cA379c44b5562EAa1CE831EbC2" as const;
console.log("paused", await c.readContract({ address: pool, abi, functionName: "paused" }).catch((e) => "ERR " + String(e.shortMessage ?? e).slice(0, 80)));
const rl = await c.readContract({ address: pool, abi, functionName: "getReservesList" }); console.log("reserves", rl.length, rl.join(","));
process.exit(0);
