// Prints the Bloxchain proofs with BaseScan links (from blox_events, which every flow script writes) and records the BLX rows.
import "../lib/env.ts";
import { desc } from "drizzle-orm";
import { bloxEvents } from "@bunker/db";
import { addr, tx, versions, fmtUsdc, tokenBalance, USDC } from "../../packages/bloxchain/src/index.ts";
import { db, readVaults, pubClient } from "./lib/store.ts";
import { recordProof } from "../lib/proofs.ts";

const rec = await readVaults();
if (!rec) throw new Error("no blox.vaults: run the setup scripts first");
const events = await db.select().from(bloxEvents).orderBy(desc(bloxEvents.id));
const latest = (kind: string, vault?: string) => events.find((e) => e.kind === kind && (!vault || e.vault.toLowerCase() === vault.toLowerCase()));
const bunker = rec.vaults.bunker!.address, client = rec.vaults.client!.address;
const line = (title: string, e?: (typeof events)[number]) => console.log(`${title.padEnd(44)} ${e ? `${e.status}${e.innerStatus ? ` / ${e.innerStatus}` : ""}  ${tx(e.txHash!)}` : "MISSING"}`);

console.log(`Bloxchain on Base Sepolia · @bloxchain/sdk ${versions["@bloxchain/sdk"]} · @bloxchain/contracts ${versions["@bloxchain/contracts"]} · viem ${versions.viem}`);
console.log(`BasicFactory (resolved in code) ${addr(rec.official.factory)}`);
console.log(`Bunker Vault ${addr(bunker)}  float ${fmtUsdc(await tokenBalance(pubClient(), USDC, bunker))} USDC`);
console.log(`Client Vault ${addr(client)}  float ${fmtUsdc(await tokenBalance(pubClient(), USDC, client))} USDC (demo)`);
console.log(`REVIEWER ${rec.reviewer.address}${rec.reviewer.temporary ? "  (TEMPORARY dev reviewer until P6.7)" : "  (the phone)"}\n`);

const allowed = latest("allowed", bunker), rSelf = latest("rejected.self-approve", bunker), rTarget = latest("rejected.target-not-whitelisted", bunker);
const cancelled = latest("review.cancelled", bunker), completed = latest("review.completed", bunker);
const lockG = latest("lockdown.guard", client) ?? latest("lockdown.presigned.guard", client), lockR = latest("lockdown.role", client) ?? latest("lockdown.presigned.role", client);
const post = latest("post-lockdown.rejected", client), stale = latest("lockdown.presigned.stale-owner-nonce", client);
line("1. ALLOWED routine transfer (0.5 USDC)", allowed);
line("2a. REJECTED self-approve (NoPermission)", rSelf);
line("2b. REJECTED non-whitelisted (TargetNotWhitelisted)", rTarget);
line("3. PENDING -> CANCELLED (reviewer meta-cancel)", cancelled);
line("4. PENDING -> COMPLETED (reviewer meta-approve)", completed);
line("5a. LOCKDOWN guard batch (whitelist removed)", lockG);
line("5b. LOCKDOWN role batch (requester revoked)", lockR);
line("5c. routine request after lockdown reverts", post);
line("5d. pre-signed lockdown stale by owner nonce", stale);

const need = { allowed, rSelf, rTarget, cancelled, completed, lockG, lockR, post };
const missing = Object.entries(need).filter(([, v]) => !v).map(([k]) => k);
if (missing.length) { console.log(`\nmissing proofs: ${missing.join(", ")}`); process.exit(1); }
const L = (label: string, e: NonNullable<typeof allowed>) => ({ label, url: tx(e.txHash!), chain: "base-sepolia" });
await recordProof("BLX-H1", { url: tx(rSelf!.txHash!), chain: "base-sepolia", note: "rules enforced by the vault contract: NoPermission (agent approves its own withdrawal) and TargetNotWhitelisted, both mined reverts; plus the routine request that reverts after lockdown", links: [L("rejected: TargetNotWhitelisted", rTarget!), L("allowed: transfer", allowed!), L("rejected after lockdown", post!)] });
await recordProof("BLX-H4", { url: tx(completed!.txHash!), chain: "base-sepolia", note: `PENDING -> COMPLETED and PENDING -> CANCELLED by a REVIEWER meta-signature. Signed by ${rec.reviewer.temporary ? "the TEMPORARY dev reviewer key; the phone redo is P6.7" : "the phone"}`, links: [L("PENDING -> CANCELLED", cancelled!), L("lockdown guard batch", lockG!)] });
console.log("\nrecorded BLX-H1, BLX-H4 (BLX-Q1, Q2, H2, H3 were recorded by the setup scripts)");
