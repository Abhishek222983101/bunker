// P5.4 / P5.5: the guard whitelist batch and the role batches. The grant table below is the single source of truth for
// "who can do what" (the actor table in the docs is generated from it). Pure builders; no I/O except readers.
import { keccak256, toHex, type Address, type Hex, type PublicClient } from "viem";
import {
  EngineBlox, TxAction, RoleConfigActionType, GuardConfigActionType, GUARD_CONTROLLER_FUNCTION_SELECTORS as G,
  encodeCreateRole, encodeAddWallet, encodeRevokeWallet, encodeAddFunctionToRole,
  encodeAddTargetToWhitelist, encodeRemoveTargetFromWhitelist, resolveHandlerForSelectors, createBitmapFromActions, getActionsFromBitmap, fromContractValue,
  type RoleConfigAction, type GuardConfigAction, type FunctionSchemaReader,
} from "@bloxchain/sdk";

export const ROLE = { OWNER: EngineBlox.OWNER_ROLE, BROADCASTER: EngineBlox.BROADCASTER_ROLE, RECOVERY: EngineBlox.RECOVERY_ROLE } as const;
export const REQUESTER_ROLE_NAME = "AGENT_REQUESTER";
export const REVIEWER_ROLE_NAME = "REVIEWER";
export const roleHash = (name: string): Hex => keccak256(toHex(name));
export const REQUESTER_ROLE = roleHash(REQUESTER_ROLE_NAME);
export const REVIEWER_ROLE = roleHash(REVIEWER_ROLE_NAME);

export const TRANSFER = EngineBlox.ERC20_TRANSFER_SELECTOR; // 0xa9059cbb, pre-registered at init ("ERC20_TRANSFER")
export const ERC20_TRANSFER_OPERATION = keccak256(toHex("ERC20_TRANSFER"));
export const MAX_ROLE_WALLETS = 2n;

const A = TxAction;
export type Grant = { role: "AGENT_REQUESTER" | "REVIEWER" | "BROADCASTER"; selector: Hex; label: string; actions: number[] };

/**
 * Every grant is needed on BOTH the execution selector (transfer) and the handler selector (the GuardController entry point),
 * because EngineBlox checks both (_validateExecutionAndHandlerPermissions). A role never mixes a SIGN half with an EXECUTE half
 * on one selector (ConflictingMetaTxPermissions), so the signers and the relayer are separate roles.
 */
export const GRANTS: Grant[] = [
  // AGENT_REQUESTER: may request. Routine = sign a one-shot request-and-approve; withdrawal = request into the timelock. No approve, no cancel.
  { role: "AGENT_REQUESTER", selector: TRANSFER, label: "transfer", actions: [A.SIGN_META_REQUEST_AND_APPROVE, A.EXECUTE_TIME_DELAY_REQUEST] },
  { role: "AGENT_REQUESTER", selector: G.REQUEST_AND_APPROVE_EXECUTION_SELECTOR, label: "requestAndApproveExecution", actions: [A.SIGN_META_REQUEST_AND_APPROVE] },
  { role: "AGENT_REQUESTER", selector: G.EXECUTE_WITH_TIMELOCK_SELECTOR, label: "executeWithTimeLock", actions: [A.EXECUTE_TIME_DELAY_REQUEST] },
  // REVIEWER (the phone): signs meta-approve and meta-cancel only.
  { role: "REVIEWER", selector: TRANSFER, label: "transfer", actions: [A.SIGN_META_APPROVE, A.SIGN_META_CANCEL] },
  { role: "REVIEWER", selector: G.APPROVE_TIMELOCK_EXECUTION_META_SELECTOR, label: "approveTimeLockExecutionWithMetaTx", actions: [A.SIGN_META_APPROVE] },
  { role: "REVIEWER", selector: G.CANCEL_TIMELOCK_EXECUTION_META_SELECTOR, label: "cancelTimeLockExecutionWithMetaTx", actions: [A.SIGN_META_CANCEL] },
  // BROADCASTER (built-in role, relayer key): already holds the EXECUTE_META_* halves on the three handler selectors; add `transfer`.
  { role: "BROADCASTER", selector: TRANSFER, label: "transfer", actions: [A.EXECUTE_META_REQUEST_AND_APPROVE, A.EXECUTE_META_APPROVE, A.EXECUTE_META_CANCEL] },
];

const SIGN_HALF = new Set<number>([A.SIGN_META_REQUEST_AND_APPROVE, A.SIGN_META_APPROVE, A.SIGN_META_CANCEL]);
const EXEC_HALF = new Set<number>([A.EXECUTE_META_REQUEST_AND_APPROVE, A.EXECUTE_META_APPROVE, A.EXECUTE_META_CANCEL]);

/** Offline sharp-edges check of the grant table. Returns violations; empty means the separation of duties holds. */
export function auditGrants(grants: Grant[] = GRANTS): string[] {
  const bad: string[] = [];
  for (const g of grants) {
    const sign = g.actions.some((a) => SIGN_HALF.has(a)), exec = g.actions.some((a) => EXEC_HALF.has(a));
    if (sign && exec) bad.push(`${g.role}/${g.label}: sign and execute halves on one selector (ConflictingMetaTxPermissions)`);
  }
  const on = (role: Grant["role"], sel: Hex) => grants.filter((g) => g.role === role && g.selector === sel).flatMap((g) => g.actions);
  const requester = on("AGENT_REQUESTER", TRANSFER);
  for (const a of [A.EXECUTE_TIME_DELAY_APPROVE, A.EXECUTE_TIME_DELAY_CANCEL, A.SIGN_META_APPROVE, A.SIGN_META_CANCEL, A.EXECUTE_META_APPROVE, A.EXECUTE_META_CANCEL])
    if (requester.includes(a)) bad.push(`AGENT_REQUESTER can settle its own request (action ${a})`);
  const reviewer = on("REVIEWER", TRANSFER);
  for (const a of [A.EXECUTE_TIME_DELAY_REQUEST, A.SIGN_META_REQUEST_AND_APPROVE])
    if (reviewer.includes(a)) bad.push(`REVIEWER can create a request (action ${a})`);
  const broadcaster = on("BROADCASTER", TRANSFER);
  if (broadcaster.some((a) => SIGN_HALF.has(a))) bad.push("BROADCASTER holds a signing half on transfer");
  return bad;
}

export const bitmapOf = (actions: number[]): number => createBitmapFromActions(actions as TxAction[]) as number;
export const actionsOf = (bitmap: number | bigint): number[] => getActionsFromBitmap(fromContractValue(bitmap)) as number[];

// ---- encoders (the SDK encoders are pure; the client/definition args are unused but part of their signature) ----
type Enc = { pub: PublicClient; rbacDef: Address; guardDef: Address };

export const guardWhitelistActions = (e: Enc, tokens: Address[]): GuardConfigAction[] =>
  tokens.map((t) => ({ actionType: GuardConfigActionType.ADD_TARGET_TO_WHITELIST, data: encodeAddTargetToWhitelist(e.pub, e.guardDef, TRANSFER, t) }));

export const guardUnwhitelistActions = (e: Enc, tokens: Address[]): GuardConfigAction[] =>
  tokens.map((t) => ({ actionType: GuardConfigActionType.REMOVE_TARGET_FROM_WHITELIST, data: encodeRemoveTargetFromWhitelist(e.pub, e.guardDef, TRANSFER, t) }));

/** Handler lists for built-in schemas must match what the schema enforces; derive them from the schema (a permissioned read). */
export async function grantAction(e: Enc, reader: FunctionSchemaReader, roleH: Hex, g: Grant): Promise<RoleConfigAction> {
  const handlerForSelectors = await resolveHandlerForSelectors(reader, g.selector);
  return {
    actionType: RoleConfigActionType.ADD_FUNCTION_TO_ROLE,
    data: encodeAddFunctionToRole(e.pub, e.rbacDef, roleH, { functionSelector: g.selector, grantedActionsBitmap: bitmapOf(g.actions), handlerForSelectors }),
  };
}

export async function requesterBatch(e: Enc, reader: FunctionSchemaReader, requester: Address): Promise<RoleConfigAction[]> {
  const out: RoleConfigAction[] = [
    { actionType: RoleConfigActionType.CREATE_ROLE, data: encodeCreateRole(e.pub, e.rbacDef, REQUESTER_ROLE_NAME, MAX_ROLE_WALLETS) },
    { actionType: RoleConfigActionType.ADD_WALLET, data: encodeAddWallet(e.pub, e.rbacDef, REQUESTER_ROLE, requester) },
  ];
  for (const g of GRANTS.filter((x) => x.role === "AGENT_REQUESTER")) out.push(await grantAction(e, reader, REQUESTER_ROLE, g));
  return out;
}

export async function reviewerBatch(e: Enc, reader: FunctionSchemaReader, reviewer: Address): Promise<RoleConfigAction[]> {
  const out: RoleConfigAction[] = [
    { actionType: RoleConfigActionType.CREATE_ROLE, data: encodeCreateRole(e.pub, e.rbacDef, REVIEWER_ROLE_NAME, MAX_ROLE_WALLETS) },
    { actionType: RoleConfigActionType.ADD_WALLET, data: encodeAddWallet(e.pub, e.rbacDef, REVIEWER_ROLE, reviewer) },
  ];
  for (const g of GRANTS.filter((x) => x.role === "REVIEWER")) out.push(await grantAction(e, reader, REVIEWER_ROLE, g));
  return out;
}

export async function broadcasterGrantBatch(e: Enc, reader: FunctionSchemaReader): Promise<RoleConfigAction[]> {
  return Promise.all(GRANTS.filter((x) => x.role === "BROADCASTER").map((g) => grantAction(e, reader, ROLE.BROADCASTER, g)));
}

/** P6.7: move REVIEWER from the temporary dev key to the phone's evm_reviewer (add first, then revoke; one atomic owner batch). */
export const moveReviewerActions = (e: Enc, from: Address, to: Address): RoleConfigAction[] => [
  { actionType: RoleConfigActionType.ADD_WALLET, data: encodeAddWallet(e.pub, e.rbacDef, REVIEWER_ROLE, to) },
  { actionType: RoleConfigActionType.REVOKE_WALLET, data: encodeRevokeWallet(e.pub, e.rbacDef, REVIEWER_ROLE, from) },
];

export const revokeRequesterActions = (e: Enc, requester: Address): RoleConfigAction[] => [
  { actionType: RoleConfigActionType.REVOKE_WALLET, data: encodeRevokeWallet(e.pub, e.rbacDef, REQUESTER_ROLE, requester) },
];
export const restoreRequesterActions = (e: Enc, requester: Address): RoleConfigAction[] => [
  { actionType: RoleConfigActionType.ADD_WALLET, data: encodeAddWallet(e.pub, e.rbacDef, REQUESTER_ROLE, requester) },
];

/** Markdown actor table, generated from GRANTS so the docs cannot drift. */
export function actorTable(): string {
  const names: Record<number, string> = Object.fromEntries(Object.entries(TxAction).map(([k, v]) => [v as number, k]));
  return ["| Role | Selector | Actions |", "|---|---|---|", ...GRANTS.map((g) => `| ${g.role} | ${g.label} | ${g.actions.map((a) => names[a]).join(", ")} |`)].join("\n");
}
