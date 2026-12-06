import { describe, expect, it } from "vitest";
import { privateKeyToAccount } from "viem/accounts";
import { agentRegistrationKey, encodeErc7930 } from "../src/records/erc7930.ts";
import { bunkerPaymentPreference, hederaTokenEvmAddress, paymentPreference, parsePaymentPreference } from "../src/records/payment.ts";
import { decodeAccountList, decodeConsentRecord, encodeAccountList, encodeConsentRecord, signConsent, verifyConsent } from "../src/consent/consent.ts";
import { formatCommitment, formatPqKey, parsePqKey, verifySuccession } from "../src/pq/commitment.ts";
import { encodeSetter, setterResource } from "../src/eac/roles.ts";
import { keccak256, stringToHex } from "viem";

describe("ERC-7930", () => {
  it("matches the ENSIP-25 spec vector (mainnet registry)", () => {
    expect(encodeErc7930(1, "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432")).toBe("0x000100000101148004a169fb4a3325136eb29fa0ceb6d2e539a432");
  });
  it("encodes Sepolia and Hedera registries with a minimal chain reference", () => {
    expect(encodeErc7930(11155111, "0x8004A818BFB912233c491871b3d84c89A494BD9e")).toBe("0x0001000003aa36a7148004a818bfb912233c491871b3d84c89a494bd9e");
    expect(encodeErc7930(296, "0x8004A818BFB912233c491871b3d84c89A494BD9e")).toBe("0x00010000020128148004a818bfb912233c491871b3d84c89a494bd9e");
  });
  it("builds the ENSIP-25 key", () => {
    expect(agentRegistrationKey(296, "0x8004A818BFB912233c491871b3d84c89A494BD9e", 7n)).toBe("agent-registration[0x00010000020128148004a818bfb912233c491871b3d84c89a494bd9e][7]");
  });
});

describe("ENSIP-31 payment-preference", () => {
  it("is 62 bytes for the spec example (USDC Ethereum, USDC Base, native ETH)", () => {
    const v = paymentPreference([
      { chainId: 1, address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48" },
      { chainId: 8453, address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" },
      { chainId: 1 },
    ]);
    expect((v.length - 2) / 2).toBe(62);
    expect(parsePaymentPreference(v)).toHaveLength(3);
  });
  it("maps a Hedera token id to its long-zero address", () => {
    expect(hederaTokenEvmAddress("0.0.429274")).toBe("0x0000000000000000000000000000000000068cda");
  });
  it("orders USDC on Hedera, HBAR, USDC on Base Sepolia, and rejects malformed values", () => {
    const parsed = parsePaymentPreference(bunkerPaymentPreference("0.0.429274"))!;
    expect(parsed.map((p) => [p.chainId, p.address === null])).toEqual([[296, false], [296, true], [84532, false]]);
    expect(parsePaymentPreference("0x00010000")).toBeNull();
  });
});

describe("ENSIP-28 consent", () => {
  const acct = privateKeyToAccount("0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d");
  const base = { name: "watch.bunkerdesk.eth", accountChainId: 296, account: acct.address };
  const now = 1_800_000_000;
  const expiresAt = BigInt(now + 86_400 * 365);
  it("round-trips the list and the record", () => {
    const list = encodeAccountList([acct.address, "0x0000000000000000000000000000000000000001"]);
    expect(decodeAccountList(list)).toHaveLength(2);
    expect(decodeConsentRecord(encodeConsentRecord(5n, "0x1234"))).toEqual({ expiresAt: 5n, signature: "0x1234" });
  });
  it("verifies a signed consent and rejects tampering and expiry", async () => {
    const sig = await signConsent(acct, { name: base.name, accountChainId: 296, expiresAt });
    const rec = encodeConsentRecord(expiresAt, sig);
    expect(await verifyConsent(base, rec, now)).toEqual({ ok: true, expiresAt });
    expect((await verifyConsent({ ...base, name: "cfo.bunkerdesk.eth" }, rec, now)).ok).toBe(false);
    expect(await verifyConsent(base, rec, Number(expiresAt) + 1)).toEqual({ ok: false, reason: "expired" });
    expect(await verifyConsent(base, encodeConsentRecord(expiresAt + 10n ** 9n, sig), now)).toMatchObject({ ok: false });
  });
});

describe("pq records", () => {
  const h = (c: string) => c.repeat(64);
  it("parses pq.key with a url and rejects other formats", () => {
    expect(parsePqKey(formatPqKey(h("a"), "https://x.test/k"))).toEqual({ hash: h("a"), url: "https://x.test/k" });
    expect(parsePqKey("sha256:zz")).toBeNull();
    expect(parsePqKey(`sha256:${h("a")};url=http://insecure`)?.url).toBeUndefined();
  });
  const ev = (key: string, value: string) => ({ key, value });
  it("accepts genesis and an anchored succession, and rejects a successor nobody committed", () => {
    const genesis = [ev("pq.key", formatCommitment(h("a"))), ev("pq.next", formatCommitment(h("b")))];
    expect(verifySuccession(genesis)).toMatchObject({ ok: true, kind: "genesis" });
    expect(verifySuccession([...genesis, ev("pq.key", formatCommitment(h("b")))])).toMatchObject({ ok: true, kind: "anchored" });
    expect(verifySuccession([...genesis, ev("pq.key", formatCommitment(h("c")))])).toMatchObject({ ok: false });
  });
});

describe("EAC resources", () => {
  it("uses keccak256 of the key string", () => {
    expect(setterResource({ kind: "text", key: "threat.level" })).toBe(BigInt(keccak256(stringToHex("threat.level"))));
  });
  it("encodes the setter as a setText call at the root name", () => {
    expect(encodeSetter({ kind: "text", key: "x" }).slice(0, 10)).toBe("0xc7279f88");
  });
});
