// P6.1: vault = 2-of-2 {guard, phone}, funded 100 HBAR + 2 USDC by cfo; sealed-1/-2 as hollow accounts (1 HBAR each to the EVM alias).
// Reads the phone pairing from Neon kv["pairing"]. Idempotent (skips what the registry already holds). No keys are printed.
import "../lib/env.ts";
import { eq } from "drizzle-orm";
import { db as makeDb, kv } from "@bunker/db";
import { asAgent, readRegistry, writeRegistry, hashscan, mirror } from "@bunker/hedera";
import { createVault, fundVaultUsdc, createSealed } from "../../packages/hedera/src/vault/index.ts";
import { recordArtefact } from "../lib/proofs.ts";

const db = makeDb();
const [row] = await db.select().from(kv).where(eq(kv.key, "pairing"));
if (!row) throw new Error("no pairing in kv; scan the phone first (pnpm pair:save)");
const pairing = row.value as { secp256k1_pub: string; sealed: [string, string] };

const guard = await asAgent("guard", db);
const cfo = await asAgent("cfo", db); // the funder: owner-labelled seed, not a CFO decision
const funder = { client: cfo.client, accountId: cfo.accountId };
const reg = await readRegistry(db);

let vaultId = reg.accounts.vault?.id;
if (!vaultId) {
  const v = await createVault(funder, guard.key.publicKey, pairing.secp256k1_pub, 100n * 10n ** 8n);
  vaultId = v.vaultId;
  await writeRegistry(db, (r) => ({ ...r, accounts: { ...r.accounts, vault: { id: vaultId!, createdTx: v.txId } } }));
  console.log(`+ vault ${vaultId} (2-of-2 guard+phone, 100 HBAR)  ${hashscan.account(vaultId)}`);
  const usdcTx = await fundVaultUsdc(funder, vaultId, 2_000_000n);
  console.log(`+ vault USDC 2  ${hashscan.tx(usdcTx)}`);
  await recordArtefact({ name: "vault", kind: "account", chain: "hedera-testnet", url: hashscan.account(vaultId), id: vaultId, note: "P6.1: KeyList [guard, Bunker Key phone] threshold 2; 100 HBAR + 2 USDC" });
} else console.log(`= vault ${vaultId} (exists)`);

for (const [i, evm] of pairing.sealed.entries()) {
  const name = `sealed-${i + 1}` as "sealed-1" | "sealed-2";
  if (reg.accounts[name]) { console.log(`= ${name} ${reg.accounts[name]!.id} (exists)`); continue; }
  const tx = await createSealed(funder, evm, 10n ** 8n, name);
  await new Promise((r) => setTimeout(r, 4500));
  const a = await mirror().account(evm.toLowerCase());
  if (!a) throw new Error(`${name} not on the mirror yet; rerun`);
  await writeRegistry(db, (r) => ({ ...r, accounts: { ...r.accounts, [name]: { id: a.account, evm, createdTx: tx } } }));
  console.log(`+ ${name} ${a.account} hollow  key=${a.key ? "SET (unexpected)" : "null"}  ${hashscan.account(a.account)}`);
  await recordArtefact({ name, kind: "account", chain: "hedera-testnet", url: hashscan.account(a.account), id: a.account, note: `P6.1: hollow account (key null) at the phone-derived EVM alias; never signed` });
}
const v = await mirror().account(vaultId);
console.log(`vault key type: ${v?.key?._type}  balance ${(v!.balance.balance / 1e8).toFixed(2)} HBAR`);
cfo.client.close(); guard.client.close();
process.exit(0);
