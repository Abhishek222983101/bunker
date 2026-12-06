// P5.2: broadcaster + requester + a TEMPORARY dev reviewer, generated straight into encrypted agent_keys (chain "base").
// The owner wallet (OWNER_KEY_FILE) funds the broadcaster (0.01 ETH) and requester (0.002 ETH). The reviewer signs offline only.
import "../lib/env.ts";
import { addr, tx, formatEther, parseEther } from "../../packages/bloxchain/src/index.ts";
import { ensureActor, ownerWallet, pubClient } from "../bloxchain/lib/store.ts";
import { recordArtefact } from "../lib/proofs.ts";

const pub = pubClient();
let owner: ReturnType<typeof ownerWallet> | undefined;
try { owner = ownerWallet(); } catch (e) { console.log(`owner key unavailable (${(e as NodeJS.ErrnoException).code ?? "error"}): keys are generated, funding is skipped`); }
const fund = { broadcaster: parseEther("0.01"), requester: parseEther("0.002") } as const;

for (const actor of ["broadcaster", "requester", "reviewerDev"] as const) {
  const { address, created } = await ensureActor(actor);
  console.log(`${actor.padEnd(12)} ${address} ${created ? "created" : "exists"}${actor === "reviewerDev" ? "  (TEMPORARY dev reviewer, moves to the phone in P6.7)" : ""}`);
  await recordArtefact({ name: `blox.${actor}`, kind: "evm-account", chain: "base-sepolia", url: addr(address), id: address, note: actor === "reviewerDev" ? "TEMPORARY dev reviewer key until P6.7" : `Bloxchain ${actor} (encrypted in agent_keys)` });
  if (actor === "reviewerDev") continue;
  if (!owner) continue;
  const want = fund[actor];
  const bal = await pub.getBalance({ address });
  if (bal >= want) { console.log(`  balance ${formatEther(bal)} ETH (enough)`); continue; }
  const hash = await owner.wallet.sendTransaction({ account: owner.wallet.account!, chain: pub.chain, to: address, value: want - bal });
  await pub.waitForTransactionReceipt({ hash });
  console.log(`  funded ${formatEther(want - bal)} ETH  ${tx(hash)}`);
  await recordArtefact({ name: `blox.fund.${actor}`, kind: "tx", chain: "base-sepolia", url: tx(hash), id: hash, note: `owner funds ${actor}` });
}
if (owner) console.log(`owner ${owner.address} ETH ${formatEther(await pub.getBalance({ address: owner.address }))}`);
