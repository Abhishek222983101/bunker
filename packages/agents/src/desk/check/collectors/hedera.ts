// Mirror-node collector: who holds which power over a token, or what guards an account.
import type { Finding } from "@bunker/core";
import { POINTS } from "@bunker/core";
import type { Mirror, MirrorSchemas } from "@bunker/hedera/mirror";
import { MIRROR_URL, hashscan } from "@bunker/hedera/constants";

type Token = MirrorSchemas.Token;
type Account = MirrorSchemas.Account;
const POWERS = [
  ["supply_key", "mint or burn supply"],
  ["freeze_key", "freeze any holder"],
  ["wipe_key", "wipe any holder's balance"],
  ["admin_key", "change or delete the token"],
  ["pause_key", "pause all transfers"],
] as const;
const CLASSICAL = new Set(["ED25519", "ECDSA_SECP256K1"]);
const TINYBAR_PER_HBAR = 100_000_000;
export const EXPOSED_VALUE_HBAR = 1_000; // testnet stand-in for $1k (ARCH §9.1)

export type HederaFacts =
  | { type: "token"; id: string; name: string; symbol: string; totalSupply: string; treasury: string | null; powers: { power: string; what: string; keyType: string | null; key: string | null }[] }
  | { type: "account"; id: string; evm: string | null; keyType: string | null; hollow: boolean; hbar: number; tokens: number; allowances: number };

export async function collectHedera(id: string, m: Mirror): Promise<{ facts: HederaFacts; findings: Finding[] } | null> {
  const token = await m.token(id);
  if (token) return tokenFindings(token);
  const account = await m.account(id);
  if (!account) return null;
  const allowances = await m.raw(`/accounts/${id}/allowances/crypto`).then((r) => (r as { allowances?: unknown[] } | null)?.allowances?.length ?? 0).catch(() => 0);
  const tokAllow = await m.raw(`/accounts/${id}/allowances/tokens`).then((r) => (r as { allowances?: unknown[] } | null)?.allowances?.length ?? 0).catch(() => 0);
  return accountFindings(account, allowances + tokAllow);
}

export function tokenFindings(t: Token): { facts: HederaFacts; findings: Finding[] } {
  const ev = [{ label: "mirror: token", url: `${MIRROR_URL}/api/v1/tokens/${t.token_id}` }, { label: "HashScan", url: hashscan.token(t.token_id) }];
  const powers = POWERS.map(([k, what]) => ({ power: k, what, keyType: t[k]?._type ?? null, key: t[k]?.key ?? null }));
  const findings: Finding[] = [];
  const held = powers.filter((p) => p.keyType && CLASSICAL.has(p.keyType));
  const distinct = new Set(held.map((p) => p.key));
  for (const p of held) {
    findings.push({
      id: "token.single_key_power",
      title: `One ${p.keyType} key can ${p.what}`,
      detail: `${p.power} is a single classical ${p.keyType} key${distinct.size === 1 && held.length > 1 ? `, the same key that holds ${held.length - 1} other power(s)` : ""}. Whoever holds it, or breaks it, can ${p.what} before you are paid.`,
      points: POINTS["token.single_key_power"],
      evidence: ev,
      action: `Ask the issuer to move ${p.power} to a KeyList/threshold key with a committed post-quantum successor`,
    });
  }
  for (const p of powers.filter((p) => p.keyType && !CLASSICAL.has(p.keyType)))
    findings.push({ id: "account.threshold_cold", title: `${p.power} is a multi-signer key`, detail: `${p.power} is a ${p.keyType} (KeyList or threshold): no single key can ${p.what}.`, points: POINTS["account.threshold_cold"], evidence: ev });
  if (!held.length && powers.every((p) => !p.keyType))
    findings.push({ id: "info", title: "No admin, supply, freeze or wipe key", detail: "The token's money powers are immutable.", points: 0, evidence: ev });
  findings.push(noSuccession(ev));
  return { facts: { type: "token", id: t.token_id, name: t.name, symbol: t.symbol, totalSupply: t.total_supply ?? "0", treasury: t.treasury_account_id ?? null, powers }, findings };
}

export function accountFindings(a: Account, allowances = 0): { facts: HederaFacts; findings: Finding[] } {
  const ev = [{ label: "mirror: account", url: `${MIRROR_URL}/api/v1/accounts/${a.account}` }, { label: "HashScan", url: hashscan.account(a.account) }];
  const keyType = a.key?._type ?? null;
  const hollow = !a.key && !!a.evm_address;
  const hbar = a.balance.balance / TINYBAR_PER_HBAR;
  const findings: Finding[] = [];
  if (hollow)
    findings.push({ id: "account.sealed", title: "Sealed: no public key has ever been revealed", detail: `A hollow account (EVM alias only). Its key has never signed, so there is nothing for a quantum computer to attack yet. Holds ${hbar.toFixed(2)} HBAR.`, points: POINTS["account.sealed"], evidence: ev });
  else if (keyType && CLASSICAL.has(keyType)) {
    const big = hbar > EXPOSED_VALUE_HBAR;
    findings.push({
      id: big ? "account.exposed_key_value" : "info",
      title: big ? `Exposed ${keyType} key guards ${Math.round(hbar).toLocaleString("en")} HBAR` : `Single ${keyType} key (public key is on-chain)`,
      detail: `The account's public key is published on the mirror node. Anyone who can derive the private key from it can move the funds.`,
      points: big ? POINTS["account.exposed_key_value"] : 0,
      evidence: ev,
      action: big ? "Move funds at rest to a sealed (hollow) account or a 2-of-2 vault with a cold member" : undefined,
    });
  } else if (keyType)
    findings.push({ id: "account.threshold_cold", title: "Multi-signer key (KeyList or threshold)", detail: `Key type ${keyType}: no single key can move the funds.`, points: POINTS["account.threshold_cold"], evidence: ev });
  if (allowances > 0)
    findings.push({ id: "account.allowance", title: `${allowances} live allowance(s): someone else can already spend from this account`, detail: "Approved spenders can move HBAR or tokens without the owner's signature.", points: POINTS["account.allowance"], evidence: [{ label: "mirror: allowances", url: `${MIRROR_URL}/api/v1/accounts/${a.account}/allowances/crypto` }], action: "Revoke allowances you no longer need" });
  findings.push(noSuccession(ev));
  return { facts: { type: "account", id: a.account, evm: a.evm_address ?? null, keyType, hollow, hbar, tokens: a.balance.tokens.length, allowances }, findings };
}

export function noSuccession(evidence: Finding["evidence"]): Finding {
  return { id: "pq.no_succession", title: "No post-quantum successor key committed", detail: "Nothing on-chain names the key that takes over if this one breaks. A Bunker ENS name with pq.next fixes that.", points: POINTS["pq.no_succession"], evidence, action: "Commit a post-quantum successor (pq.next) before you need it" };
}
