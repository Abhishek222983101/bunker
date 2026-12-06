// P5.7: ALLOWED routine payment. The requester signs a 0.5 USDC transfer to a whitelisted provider; the broadcaster submits;
// the inner record must be COMPLETED. Usage: routine.ts [bunker|client] [amountUSDC]
import "../lib/env.ts";
import { fmtUsdc, routineTransfer, tokenBalance, usdc, type FleetKey } from "../../packages/bloxchain/src/index.ts";
import { note, setup } from "./lib/common.ts";

const key = (process.argv[2] ?? "bunker") as FleetKey;
const amount = usdc(process.argv[3] ?? "0.5");
const s = await setup(key);
// provider: the desk Base address when BLOX_PROVIDER_ADDRESS is set, otherwise the owner wallet (stand-in)
const to = (process.env.BLOX_PROVIDER_ADDRESS as `0x${string}` | undefined) ?? s.owner.address;
const before = await tokenBalance(s.c.pub, s.usdc, to);
const out = await routineTransfer(s.c, { requester: s.requester, broadcaster: s.broadcaster, usdc: s.usdc, to, amount });
const after = await tokenBalance(s.c.pub, s.usdc, to);
if (after - before !== amount) throw new Error(`Transfer not observed (delta ${fmtUsdc(after - before)})`);
await note(s.vault, key === "bunker" ? "allowed" : `allowed.${key}`, out.hash, "success", out.status!, { txId: String(out.txId), to, amountMicro: amount.toString(), provider: "owner wallet (stand-in for the desk Base address)" });
console.log(`provider ${to} received ${fmtUsdc(amount)} USDC; vault float ${fmtUsdc(await tokenBalance(s.c.pub, s.usdc, s.vault))}`);
