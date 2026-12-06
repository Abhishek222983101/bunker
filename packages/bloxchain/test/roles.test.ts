import { describe, expect, it } from "vitest";
import { TxAction } from "@bloxchain/sdk";
import { GRANTS, REQUESTER_ROLE, REVIEWER_ROLE, TRANSFER, actionsOf, actorTable, auditGrants, bitmapOf, roleHash } from "../src/roles.ts";
import { decodeMeta, encodeMeta, phoneRequest } from "../src/meta.ts";
import { decodeBlob, encodeBlob, type LockdownBlob } from "../src/lockdown.ts";
import { usdc, fmtUsdc } from "../src/tokens.ts";
import { resolveBase, versions } from "../src/official.ts";

describe("role grants", () => {
  it("keeps separation of duties", () => expect(auditGrants()).toEqual([]));
  it("detects a requester that can settle", () => {
    const bad = [...GRANTS, { role: "AGENT_REQUESTER" as const, selector: TRANSFER, label: "x", actions: [TxAction.EXECUTE_TIME_DELAY_APPROVE] }];
    expect(auditGrants(bad).join()).toMatch(/settle its own request/);
  });
  it("detects sign+execute on one selector", () => {
    const bad = [{ role: "REVIEWER" as const, selector: TRANSFER, label: "x", actions: [TxAction.SIGN_META_APPROVE, TxAction.EXECUTE_META_APPROVE] }];
    expect(auditGrants(bad).join()).toMatch(/ConflictingMetaTxPermissions/);
  });
  it("round-trips bitmaps", () => {
    expect(bitmapOf([TxAction.SIGN_META_APPROVE, TxAction.SIGN_META_CANCEL])).toBe((1 << 4) | (1 << 5));
    expect(actionsOf(bitmapOf([0, 3]))).toEqual([0, 3]);
  });
  it("hashes role names like the contract", () => {
    expect(REQUESTER_ROLE).toBe(roleHash("AGENT_REQUESTER"));
    expect(REVIEWER_ROLE).not.toBe(REQUESTER_ROLE);
    expect(actorTable()).toContain("REVIEWER | transfer | SIGN_META_APPROVE, SIGN_META_CANCEL");
  });
});

describe("helpers", () => {
  it("parses USDC", () => { expect(usdc("0.5")).toBe(500_000n); expect(usdc(5)).toBe(5_000_000n); expect(fmtUsdc(1_500_000n)).toBe("1.500000"); });
  it("resolves official addresses from the package JSON", () => {
    const b = resolveBase();
    expect(b.factory).toMatch(/^0x[0-9a-fA-F]{40}$/);
    expect(b.mintGasLimit).toBeGreaterThanOrEqual(16_000_000n);
    expect(versions["@bloxchain/sdk"]).toBe("2.0.2");
  });
  it("round-trips bigint meta-tx JSON and decodes transfer rows for the phone", () => {
    const to = "0x2D1633390D55b96Ae51Dc49b419163Ff7b969e41";
    const params = "0x" + to.slice(2).padStart(64, "0") + (500_000n).toString(16).padStart(64, "0");
    const m = { txRecord: { txId: 7n, releaseTime: 0n, status: 1, params: { requester: to, target: to, value: 0n, gasLimit: 1n, operationType: "0x00", executionSelector: TRANSFER, executionParams: params }, message: "0x00", result: "0x00", payment: {} },
      params: { chainId: 84532n, nonce: 3n, handlerContract: to, handlerSelector: "0x00", action: TxAction.SIGN_META_CANCEL, deadline: 9n, maxGasPrice: 0n, signer: to }, message: "0x" + "ab".repeat(32), signature: "0x", data: "0x" } as never;
    expect(decodeMeta(encodeMeta(m)).params.nonce).toBe(3n);
    const p = phoneRequest({ pub: {} as never, vault: to, readAs: to }, m);
    expect(p).toMatchObject({ kind: "cancel", txId: "7", recipient: to, amountMicro: "500000" });
  });
  it("round-trips the lockdown blob", () => {
    const blob = { v: 1, vault: "0x1", drill: true, signedAt: "t", ownerNonce: "4", deadline: "9", guard: { a: 1n }, role: { b: 2n } } as unknown as LockdownBlob;
    expect(decodeBlob(encodeBlob(blob)).role).toEqual({ b: 2n });
  });
});
