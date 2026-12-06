import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { grade } from "@bunker/core";
import { parseTarget, tokenFindings, accountFindings, evmFindings } from "../src/desk/check/index.ts";
import { MirrorSchemas } from "@bunker/hedera/mirror";

const fx = (n: string) => JSON.parse(readFileSync(new URL(`../../hedera/fixtures/mirror/${n}.json`, import.meta.url), "utf8"));

describe("parseTarget", () => {
  it("classifies", () => {
    expect(parseTarget("0.0.429274")).toEqual({ kind: "hedera", id: "0.0.429274" });
    expect(parseTarget("0xAbCdEf0123456789abcdef0123456789ABCDEF01").kind).toBe("evm");
    expect(parseTarget("bunkerdesk.eth")).toEqual({ kind: "ens", name: "bunkerdesk.eth" });
    expect(() => parseTarget("rm -rf /")).toThrow();
  });
});

describe("check findings", () => {
  it("testnet USDC (one ED25519 key holds supply, freeze and admin) is F", () => {
    const r = tokenFindings(MirrorSchemas.Token.parse(fx("token-usdc")));
    const g = grade(r.findings);
    expect(g.grade).toBe("F");
    expect(g.findings[0]!.title).toMatch(/ED25519 key can/);
    expect(g.findings.every((f) => f.evidence.length > 0)).toBe(true);
  });
  it("a hollow account is sealed (+15)", () => {
    const a = MirrorSchemas.Account.parse({ ...fx("account-rhizo"), key: null });
    const r = accountFindings(a);
    expect(r.findings.some((f) => f.id === "account.sealed")).toBe(true);
  });
  it("EVM: a used address is exposed, a fresh one is sealed", () => {
    expect(evmFindings("0x1", [{ chain: "sepolia", nonce: 4, isContract: false, balance: "1" }])[0]!.id).toBe("account.exposed_key_value");
    expect(evmFindings("0x1", [{ chain: "sepolia", nonce: 0, isContract: false, balance: "0" }])[0]!.id).toBe("account.sealed");
  });
});
