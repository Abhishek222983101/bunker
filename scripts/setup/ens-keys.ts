// P4 prep: one Sepolia key per ENS actor, generated into the encrypted store, funded from the owner wallet. Idempotent.
import "../lib/env.ts";
import { sepoliaPublic, sepoliaWallet, sepoliaSigner, readEnsState, writeEnsState, parentName, parseEther, formatEther } from "../../packages/ens/src/index.ts";
import { recordArtefact } from "../lib/proofs.ts";
import { explorer } from "../../packages/ens/src/index.ts";
import { ownerAccount } from "../ens/lib.ts";

const ACTORS = ["desk", "watch", "cfo", "guard", "watch-backup"] as const;
const FUND = parseEther("0.01");
const parent = parentName();
const pub = sepoliaPublic();
const owner = sepoliaWallet(ownerAccount());

for (const a of ACTORS) {
  const acct = await sepoliaSigner(a, undefined, { create: true });
  const bal = await pub.getBalance({ address: acct.address });
  let fundTx: string | undefined;
  if (bal < FUND / 2n) {
    fundTx = await owner.sendTransaction({ account: owner.account!, chain: owner.chain, to: acct.address, value: FUND });
    await pub.waitForTransactionReceipt({ hash: fundTx as `0x${string}` });
  }
  await writeEnsState(parent, (s) => ({ ...s, keys: { ...s.keys, [a]: acct.address } }));
  console.log(`${a.padEnd(13)} ${acct.address}  ${fundTx ? `funded ${formatEther(FUND)} ETH ${explorer.sepoliaTx(fundTx)}` : `balance ${formatEther(bal)} ETH`}`);
  if (fundTx) await recordArtefact({ name: `ens-sepolia-key-${a}`, kind: "evm-account", chain: "sepolia", url: explorer.sepoliaAddress(acct.address), id: acct.address, note: `Sepolia key of agent ${a} (encrypted in agent_keys); funded by ${fundTx}` });
}
process.exit(0);
