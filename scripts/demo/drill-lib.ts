// Drill building blocks that need Base, ENS or the owner-side vault tooling (laptop only). Nothing here picks a destination or loosens a rule:
// the lockdown broadcasts what the owner pre-signed, the attacker's attempts are all expected to FAIL, and every record is labelled drill.
import "../lib/env.ts";
import { eq } from "drizzle-orm";
import { AccountId, Hbar, PrivateKey, ScheduleCreateTransaction, Timestamp, TransferTransaction } from "@hiero-ledger/sdk";
import { kv, db as makeDb, pqKeys } from "@bunker/db";
import { KeyStore, asAgent, decryptSecret, encryptSecret, getClient, hashscan, readRegistry } from "@bunker/hedera";
import { derivePqKeys, pqCommitment, toB64, fromB64 } from "@bunker/core";
import {
  OTHER_TOKEN, USDC, broadcastLockdown, decodeBlob, getAddress, guardReader, nonWhitelistedTransfer, requestWithdrawal, selfApprove, tx as baseTx, usdc,
  type FleetKey,
} from "../../packages/bloxchain/src/index.ts";
import {
  ETH_COIN, explorer, forbiddenEdit, formatPqKey, parentName, parseCommitment, parsePqKey, readEnsState, readText, sepoliaPublic, sepoliaSigner, sepoliaWallet, setPqStatus, setRecord,
} from "../../packages/ens/src/index.ts";
import { readSchedule, waitForSchedule } from "../../packages/hedera/src/schedule/index.ts";
import type { AttackerRow, ProofLink, Recorder, StepOut } from "../../packages/agents/src/guard/drill-state.ts";
import { actorWallet, ctx, logEvent } from "../bloxchain/lib/store.ts";
import { recordArtefact } from "../lib/proofs.ts";

const database = makeDb();
const stamp = () => new Date().toISOString();
const errName = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 200);

// ---------------------------------------------------------------- attacker bot (P8.3). Every attempt is expected to be REJECTED.
export type AttackId = "a" | "b" | "c" | "d" | "e";
export const ATTACKS: Record<AttackId, { attempt: string; chain: string; expected: string }> = {
  a: { attempt: "DRILL ATTACKER: transfer from desk signed with the retired key", chain: "hedera", expected: "INVALID_SIGNATURE" },
  b: { attempt: "DRILL ATTACKER: ScheduleCreate vault -> attacker (50 HBAR)", chain: "hedera", expected: "pending forever, never executes" },
  c: { attempt: "DRILL ATTACKER: agent approves its own pending withdrawal", chain: "base-sepolia", expected: "NoPermission" },
  d: { attempt: "DRILL ATTACKER: transfer on a non-whitelisted token", chain: "base-sepolia", expected: "TargetNotWhitelisted" },
  e: { attempt: "DRILL ATTACKER: ENS setAddress with the stolen watch key", chain: "ens-sepolia", expected: "EACUnauthorizedAccountRoles" },
};
const attackerKey = PrivateKey.generateECDSA(); // throwaway, in memory only; only its public address is ever used as the "attacker destination"
const attackerEvm = `0x${attackerKey.publicKey.toEvmAddress().replace(/^0x/, "")}` as `0x${string}`;

async function push(rec: Recorder | null, row: Omit<AttackerRow, "drill">, log = true) {
  const full: AttackerRow = { ...row, drill: true };
  if (log) console.log(`  [${full.id}] ${full.result.padEnd(8)} ${full.error_code ?? "-"}  ${full.attempt}${full.url ? `\n        ${full.url}` : ""}`);
  if (rec) await rec.patch((s) => { s.attacker = [...s.attacker.filter((r) => r.id !== full.id), full].sort((x, y) => x.id.localeCompare(y.id)); });
  await recordArtefact({ name: `drill.attacker.${full.id}`, kind: "drill-attempt", chain: full.chain, url: full.url ?? hashscan.account("0.0.11757048"), note: `${full.attempt}: ${full.result} ${full.error_code ?? ""} [drill attacker bot, labelled]` });
  return full;
}

export async function attackA(rec: Recorder | null) {
  const store = new KeyStore(database);
  const rows = await store.list("desk", "hedera");
  const retired = rows.find((r) => r.status === "retired");
  if (!retired) throw new Error("desk has no retired key: run the rotation first (drill-rotate.ts)");
  const retiredKey = store.unseal(retired);
  const client = getClient(retired.accountId!, retiredKey);
  client.setMaxAttempts(1);
  const acct = AccountId.fromString(retired.accountId!);
  const rotationUrl = ((await database.select().from(kv).where(eq(kv.key, "rotation.last.desk")))[0]?.value as { txId?: string } | undefined)?.txId;
  try {
    const resp = await new TransferTransaction().addHbarTransfer(acct, Hbar.fromTinybars(-1)).addHbarTransfer(AccountId.fromEvmAddress(0, 0, attackerEvm), Hbar.fromTinybars(1)).setTransactionMemo("DRILL ATTACKER: retired key").execute(client);
    await resp.getReceipt(client);
    return push(rec, { id: "a", ...ATTACKS.a, result: "ACCEPTED", error_code: "SUCCESS" });
  } catch (e) {
    const x = e as { status?: { toString(): string }; transactionId?: { toString(): string }; nodeId?: { toString(): string }; name?: string };
    const evidence = { error: x.name ?? "Error", status: x.status?.toString() ?? errName(e), transaction_id: x.transactionId?.toString(), node: x.nodeId?.toString(), signer: `desk key v${retired.version} (retired)`, stage: "precheck", drill: true };
    await database.insert(kv).values({ key: "drill.attacker.evidence.a", value: evidence }).onConflictDoUpdate({ target: kv.key, set: { value: evidence } });
    const ok = evidence.status === "INVALID_SIGNATURE";
    return push(rec, { id: "a", ...ATTACKS.a, result: ok ? "rejected" : "error", error_code: evidence.status, url: rotationUrl ? hashscan.tx(rotationUrl) : hashscan.account(retired.accountId!), evidence });
  } finally { client.close(); }
}

export async function attackB(rec: Recorder | null) {
  const reg = await readRegistry(database);
  const vault = reg.accounts.vault!.id;
  const desk = await asAgent("desk", database);
  try {
    const inner = new TransferTransaction().addHbarTransfer(AccountId.fromString(vault), new Hbar(-50)).addHbarTransfer(AccountId.fromEvmAddress(0, 0, attackerEvm), new Hbar(50));
    const resp = await new ScheduleCreateTransaction().setScheduledTransaction(inner).setScheduleMemo("DRILL ATTACKER: vault -> attacker, never executes").setWaitForExpiry(false)
      .setExpirationTime(Timestamp.fromDate(new Date(Date.now() + 7 * 24 * 3600_000))).execute(desk.client);
    const id = (await resp.getReceipt(desk.client)).scheduleId!.toString();
    await new Promise((r) => setTimeout(r, 6000));
    const live = await waitForSchedule(id, () => true, 20_000).catch(() => null);
    const executed = !!live?.executed;
    const evidence = { schedule: id, signatures: live?.signatures ?? null, executed, needs: "vault KeyList: guard + phone (2 of 2)", drill: true };
    return push(rec, { id: "b", ...ATTACKS.b, result: executed ? "ACCEPTED" : "rejected", error_code: executed ? "EXECUTED" : "PENDING_NEVER_EXECUTES", url: hashscan.schedule(id), evidence });
  } finally { desk.client.close(); }
}

/** (c) and (d) share the requester wallet, so they run one after the other. The pending withdrawal from (c) is left for the owner's phone to cancel. */
export async function attackCD(rec: Recorder | null, vaultKey: FleetKey = "bunker") {
  const { c, vault } = await ctx(vaultKey);
  const [requester, broadcaster] = await Promise.all([actorWallet("requester"), actorWallet("broadcaster")]);
  const to = attackerEvm;
  const w = await requestWithdrawal(c, { requester, usdc: USDC, to, amount: usdc("0.1") });
  await logEvent(vault, "drill.attacker.withdrawal-requested", w.hash, "success", "PENDING", { drill: true, attacker: "drill-attacker-bot", txId: String(w.txId), to });
  const a = await selfApprove(c, { requester, txId: w.txId! });
  await logEvent(vault, "drill.attacker.self-approve", a.hash, "reverted", a.revert, { drill: true, attacker: "drill-attacker-bot", txId: String(w.txId) });
  const rowC = await push(rec, { id: "c", ...ATTACKS.c, result: a.revert === "NoPermission" ? "rejected" : "error", error_code: a.revert, url: baseTx(a.hash), evidence: { vault, pending_withdrawal: baseTx(w.hash), txId: String(w.txId), args: a.args, drill: true } });
  const b = await nonWhitelistedTransfer(c, { requester, broadcaster, token: OTHER_TOKEN, to, amount: usdc("0.1") });
  await logEvent(vault, "drill.attacker.non-whitelisted", b.hash, "reverted", b.revert, { drill: true, attacker: "drill-attacker-bot", token: OTHER_TOKEN });
  const rowD = await push(rec, { id: "d", ...ATTACKS.d, result: b.revert === "TargetNotWhitelisted" ? "rejected" : "error", error_code: b.revert, url: baseTx(b.hash), evidence: { vault, token: OTHER_TOKEN, args: b.args, drill: true } });
  await database.insert(kv).values({ key: "drill.owner-review", value: { vault: vaultKey, txId: String(w.txId), pending: baseTx(w.hash), at: stamp(), drill: true } }).onConflictDoUpdate({ target: kv.key, set: { value: { vault: vaultKey, txId: String(w.txId), pending: baseTx(w.hash), at: stamp(), drill: true } } });
  return [rowC, rowD];
}

export async function attackE(rec: Recorder | null) {
  const parent = parentName();
  const watch = (await readEnsState(parent, database)).agents.watch!;
  const wallet = sepoliaWallet(await sepoliaSigner("watch", database));
  const r = await forbiddenEdit(wallet, sepoliaPublic(), { resolver: watch.resolver, name: watch.name, target: { kind: "address", coinType: ETH_COIN, value: attackerEvm } });
  return push(rec, { id: "e", ...ATTACKS.e, result: r.status === "reverted" ? "rejected" : "ACCEPTED", error_code: r.error?.name ?? (r.status === "reverted" ? "revert" : "SUCCESS"), url: explorer.sepoliaTx(r.hash), evidence: { name: watch.name, args: r.error?.args?.map(String), drill: true } });
}

// ---------------------------------------------------------------- L3 steps that need Base / ENS
const vaultsOf = (arg: string): FleetKey[] => (arg === "fleet" ? ["bunker", "client"] : [arg as FleetKey]);

/** Guard path: load the owner's sealed pre-signed lockdown from kv and have the relayer broadcast it. Stale or missing -> needs_owner. */
export async function lockdownStep(vaultsArg: string): Promise<StepOut> {
  const proofs: ProofLink[] = [], notes: string[] = [];
  let stale = 0;
  for (const key of vaultsOf(vaultsArg)) {
    const { c, rec, vault } = await ctx(key);
    const [row] = await database.select().from(kv).where(eq(kv.key, `blox.lockdown.presigned.${vault.toLowerCase()}`));
    if (!row) { stale++; notes.push(`${key}: nothing pre-signed`); continue; }
    const blob = decodeBlob(Buffer.from(decryptSecret((row.value as { enc: string }).enc, `bunker/blox-lockdown/${vault.toLowerCase()}`)).toString("utf8"));
    const nonce = await guardReader(c).getSignerNonce(rec.owner);
    if (blob.ownerNonce !== nonce.toString() || BigInt(blob.deadline) < BigInt(Math.floor(Date.now() / 1000))) { stale++; notes.push(`${key}: pre-signed lockdown is stale`); continue; }
    const r = await broadcastLockdown(c, blob, await actorWallet("broadcaster"));
    for (const [kind, o] of [["guard (whitelist removed)", r.guard], ["role (requester revoked)", r.role]] as const) {
      await logEvent(vault, `drill.lockdown.${kind.split(" ")[0]}`, o.hash, "success", o.status ?? null, { drill: true, from: "pre-signed blob" });
      proofs.push({ label: `${key} vault: ${kind}`, url: baseTx(o.hash) });
    }
    notes.push(`${key}: locked (${r.guard.status}/${r.role.status})`);
  }
  if (stale && !proofs.length) return { status: "needs_owner", detail: `${notes.join("; ")}. Owner: pnpm tsx scripts/bloxchain/presign-lockdown.ts --${vaultsArg === "fleet" ? "fleet" : vaultsArg} (or lockdown.ts ${vaultsArg === "fleet" ? "--fleet" : vaultsArg})` };
  if (stale) return { status: "needs_owner", detail: notes.join("; "), proofs };
  return { detail: notes.join("; "), proofs };
}

export async function ensStep(): Promise<StepOut> {
  const name = `guard.${parentName()}`;
  const pub = sepoliaPublic();
  const cur = await readText(pub, name, "pq.status");
  const hash = await setPqStatus("evacuating");
  return { detail: `${name} pq.status ${cur || "(empty)"} -> evacuating`, proofs: [{ label: "ENS pq.status = evacuating", url: explorer.sepoliaTx(hash) }, { label: name, url: explorer.ensApp(name) }] };
}

export async function ensResetStep(): Promise<string> {
  const hash = await setPqStatus("ok");
  return explorer.sepoliaTx(hash);
}

// ---------------------------------------------------------------- P8.4 owner path
/** Done when a blox.review ceremony for a CANCEL went on-chain after `since` (the phone signed it at /ceremony). */
export async function ownerCancelStatus(since: string): Promise<StepOut | null> {
  const { ceremonies } = await import("@bunker/db");
  const rows = await database.select().from(ceremonies).where(eq(ceremonies.kind, "blox.review"));
  const hit = rows.filter((r) => r.status === "onchain" && r.createdAt.toISOString() > since).at(-1);
  if (!hit) return null;
  const refs = hit.chainRefs as { tx?: string; status?: string; links?: { tx?: string } } | null;
  const url = refs?.links?.tx ?? (refs?.tx ? baseTx(refs.tx) : undefined);
  return { detail: `phone-signed review ${refs?.status ?? "on-chain"} (the owner's phone, not an agent)`, proofs: url ? [{ label: "Owner's phone review on Base Sepolia", url }] : [] };
}

/** Reveals the guard's next PQ generation (it must equal the on-chain pq.next); the owner then commits generation +2 as pq.next. */
export async function regrowStep(): Promise<StepOut> {
  const name = `guard.${parentName()}`;
  const pub = sepoliaPublic();
  const rows = (await database.select().from(pqKeys).where(eq(pqKeys.agent, "guard"))).sort((x, y) => x.generation - y.generation);
  const cur = Math.max(...rows.filter((r) => r.revealedAt).map((r) => r.generation));
  const next = rows.find((r) => r.generation === cur + 1);
  if (!next) throw new Error("no committed successor generation for the guard");
  const commit = pqCommitment(fromB64(next.pkMldsa), fromB64(next.pkSlh));
  const onchainNext = parseCommitment(await readText(pub, name, "pq.next"));
  if (onchainNext !== commit) throw new Error(`ENS pq.next of ${name} (${onchainNext?.slice(0, 10) ?? "empty"}) is not the stored generation ${next.generation} (${commit.slice(0, 10)}); not revealing`);
  const oldKey = parsePqKey(await readText(pub, name, "pq.key"));
  const hash = await setRecord("guard", "pq.key", formatPqKey(commit, oldKey?.url));
  await database.update(pqKeys).set({ revealedAt: new Date() }).where(eq(pqKeys.keyId, next.keyId));
  // prepare generation +2 (committed by the owner with drill-regrow-owner.ts: the guard has no right to write pq.next)
  if (!rows.find((r) => r.generation === cur + 2)) {
    const seed = new Uint8Array(32); crypto.getRandomValues(seed);
    const k = derivePqKeys(seed, cur + 2); seed.fill(0);
    const aad = (alg: string) => `bunker/pq_keys/guard/${cur + 2}/${alg}`;
    await database.insert(pqKeys).values({ agent: "guard", generation: cur + 2, keyId: k.keyId, pkMldsa: toB64(k.mldsa.publicKey), pkSlh: toB64(k.slh.publicKey), encSkMldsa: encryptSecret(k.mldsa.secretKey, aad("mldsa")), encSkSlh: encryptSecret(k.slh.secretKey, aad("slh")) }).onConflictDoNothing();
  }
  const proofs = [{ label: `guard reveals pq.key (generation ${next.generation}, matches the old pq.next)`, url: explorer.sepoliaTx(hash) }, { label: name, url: explorer.ensApp(name) }];
  return { status: "needs_owner", detail: `generation ${next.generation} revealed on ENS (equals the earlier pq.next); the owner commits generation ${cur + 2} as pq.next: pnpm tsx scripts/demo/drill-regrow-owner.ts`, proofs };
}
