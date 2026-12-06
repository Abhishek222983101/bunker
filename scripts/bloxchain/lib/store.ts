// Script glue for lane C: encrypted keys (agent_keys, chain "base"), the `blox.vaults` kv record, blox_events, owner wallet.
// Nothing here prints a key. The owner key is read from OWNER_KEY_FILE inside the process only.
import "../../lib/env.ts";
import { existsSync, readFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { PrivateKey } from "@hiero-ledger/sdk";
import { bloxEvents, db as makeDb, kv } from "@bunker/db";
import { KeyStore } from "@bunker/hedera";
import {
  ACTORS, accountFromBytes, accountFromText, clients, resolveBase, tx, REQUESTER_ROLE, REVIEWER_ROLE, USDC,
  type VaultCtx, type Wallet, type FleetKey, type Address, type Hex, type PublicClient,
} from "../../../packages/bloxchain/src/index.ts";
import { need } from "../../lib/env.ts";

export const db = makeDb();
export const keys = new KeyStore(db);
export const rpc = () => process.env.BASE_SEPOLIA_RPC_URL;
export const pubClient = (): PublicClient => clients(rpc()).pub;

export type Actor = keyof typeof ACTORS;

/** Creates the actor's secp256k1 key once, encrypted at rest; returns its EVM address. */
export async function ensureActor(actor: Actor): Promise<{ address: Address; created: boolean }> {
  const agent = ACTORS[actor];
  const existing = (await keys.list(agent, "base")).find((k) => k.status === "active");
  if (existing) return { address: accountFromBytes(keys.unseal(existing).toBytesRaw()).address, created: false };
  const key = PrivateKey.generateECDSA();
  const address = accountFromBytes(key.toBytesRaw()).address;
  await keys.put(agent, key, { chain: "base", status: "active", accountId: address });
  return { address, created: true };
}

export async function actorAccount(actor: Actor): Promise<ReturnType<typeof accountFromBytes>> {
  const row = (await keys.list(ACTORS[actor], "base")).find((k) => k.status === "active");
  if (!row) throw new Error(`no ${actor} key yet: run pnpm tsx scripts/setup/blox-keys.ts`);
  return accountFromBytes(keys.unseal(row).toBytesRaw());
}
export const actorWallet = async (actor: Actor): Promise<Wallet> => {
  const account = await actorAccount(actor);
  return { wallet: clients(rpc(), account).wallet, address: account.address };
};
export function ownerWallet(): Wallet {
  const configured = need("OWNER_KEY_FILE");
  const path = existsSync(configured) ? configured : `${configured} `; // the owner file name ends in a space
  const account = accountFromText(readFileSync(path, "utf8"));
  return { wallet: clients(rpc(), account).wallet, address: account.address };
}

export type VaultsRecord = {
  chainId: number; updated: string;
  official: { factory: Address; implementation: Address; catalog?: string; definitions: { guard: Address; rbac: Address; secureOwnable: Address } };
  owner: Address; broadcaster: Address; requester: Address; recovery: Address; usdc: Address;
  reviewer: { address: Address; temporary: boolean; source: string };
  roles: { AGENT_REQUESTER: Hex; REVIEWER: Hex };
  vaults: Partial<Record<FleetKey, { address: Address; name: string; index: string; mintTx?: string }>>;
  configured?: Partial<Record<FleetKey, boolean>>;
};

export async function readVaults(): Promise<VaultsRecord | undefined> {
  const [row] = await db.select().from(kv).where(eq(kv.key, "blox.vaults"));
  return row?.value as VaultsRecord | undefined;
}
export async function writeVaults(next: VaultsRecord | ((cur: VaultsRecord | undefined) => VaultsRecord)) {
  const value = typeof next === "function" ? next(await readVaults()) : next;
  await db.insert(kv).values({ key: "blox.vaults", value }).onConflictDoUpdate({ target: kv.key, set: { value } });
  return value;
}

export async function pairing(): Promise<{ evm_reviewer?: Address; recovery_addr?: Address }> {
  const [row] = await db.select().from(kv).where(eq(kv.key, "pairing"));
  return (row?.value ?? {}) as { evm_reviewer?: Address; recovery_addr?: Address };
}

export async function logEvent(vault: Address, kind: string, txHash: string | null, status: string, inner: string | null, details: Record<string, unknown> = {}) {
  await db.insert(bloxEvents).values({ vault, kind, txHash, status, innerStatus: inner, details: { ...details, ...(txHash ? { url: tx(txHash) } : {}) } });
}

export async function ctx(key: FleetKey, readAs?: Address): Promise<{ c: VaultCtx; rec: VaultsRecord; vault: Address }> {
  const rec = await readVaults();
  const v = rec?.vaults[key];
  if (!rec || !v) throw new Error(`vault ${key} is not minted: run scripts/setup/blox-fleet.ts`);
  return { c: { pub: pubClient(), vault: v.address, readAs: readAs ?? rec.broadcaster }, rec, vault: v.address };
}

export const official = () => resolveBase();
export { USDC, REQUESTER_ROLE, REVIEWER_ROLE };
export const link = (h: string) => tx(h);
export type { Hex };
