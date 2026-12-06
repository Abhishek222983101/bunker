// P8.4, owner-run: commit the guard's generation +2 as pq.next (the guard has no right to write pq.next; only the owner does).
// Run after the drill's regrow step has revealed the next generation. Reads the owner key from OWNER_KEY_FILE inside this process only.
import "../lib/env.ts";
import { eq } from "drizzle-orm";
import { db as makeDb, pqKeys } from "@bunker/db";
import { pqCommitment, fromB64 } from "@bunker/core";
import { explorer, formatCommitment, parentName, readEnsState, sepoliaPublic, sepoliaWallet, writeRecords } from "../../packages/ens/src/index.ts";
import { ownerAccount } from "../ens/lib.ts";
import { recordArtefact } from "../lib/proofs.ts";

const d = makeDb();
const rows = (await d.select().from(pqKeys).where(eq(pqKeys.agent, "guard"))).sort((a, b) => a.generation - b.generation);
const cur = Math.max(...rows.filter((r) => r.revealedAt).map((r) => r.generation));
const nxt = rows.find((r) => r.generation === cur + 1);
if (!nxt) throw new Error("no generation after the revealed one: run the drill's regrow step first");
const entry = (await readEnsState(parentName())).agents.guard!;
const hash = await writeRecords(sepoliaWallet(ownerAccount()), sepoliaPublic(), { resolver: entry.resolver, name: entry.name, records: { texts: { "pq.next": formatCommitment(pqCommitment(fromB64(nxt.pkMldsa), fromB64(nxt.pkSlh))) } } });
await d.update(pqKeys).set({ committedAsNextAt: new Date() }).where(eq(pqKeys.keyId, nxt.keyId));
console.log(`owner committed generation ${nxt.generation} as pq.next: ${explorer.sepoliaTx(hash)}`);
await recordArtefact({ name: `drill.regrow.owner-commit.g${nxt.generation}`, kind: "ens-tx", chain: "ens-sepolia", url: explorer.sepoliaTx(hash), note: `P8.4: owner commits guard generation ${nxt.generation} as pq.next after the reveal [drill]` });
process.exit(0);
