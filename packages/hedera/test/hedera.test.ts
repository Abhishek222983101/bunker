import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { Mirror, toMirrorTxId, tokenBalance } from "../src/mirror/client.ts";
import { encryptSecret, decryptSecret } from "../src/keys/crypto.ts";
import { reconcileStatuses } from "../src/keys/active.ts";
import { anchorOf, encodeAnchor, decodeAnchor, MAX_HCS_BYTES } from "../src/hcs/publish.ts";
import { buildEnvelope, derivePqKeys } from "@bunker/core";

const fx = (n: string) => JSON.parse(readFileSync(new URL(`../fixtures/mirror/${n}`, import.meta.url), "utf8"));
const route: Record<string, unknown> = {
  "/api/v1/accounts/0.0.11332739": fx("account-operator.json"),
  "/api/v1/tokens/0.0.429274": fx("token-usdc.json"),
  "/api/v1/topics/0.0.11708215": fx("topic.json"),
};
function fakeFetch(statuses: number[] = []) {
  let i = 0;
  return (async (url: string) => {
    const st = statuses[i++] ?? 200;
    const path = new URL(url).pathname;
    if (st !== 200) return new Response("busy", { status: st });
    const body = route[path];
    return body ? Response.json(body) : new Response("nf", { status: 404 });
  }) as unknown as typeof fetch;
}

describe("mirror client", () => {
  const sleep = async () => {};
  it("parses accounts and tokens with zod", async () => {
    const m = new Mirror({ fetch: fakeFetch(), sleep });
    const a = await m.account("0.0.11332739");
    expect(a?.key?._type).toBe("ECDSA_SECP256K1");
    const t = await m.token("0.0.429274");
    expect(t?.supply_key?._type).toBe("ED25519");
  });
  it("returns null on 404", async () => expect(await new Mirror({ fetch: fakeFetch(), sleep }).topic("0.0.1")).toBeNull());
  it("backs off on 429 then succeeds", async () => {
    const m = new Mirror({ fetch: fakeFetch([429, 503]), sleep });
    expect((await m.topic("0.0.11708215"))?.topic_id).toBe("0.0.11708215");
  });
  it("gives up after max tries", async () => {
    await expect(new Mirror({ fetch: fakeFetch([429, 429, 429]), sleep, maxTries: 3 }).topic("0.0.11708215")).rejects.toThrow(/429/);
  });
  it("converts SDK tx ids", () => expect(toMirrorTxId("0.0.5@1700000000.000000123")).toBe("0.0.5-1700000000-000000123"));
  it("reads token balances as bigint", async () => {
    const a = (await new Mirror({ fetch: fakeFetch(), sleep }).account("0.0.11332739"))!;
    expect(typeof tokenBalance(a, "0.0.429274")).toBe("bigint");
  });
});

describe("key crypto", () => {
  const k = randomBytes(32).toString("base64");
  it("round-trips", () => {
    const secret = randomBytes(32);
    expect(Buffer.from(decryptSecret(encryptSecret(secret, "aad", k), "aad", k))).toEqual(secret);
  });
  it("fails with a wrong master key or AAD", () => {
    const blob = encryptSecret(randomBytes(32), "aad", k);
    expect(() => decryptSecret(blob, "aad", randomBytes(32).toString("base64"))).toThrow();
    expect(() => decryptSecret(blob, "other", k)).toThrow();
  });
});

describe("rotation reconciliation (ARCH §12.7)", () => {
  const row = (id: number, version: number, status: string, pub: string) => ({ id, version, status, publicKey: pub }) as never;
  it("crash after AccountUpdate: newer pending key is live → active, old retired", () => {
    const r = reconcileStatuses([row(2, 2, "pending", "bb"), row(1, 1, "active", "aa")], "BB");
    expect(r.activeId).toBe(2);
    expect(r.changes).toEqual([{ id: 2, from: "pending", to: "active" }, { id: 1, from: "active", to: "retired" }]);
  });
  it("crash before AccountUpdate: old key still live → pending marked failed", () => {
    const r = reconcileStatuses([row(2, 2, "pending", "bb"), row(1, 1, "active", "aa")], "aa");
    expect(r.activeId).toBe(1);
    expect(r.changes).toEqual([{ id: 2, from: "pending", to: "failed" }]);
  });
  it("unknown live key → no active", () => expect(reconcileStatuses([row(1, 1, "active", "aa")], "cc").activeId).toBeNull());
});

describe("HCS anchors", () => {
  it("fit one chunk and round-trip", () => {
    const keys = derivePqKeys(new Uint8Array(32).fill(7), 0);
    const env = buildEnvelope("threat", { level: 1 }, keys, { signer: "watch.bunkerdesk.eth", slh: "defer", drill: true });
    const a = anchorOf(env, { url: "https://bunker-delta-two.vercel.app/api/r/01HZZZZZZZZZZZZZZZZZZZZZZZ", level: 1, x: { items: 3 } });
    const bytes = encodeAnchor(a);
    expect(bytes.length).toBeLessThanOrEqual(MAX_HCS_BYTES);
    expect(decodeAnchor(Buffer.from(bytes).toString("base64"))).toEqual(a);
    expect(a.d).toBe(true);
  });
  it("refuses oversize messages", () => {
    expect(() => encodeAnchor({ v: 1, t: "x", h: "", k: "", s: "", u: "x".repeat(2000) })).toThrow(/limit/);
  });
});
