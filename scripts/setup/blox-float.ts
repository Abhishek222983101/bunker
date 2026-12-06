// P5.6: the float. The owner wallet (which holds Circle testnet USDC) sends 5 USDC to the Bunker Vault and 2 to the Client Vault.
import "../lib/env.ts";
import { FLEET, USDC, fmtUsdc, tokenBalance, tokenTransfer, tx, usdc, addr } from "../../packages/bloxchain/src/index.ts";
import { ctx, logEvent, ownerWallet, pubClient } from "../bloxchain/lib/store.ts";
import { recordArtefact } from "../lib/proofs.ts";

const want = { bunker: usdc(5), client: usdc(2) } as const;
const pub = pubClient();
const owner = ownerWallet();
console.log(`owner USDC ${fmtUsdc(await tokenBalance(pub, USDC, owner.address))}`);
for (const v of FLEET) {
  const { vault } = await ctx(v.key);
  const have = await tokenBalance(pub, USDC, vault);
  if (have >= want[v.key]) { console.log(`${v.name}: ${fmtUsdc(have)} USDC (already funded)`); continue; }
  const hash = await tokenTransfer(pub, owner.wallet, USDC, vault, want[v.key] - have);
  console.log(`${v.name}: +${fmtUsdc(want[v.key] - have)} USDC ${tx(hash)}  now ${fmtUsdc(await tokenBalance(pub, USDC, vault))}`);
  await logEvent(vault, "float", hash, "success", null, { label: v.name, amountMicro: String(want[v.key] - have) });
  await recordArtefact({ name: `blox.${v.key}.float`, kind: "tx", chain: "base-sepolia", url: tx(hash), id: hash, note: `${v.name} float, USDC` });
}
console.log("float done");
