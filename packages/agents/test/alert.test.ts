import { beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { callOwner, dial, memoryLedger, twimlFor, hashNumber, drainJudgeCalls, queueJudgeCall, type Dialer, type KvLike } from "../src/alert/index.ts";

const memKv = (): KvLike & { m: Map<string, unknown> } => { const m = new Map<string, unknown>(); return { m, get: async (k) => m.get(k), set: async (k, v) => { m.set(k, v); } }; };
const okDialer = (calls: Array<{ to: string }> = []): Dialer => async (o) => { calls.push({ to: o.to }); return { sid: "CAxxxxxxxx", status: "queued" }; };
const OWNER = "+15550001111";

beforeAll(() => { process.env.KEY_ENCRYPTION_KEY = randomBytes(32).toString("base64"); process.env.TWILIO_FROM = "+15550002222"; process.env.OWNER_PHONE = OWNER; process.env.MAX_CALLS_TOTAL = "10"; });

describe("alert call (P8.5)", () => {
  it("a drill without the explicit flag places no call", async () => {
    const calls: Array<{ to: string }> = [];
    const r = await callOwner({ drill: true, ledger: memoryLedger(), dialer: okDialer(calls) });
    expect(r).toMatchObject({ placed: false, reason: "disabled" });
    expect(calls).toHaveLength(0);
  });
  it("dials OWNER_PHONE only, hashes the number in the ledger, never stores it", async () => {
    const calls: Array<{ to: string }> = [], ledger = memoryLedger();
    const r = await callOwner({ drill: true, allowCall: true, ledger, dialer: okDialer(calls) });
    expect(r.placed).toBe(true);
    expect(calls).toEqual([{ to: OWNER }]);
    expect(JSON.stringify(ledger.rows)).not.toContain("5550001111");
    expect(ledger.rows[0]!.toHash).toBe(hashNumber(OWNER));
    expect(JSON.stringify(r)).not.toContain("5550001111");
  });
  it("caps: 3 per hour for the owner alert, 10 in total", async () => {
    const ledger = memoryLedger();
    for (let i = 0; i < 3; i++) expect((await callOwner({ drill: false, ledger, dialer: okDialer() })).placed).toBe(true);
    expect(await callOwner({ drill: false, ledger, dialer: okDialer() })).toMatchObject({ placed: false, reason: "cap_hour" });
    const full = memoryLedger(); for (let i = 0; i < 10; i++) await full.insert({ toHash: "x", reason: "old", status: "completed" });
    expect(await dial({ to: OWNER, reason: "l3", script: "x", ledger: full, dialer: okDialer() })).toMatchObject({ placed: false, reason: "cap_total" });
  });
  it("dry run checks caps but dials nothing and writes nothing", async () => {
    const ledger = memoryLedger(), calls: Array<{ to: string }> = [];
    expect(await callOwner({ drill: false, dryRun: true, ledger, dialer: okDialer(calls) })).toMatchObject({ placed: false, reason: "dry_run" });
    expect(calls).toHaveLength(0); expect(ledger.rows).toHaveLength(0);
  });
  it("a failing dial is recorded as failed and the error text carries no number", async () => {
    const ledger = memoryLedger();
    const r = await callOwner({ drill: false, ledger, dialer: async () => { throw new Error(`bad number ${OWNER}`); } });
    expect(r).toMatchObject({ placed: false, reason: "failed" });
    expect(JSON.stringify(r)).not.toContain("5550001111");
    expect(ledger.rows[0]!.status).toBe("failed");
  });
  it("TwiML says the message, or plays the https clip when configured", () => {
    expect(twimlFor("Open your key.", undefined)).toContain("<Say");
    expect(twimlFor("x", "https://example.com/a.mp3")).toBe("<Response><Play>https://example.com/a.mp3</Play></Response>");
    expect(twimlFor("x", "http://insecure/a.mp3")).toContain("<Say");
  });
});

describe("judge call (P8.7)", () => {
  const J = "+14155550123";
  const deps = () => ({ kv: memKv(), ledger: memoryLedger(), expectedCode: "open-sesame" });
  it("fails closed without a configured code, and rejects a wrong one", async () => {
    expect(await queueJudgeCall({ code: "x", number: J }, { ...deps(), expectedCode: undefined as unknown as string })).toMatchObject({ ok: false, status: expect.any(Number) });
    expect(await queueJudgeCall({ code: "nope", number: J }, deps())).toMatchObject({ ok: false, status: 401 });
  });
  it("validates E.164 and refuses the owner's number", async () => {
    expect(await queueJudgeCall({ code: "open-sesame", number: "14155550123" }, deps())).toMatchObject({ ok: false, status: 400 });
    expect(await queueJudgeCall({ code: "open-sesame", number: OWNER }, deps())).toMatchObject({ ok: false, status: 400 });
  });
  it("queues once per number, seals the number, caps at 5, and respects the global cap", async () => {
    const d = deps();
    expect((await queueJudgeCall({ code: "open-sesame", number: J }, d)).ok).toBe(true);
    expect(await queueJudgeCall({ code: "open-sesame", number: J }, d)).toMatchObject({ ok: false, status: 409 });
    expect(JSON.stringify([...d.kv.m.values()])).not.toContain("4155550123");
    for (let i = 1; i < 5; i++) expect((await queueJudgeCall({ code: "open-sesame", number: `+1415555010${i}` }, d)).ok).toBe(true);
    expect(await queueJudgeCall({ code: "open-sesame", number: "+14155550199" }, d)).toMatchObject({ ok: false, status: 429, code: "judge_cap" });
    const g = deps(); for (let i = 0; i < 10; i++) await g.ledger.insert({ toHash: `h${i}`, reason: "drill-l3", status: "completed" });
    expect(await queueJudgeCall({ code: "open-sesame", number: J }, g)).toMatchObject({ ok: false, status: 429, code: "global_cap" });
  });
  it("the laptop drain dials the queued number once and removes it; a dry run leaves it queued", async () => {
    const d = deps();
    await queueJudgeCall({ code: "open-sesame", number: J }, d);
    const calls: Array<{ to: string }> = [];
    expect((await drainJudgeCalls({ kv: d.kv, ledger: d.ledger, dialer: okDialer(calls), dryRun: true }))[0]!.outcome).toMatchObject({ placed: false, reason: "dry_run" });
    expect(calls).toHaveLength(0);
    const out = await drainJudgeCalls({ kv: d.kv, ledger: d.ledger, dialer: okDialer(calls) });
    expect(out[0]!.outcome.placed).toBe(true);
    expect(calls).toEqual([{ to: J }]);
    expect(d.kv.m.get("judge.queue")).toEqual([]);
    expect(d.ledger.rows[0]!.reason).toBe("judge");
    expect(await queueJudgeCall({ code: "open-sesame", number: J }, d)).toMatchObject({ ok: false, status: 409 });
  });
});
