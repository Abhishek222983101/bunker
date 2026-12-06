// P7.4: act. Re-evaluates the policy with a FRESH quote, balances and simulation right before anything is signed; the
// action→contract mapping is code (the LLM never names an address). Router and pool calls are ContractExecuteTransactions
// signed by the cfo key; the SDK path keeps D36 (all secp256k1 signing) intact.
import { TransferTransaction, TokenId, AccountId } from "@hiero-ledger/sdk";
import type { Db } from "@bunker/db";
import { readRegistry, hashscan, USDC_DEFI, type AgentHandle } from "@bunker/hedera";
import { bonzo, saucerswap, EVM } from "@bunker/hedera/defi";
import { evaluate, type Caps, type PolicyOutput, type Action } from "@bunker/core/policy";
import { assertAllowed, PolicyRefused } from "../runtime/policy.ts";
import { simulateBonzoDeposit, takeSnapshot, type Snapshot } from "./snapshot.ts";

export type Tx = { label: string; url: string };
export type ExecOutcome = { policy: PolicyOutput; txs: Tx[]; error?: string; quote?: { expectedOut: string; minOut: string; amountIn: string }; fresh: Snapshot };

export async function executeAction(db: Db, cfo: AgentHandle, o: { action: string; asset?: string; amountPct: number; level: number; caps: Caps; drillLevel?: boolean }): Promise<ExecOutcome> {
  const fresh = await takeSnapshot(db, { drillLevel: o.drillLevel });
  const bal = { hbar: fresh.balances.hbar, usdc: fresh.balances.usdcDefi, bonzoUsdc: fresh.bonzo.usdcDeposited, debtUsdc: fresh.bonzo.usdcDebt };
  const isSwap = o.action === "SWAP_HBAR_TO_USDC" || o.action === "SWAP_USDC_TO_HBAR";
  // First pass sizes the amount; the quote must be for the exact amount in, so quote after sizing.
  let policy = evaluate({ action: o.action, asset: o.asset, amountPct: o.amountPct, level: o.level, balances: bal, caps: o.caps, simulation: fresh.bonzo.depositSim, quote: isSwap ? { expectedOut: 1n, minOut: 1n } : undefined });
  let quote: ExecOutcome["quote"];
  if (isSwap && policy.amount > 0n) {
    const dir = o.action === "SWAP_HBAR_TO_USDC" ? "HBAR_TO_USDC" : "USDC_TO_HBAR";
    const q = await saucerswap.quote(dir, policy.amount);
    const minOut = saucerswap.minOut(q.amountOut, 50);
    quote = { expectedOut: q.amountOut.toString(), minOut: minOut.toString(), amountIn: policy.amount.toString() };
    policy = evaluate({ action: o.action, asset: o.asset, amountPct: o.amountPct, level: o.level, balances: bal, caps: o.caps, quote: { expectedOut: q.amountOut, minOut }, context: { chainlinkUsd: fresh.chainlink?.value, poolUsdPerHbar: fresh.pool?.usdPerHbar } });
  }
  if (["DEPOSIT_BONZO", "WITHDRAW_BONZO", "REPAY_BONZO"].includes(o.action)) policy = evaluate({ action: o.action, asset: o.asset, amountPct: o.amountPct, level: o.level, balances: bal, caps: o.caps, simulation: await simulateBonzoAction(o.action, fresh) });
  if (!policy.allowed || policy.amount === 0n && o.action !== "PROPOSE_VAULT_RELEASE") return { policy, txs: [], fresh, quote };

  const txs: Tx[] = [];
  const me = fresh.evm;
  try {
    switch (policy.action as Action) {
      case "SWAP_HBAR_TO_USDC": {
        const r = await saucerswap.swapHbarForUsdc(cfo.client, { recipientEvm: me, amountInTinybars: policy.amount, minOut: BigInt(quote!.minOut) });
        txs.push({ label: `SaucerSwap swap ${Number(policy.amount) / 1e8} HBAR → USDC (0.0.5449)`, url: r.url }); break;
      }
      case "SWAP_USDC_TO_HBAR": {
        const a = await saucerswap.approveRouter(cfo.client, "usdc", policy.amount);
        txs.push({ label: "approve SaucerSwap router for USDC (HTS ERC-20 facade)", url: a.url });
        const r = await saucerswap.swapUsdcForHbar(cfo.client, { recipientEvm: me, amountIn: policy.amount, minOut: BigInt(quote!.minOut) });
        txs.push({ label: `SaucerSwap swap ${Number(policy.amount) / 1e6} USDC → HBAR`, url: r.url }); break;
      }
      case "DEPOSIT_BONZO": {
        txs.push({ label: "approve Bonzo pool for USDC", url: (await bonzo.approvePool(cfo.client, USDC_DEFI.id, policy.amount)).url });
        txs.push({ label: `Bonzo deposit ${Number(policy.amount) / 1e6} USDC`, url: (await bonzo.deposit(cfo.client, EVM.usdc, policy.amount, me)).url }); break;
      }
      case "WITHDRAW_BONZO": txs.push({ label: `Bonzo withdraw ${Number(policy.amount) / 1e6} USDC`, url: (await bonzo.withdraw(cfo.client, EVM.usdc, policy.amount, me)).url }); break;
      case "REPAY_BONZO": {
        txs.push({ label: "approve Bonzo pool for USDC (repay)", url: (await bonzo.approvePool(cfo.client, USDC_DEFI.id, policy.amount)).url });
        txs.push({ label: `Bonzo repay ${Number(policy.amount) / 1e6} USDC`, url: (await bonzo.repay(cfo.client, EVM.usdc, policy.amount, me)).url }); break;
      }
      case "SWEEP_TO_VAULT": {
        const vault = (await readRegistry(db)).accounts.vault?.id;
        await assertAllowed({ agent: "cfo", kind: "transfer", payee: vault, amount: policy.amount, asset: USDC_DEFI.id, purpose: "sweep" }, { db });
        const resp = await new TransferTransaction().addTokenTransfer(TokenId.fromString(USDC_DEFI.id), AccountId.fromString(cfo.accountId), -Number(policy.amount)).addTokenTransfer(TokenId.fromString(USDC_DEFI.id), AccountId.fromString(vault!), Number(policy.amount)).execute(cfo.client);
        await resp.getReceipt(cfo.client);
        txs.push({ label: `sweep ${Number(policy.amount) / 1e6} USDC to the committed vault`, url: hashscan.tx(resp.transactionId.toString()) }); break;
      }
      default: break; // HOLD, PROPOSE_VAULT_RELEASE: nothing on-chain here (the proposal is posted to HCS by record)
    }
  } catch (e) {
    const msg = e instanceof PolicyRefused ? `guard refused: ${e.rule}` : (e as Error).message;
    const url = /\((https:\/\/hashscan[^)]*)\)/.exec(msg)?.[1];
    if (url) txs.push({ label: "failed transaction (reverted, gas spent)", url });
    return { policy, txs, error: msg.slice(0, 300), fresh, quote };
  }
  return { policy, txs, fresh, quote };
}

/** Simulate the exact Bonzo call (tiny amount) so a revert vetoes it before any gas is spent. */
async function simulateBonzoAction(action: string, s: Snapshot): Promise<{ ok: boolean; reason?: string }> {
  if (action === "DEPOSIT_BONZO") return simulateBonzoDeposit(s.evm);
  if (action === "WITHDRAW_BONZO") return s.bonzo.usdcDeposited > 0n ? { ok: true } : { ok: false, reason: "nothing deposited" };
  return s.bonzo.usdcDebt > 0n ? { ok: true } : { ok: false, reason: "no debt" };
}
