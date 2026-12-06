import { describe, expect, it, vi } from "vitest";
import { MemorySaver } from "@langchain/langgraph";
import { Client, PrivateKey, Transaction } from "@hiero-ledger/sdk";
import { AgentMode } from "@hashgraph/hedera-agent-kit";
import { coreAccountPlugin } from "@hashgraph/hedera-agent-kit/plugins";
import { RejectToolPolicy } from "@hashgraph/hedera-agent-kit/policies";
import { HederaLangchainToolkit } from "@hashgraph/hedera-agent-kit-langchain";
import { CommittedDestinationPolicy, NEVER_TOOLS, evaluate, memoryStore, registerAgent, resumeThread, runAgent, setCheckpointer, setStore, type AgentSpec, type GuardPolicy } from "../src/runtime/index.ts";

const policy: GuardPolicy = {
  exits: new Set(["0.0.100"]),
  payees: { "0.0.5": { label: "rhizo", dailyBudget: 10_000n, maxPerPayment: 3_000n }, "0.0.6": { label: "only-desk", dailyBudget: 10_000n, maxPerPayment: 3_000n, agents: ["desk"] } },
  agentDailyCap: 20_000n, allowedKinds: new Set(["payment", "transfer", "hcs"]),
};

describe("guard rules (pure)", () => {
  it("transfers only to committed exits", () => {
    expect(evaluate(policy, { agent: "cfo", kind: "transfer", payee: "0.0.100" }, 0n, 0n).ok).toBe(true);
    const d = evaluate(policy, { agent: "cfo", kind: "transfer", payee: "0.0.999" }, 0n, 0n);
    expect(d).toMatchObject({ ok: false, rule: "destination_not_committed" });
  });
  it("payments: allow list, per-payment cap, payee budget, agent cap, agent scope", () => {
    const pay = (payee: string, amount: bigint, a = 0n, p = 0n, agent: "desk" | "watch" = "watch") => evaluate(policy, { agent, kind: "payment", payee, amount }, a, p);
    expect(pay("0.0.5", 3_000n).ok).toBe(true);
    expect(pay("0.0.77", 1n)).toMatchObject({ rule: "payee_not_allowed" });
    expect(pay("0.0.5", 3_001n)).toMatchObject({ rule: "per_payment_cap" });
    expect(pay("0.0.5", 3_000n, 0n, 8_000n)).toMatchObject({ rule: "payee_budget" });
    expect(pay("0.0.5", 3_000n, 18_000n, 0n)).toMatchObject({ rule: "agent_daily_cap" });
    expect(pay("0.0.6", 1n)).toMatchObject({ rule: "payee_not_for_agent" });
    expect(evaluate(policy, { agent: "guard", kind: "ens" }, 0n, 0n)).toMatchObject({ rule: "kind_not_allowed" });
  });
});

describe("graph template (PE.1, PE.5)", () => {
  const spec = (acts: string[]): AgentSpec => ({
    agent: "desk",
    observe: async () => ({ observation: { n: 1 }, log: ["observed"] }),
    reason: async (_c, s) => ({ proposal: { action: s.trigger === "vault" ? "vault_release" : "note", reason: "test" } }),
    act: async (_c, s) => { acts.push(s.proposal!.action); return { result: { did: s.proposal!.action }, spend: "3000" }; },
    approval: { required: (p) => p.action === "vault_release", verify: (payload) => (payload as { signature?: string })?.signature === "good-test-signature" },
  });
  const setup = () => { const st = memoryStore(); setStore(st); setCheckpointer(new MemorySaver()); const acts: string[] = []; registerAgent(spec(acts)); return { st, acts }; };

  it("runs, records the run and its spend", async () => {
    const { st, acts } = setup();
    const r = await runAgent("desk", "tick");
    expect(r.status).toBe("done");
    expect(acts).toEqual(["note"]);
    expect(st.runs.get(r.runId)).toMatchObject({ status: "done", node: "record", spendMicroUsd: 3000n });
  });
  it("pauses at interrupt() and resumes with a verified signature", async () => {
    const { st, acts } = setup();
    const r = await runAgent("desk", "vault");
    expect(r.status).toBe("interrupted");
    expect(acts).toEqual([]);
    expect(st.runs.get(r.runId)?.status).toBe("interrupted");
    const done = await resumeThread(r.runId, { by: "owner-phone", signature: "good-test-signature" });
    expect(done.status).toBe("done");
    expect(acts).toEqual(["vault_release"]);
    expect((done.state.approval as { by: string }).by).toBe("owner-phone");
  });
  it("a bad signature resumes the graph but the action does not fire", async () => {
    const { acts } = setup();
    const r = await runAgent("desk", "vault");
    const done = await resumeThread(r.runId, { by: "x", signature: "forged" });
    expect(done.status).toBe("done");
    expect(acts).toEqual([]);
    expect((done.state.verdict as { rule: string }).rule).toBe("approval_invalid");
  });
});

describe("Agent Kit policy refuses before signing (PE.3)", () => {
  it("a transfer to a non-committed account is refused before any transaction is built or signed, and logged with its rule", async () => {
    const refusals: { rule: string; tool: string }[] = [];
    const client = Client.forTestnet().setOperator("0.0.11757056", PrivateKey.generateECDSA());
    const kit = new HederaLangchainToolkit({
      client,
      configuration: { plugins: [coreAccountPlugin], context: { mode: AgentMode.AUTONOMOUS, hooks: [new RejectToolPolicy(NEVER_TOOLS), new CommittedDestinationPolicy({ allowed: new Set(["0.0.100"]), capTinybar: 10n ** 8n, capToken: 1_000_000n, onRefuse: (rule, _d, tool) => { refusals.push({ rule, tool }); } })] } },
    });
    const execute = vi.spyOn(Transaction.prototype, "execute");
    const sign = vi.spyOn(Transaction.prototype, "sign");
    const tool = kit.getTools().find((t) => t.name === "transfer_hbar_tool")!;
    const out = await tool.invoke({ transfers: [{ accountId: "0.0.999", amount: 0.5 }] });
    expect(String(out)).toMatch(/destination_not_committed|not a committed/);
    expect(refusals).toEqual([{ rule: "destination_not_committed", tool: "transfer_hbar_tool" }]);
    expect(execute).not.toHaveBeenCalled();
    expect(sign).not.toHaveBeenCalled();
    // over the cap to an allowed destination is refused too
    const big = await tool.invoke({ transfers: [{ accountId: "0.0.100", amount: 5 }] });
    expect(String(big)).toMatch(/per_transfer_cap/);
    expect(execute).not.toHaveBeenCalled();
    // dangerous tools are rejected outright
    const del = kit.getTools().find((t) => t.name === "delete_account_tool");
    if (del) expect(String(await del.invoke({ accountId: "0.0.999" }))).toMatch(/reject|block|not allowed/i);
  });
});
