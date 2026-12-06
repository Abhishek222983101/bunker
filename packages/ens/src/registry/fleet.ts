// The fleet subtree: a UserRegistry under the parent, subnames created and pruned by the orchestrator (INTEGRATION §3, §8).
import { encodeFunctionData, labelhash, parseEventLogs, zeroAddress, type Address, type Hex, type PublicClient, type WalletClient } from "viem";
import { ENS_V2 } from "../config.ts";
import { factoryAbi, registryAbi, registryInitAbi } from "../abi.ts";
import { send } from "../tx.ts";
import { RESOLVER_ALL_ROLES, resolverSalt } from "./resolver.ts";

export const ROLE_REGISTRAR = 1n << 0n;
export const ROLE_UNREGISTER = 1n << 12n;
export const ROLE_RENEW = 1n << 16n;
export const ROLE_SET_RESOLVER = 1n << 24n;

const tokenOf = (label: string) => BigInt(labelhash(label));

export async function deployUserRegistry(wallet: WalletClient, pub: PublicClient, o: { admin: Address; purpose: string }): Promise<{ address: Address; tx: Hex }> {
  const data = encodeFunctionData({ abi: registryInitAbi, functionName: "initialize", args: [[{ account: o.admin, roleBitmap: RESOLVER_ALL_ROLES }]] });
  const { hash, receipt } = await send(wallet, pub, {
    address: ENS_V2.verifiableFactory, abi: factoryAbi, functionName: "deployProxy",
    args: [ENS_V2.userRegistryImpl, resolverSalt(`registry/${o.purpose}`), data], account: wallet.account!, chain: wallet.chain,
  });
  const [ev] = parseEventLogs({ abi: factoryAbi, logs: receipt.logs, eventName: "ProxyDeployed" });
  if (!ev) throw new Error(`no ProxyDeployed event in ${hash}`);
  return { address: ev.args.proxyAddress, tx: hash };
}

/** Points the parent name (in the .eth registry) at the UserRegistry. Signed by the parent's owner. */
export async function setParentSubregistry(wallet: WalletClient, pub: PublicClient, o: { parentLabel: string; registry: Address }): Promise<Hex> {
  const { hash } = await send(wallet, pub, { address: ENS_V2.ethRegistry, abi: registryAbi, functionName: "setSubregistry", args: [tokenOf(o.parentLabel), o.registry], account: wallet.account!, chain: wallet.chain });
  return hash;
}

/** Root roles on the UserRegistry (the orchestrator gets `ROLE_REGISTRAR | ROLE_UNREGISTER`). Signed by the registry admin. */
export async function grantRegistryRoles(wallet: WalletClient, pub: PublicClient, o: { registry: Address; account: Address; roles: bigint }): Promise<Hex> {
  const { hash } = await send(wallet, pub, { address: o.registry, abi: registryAbi, functionName: "grantRootRoles", args: [o.roles, o.account], account: wallet.account!, chain: wallet.chain });
  return hash;
}

export type SubnameInput = { registry: Address; label: string; owner: Address; resolver: Address; expiry?: bigint };

/** Creates `label.<parent>`. The token owner is the owner wallet; the agent never holds a registry role on its own name. */
export async function createSubname(wallet: WalletClient, pub: PublicClient, o: SubnameInput): Promise<Hex> {
  const expiry = o.expiry ?? BigInt(Math.floor(Date.now() / 1000)) + 31_536_000n;
  const { hash } = await send(wallet, pub, {
    address: o.registry, abi: registryAbi, functionName: "register",
    args: [o.label, o.owner, zeroAddress, o.resolver, ROLE_SET_RESOLVER | ROLE_RENEW, expiry], account: wallet.account!, chain: wallet.chain,
  });
  return hash;
}

/** Prunes a subname (needs `ROLE_UNREGISTER`). Its resolver stays on chain, orphaned. */
export async function pruneSubname(wallet: WalletClient, pub: PublicClient, o: { registry: Address; label: string }): Promise<Hex> {
  const { hash } = await send(wallet, pub, { address: o.registry, abi: registryAbi, functionName: "unregister", args: [tokenOf(o.label)], account: wallet.account!, chain: wallet.chain });
  return hash;
}

/** Subregistry and resolver the registry currently holds for a label (zero address when unregistered). */
export async function readSubname(pub: PublicClient, o: { registry: Address; label: string }): Promise<{ resolver: Address }> {
  const resolver = await pub.readContract({ address: o.registry, abi: registryAbi, functionName: "getResolver", args: [o.label] });
  return { resolver };
}
