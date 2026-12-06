// One PermissionedResolver per agent, deployed through the VerifiableFactory (INTEGRATION §4).
import { encodeFunctionData, keccak256, parseEventLogs, toHex, type Address, type Hex, type PublicClient, type WalletClient } from "viem";
import { ENS_V2 } from "../config.ts";
import { factoryAbi, resolverInitAbi } from "../abi.ts";
import { send } from "../tx.ts";

/** Every resolver role plus its admin role (ensjs `RESOLVER_ALL_ROLES`). */
export const RESOLVER_ALL_ROLES = 0x1111111111111111111111111111111111111111111111111111111111111111n;

/** Deterministic salt so a resolver can be predicted from its purpose. */
export const resolverSalt = (purpose: string): bigint => BigInt(keccak256(toHex(`bunker/resolver/${purpose}`)));

/**
 * Deploys a PermissionedResolver whose root (all roles) holder is `admin`. `calls` are record setters that `initialize` runs with role
 * checks skipped, so deploy and records are atomic and the deployer needs no role of its own. Returns the proxy address and the tx.
 */
export async function deployResolver(wallet: WalletClient, pub: PublicClient, o: { admin: Address; purpose: string; calls?: Hex[] }): Promise<{ address: Address; tx: Hex }> {
  const data = encodeFunctionData({ abi: resolverInitAbi, functionName: "initialize", args: [[{ account: o.admin, roleBitmap: RESOLVER_ALL_ROLES }], o.calls ?? []] });
  const { hash, receipt } = await send(wallet, pub, {
    address: ENS_V2.verifiableFactory, abi: factoryAbi, functionName: "deployProxy",
    args: [ENS_V2.permissionedResolverImpl, resolverSalt(o.purpose), data], account: wallet.account!, chain: wallet.chain,
  });
  const [ev] = parseEventLogs({ abi: factoryAbi, logs: receipt.logs, eventName: "ProxyDeployed" });
  if (!ev) throw new Error(`no ProxyDeployed event in ${hash}`);
  return { address: ev.args.proxyAddress, tx: hash };
}
