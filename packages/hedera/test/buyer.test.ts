import { describe, it, expect } from "vitest";
import { judgeOffer, DEFAULT_POLICY, SpendRefused } from "../src/x402/buyer.ts";
const offer = (o: Partial<{ amount: string; asset: string; network: string; payTo: string }> = {}) =>
  ({ scheme: "exact", network: "hedera:testnet", asset: "0.0.429274", amount: "3000", payTo: "0.0.11716689", maxTimeoutSeconds: 60, extra: {}, ...o }) as never;
const code = (f: () => void) => { try { f(); return "ok"; } catch (e) { return (e as SpendRefused).code; } };
describe("judgeOffer (402 bodies are untrusted)", () => {
  it("accepts a small USDC offer", () => expect(code(() => judgeOffer(offer(), DEFAULT_POLICY, 0n, 0n))).toBe("ok"));
  it("refuses other assets, networks and big amounts", () => {
    expect(code(() => judgeOffer(offer({ asset: "0.0.0" }), DEFAULT_POLICY, 0n, 0n))).toBe("asset");
    expect(code(() => judgeOffer(offer({ network: "eip155:1" }), DEFAULT_POLICY, 0n, 0n))).toBe("network");
    expect(code(() => judgeOffer(offer({ amount: "999999999" }), DEFAULT_POLICY, 0n, 0n))).toBe("per_payment");
    expect(code(() => judgeOffer(offer({ amount: "1e9" }), DEFAULT_POLICY, 0n, 0n))).toBe("per_payment");
  });
  it("enforces the daily and per-payee caps", () => {
    expect(code(() => judgeOffer(offer(), DEFAULT_POLICY, DEFAULT_POLICY.dailyCap, 0n))).toBe("daily_cap");
    expect(code(() => judgeOffer(offer(), DEFAULT_POLICY, 0n, DEFAULT_POLICY.perPayeeDailyCap))).toBe("payee_cap");
  });
});
