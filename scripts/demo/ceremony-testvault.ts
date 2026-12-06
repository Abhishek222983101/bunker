// One-off: a small 2-of-2 vault {guard, TEST phone} + hollow sealed-1 for the simulated phone (kv["ceremony.test"]). Never touches the real pairing.
import "../lib/env.ts";
import { db as makeDb, kv } from "@bunker/db";
import { asAgent, hashscan, mirror } from "@bunker/hedera";
import { createVault, createSealed } from "../../packages/hedera/src/vault/index.ts";
import { buildPairing } from "../../apps/web/app/key/lib/pairing.ts";
import { recordArtefact } from "../lib/proofs.ts";

const db = makeDb();
const seed = new Uint8Array(32).fill(7);
const pairing = buildPairing(seed);
const guard = await asAgent("guard", db);
const cfo = await asAgent("cfo", db);
const funder = { client: cfo.client, accountId: cfo.accountId };
const v = await createVault(funder, guard.key.publicKey, pairing.secp256k1_pub, 5n * 10n ** 8n);
await createSealed(funder, pairing.sealed[0], 10n ** 8n, "test sealed-1");
await new Promise((r) => setTimeout(r, 4500));
const s1 = await mirror().account(pairing.sealed[0].toLowerCase());
if (!s1) throw new Error("sealed-1 not visible yet; rerun");
const value = { vault: v.vaultId, sealed1: { id: s1.account, evm: pairing.sealed[0] }, pairing };
await db.insert(kv).values({ key: "ceremony.test", value }).onConflictDoUpdate({ target: kv.key, set: { value } });
await recordArtefact({ name: "ceremony-test-vault", kind: "account", chain: "hedera-testnet", url: hashscan.account(v.vaultId), id: v.vaultId, note: "P6 simulated-phone test vault (test seed, 5 HBAR). Drill/test only." });
console.log(`test vault ${v.vaultId}  sealed-1 ${s1.account}  ${hashscan.account(v.vaultId)}`);
process.exit(0);
