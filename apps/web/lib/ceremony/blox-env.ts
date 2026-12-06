// Minimal Bloxchain glue for the ceremony routes: actor wallets from the encrypted key store and the vault context from kv["blox.vaults"].
// Mirrors scripts/bloxchain/lib/store.ts without its script-only env loader (Next cannot bundle that).
import { eq } from "drizzle-orm";
import { db as makeDb, kv } from "@bunker/db";
import { KeyStore } from "@bunker/hedera";
import { ACTORS, accountFromBytes, clients, type Address, type FleetKey, type VaultCtx, type Wallet } from "../../../../packages/bloxchain/src/index.ts";

export async function actorWallet(actor: keyof typeof ACTORS): Promise<Wallet> {
  const keys = new KeyStore(makeDb());
  const row = (await keys.list(ACTORS[actor], "base")).find((k) => k.status === "active");
  if (!row) throw new Error(`no ${actor} key yet`);
  const account = accountFromBytes(keys.unseal(row).toBytesRaw());
  return { wallet: clients(process.env.BASE_SEPOLIA_RPC_URL, account).wallet, address: account.address };
}

export async function vaultCtx(key: FleetKey): Promise<{ c: VaultCtx; vault: Address }> {
  const [row] = await makeDb().select().from(kv).where(eq(kv.key, "blox.vaults"));
  const rec = row?.value as { vaults: Partial<Record<FleetKey, { address: Address }>>; broadcaster: Address } | undefined;
  const v = rec?.vaults[key];
  if (!rec || !v) throw new Error(`vault ${key} is not minted`);
  return { c: { pub: clients(process.env.BASE_SEPOLIA_RPC_URL).pub, vault: v.address, readAs: rec.broadcaster }, vault: v.address };
}
