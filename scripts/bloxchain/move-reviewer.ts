// P6.7 helper: owner moves REVIEWER from the temporary dev key to the phone's evm_reviewer on BOTH vaults (one atomic role batch each).
// Usage: move-reviewer.ts [0xPhoneAddress]   (default: kv pairing.evm_reviewer)
import "../lib/env.ts";
import { FLEET, getAddress, moveReviewerActions, ownerBatch, rbacReader, REVIEWER_ROLE } from "../../packages/bloxchain/src/index.ts";
import { pairing, readVaults, writeVaults } from "./lib/store.ts";
import { note, setup } from "./lib/common.ts";

const phone = getAddress(process.argv[2] ?? (await pairing()).evm_reviewer ?? (() => { throw new Error("no phone evm_reviewer"); })());
for (const v of FLEET) {
  const s = await setup(v.key);
  const cur = (await rbacReader(s.c).getAuthorizedWallets(REVIEWER_ROLE)).map((a) => a.toLowerCase());
  const from = s.rec.reviewer.address;
  if (cur.includes(phone.toLowerCase()) && !cur.includes(from.toLowerCase())) { console.log(`${v.name}: REVIEWER already the phone`); continue; }
  const e = { pub: s.c.pub, rbacDef: s.defs.rbac, guardDef: s.defs.guard };
  const out = await ownerBatch(s.c, "role", moveReviewerActions(e, from, phone), s);
  await note(s.vault, "reviewer.moved-to-phone", out.hash, "success", out.status!, { from, to: phone });
}
const rec = (await readVaults())!;
await writeVaults({ ...rec, reviewer: { address: phone, temporary: false, source: "phone evm_reviewer from pairing (P6.7)" } });
console.log(`REVIEWER is now ${phone}`);
