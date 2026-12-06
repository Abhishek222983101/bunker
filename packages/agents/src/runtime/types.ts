// Shared runtime types (ARCH §25). State is JSON-serialisable on purpose (it is checkpointed in Neon): amounts are strings.
import type { AgentName } from "@bunker/hedera";
import type { Db } from "@bunker/db";

/** What an agent wants to do. An agent proposes; it never chooses a destination (the policy gate checks it against human config). */
export type Proposal = {
  action: string;
  reason: string;
  /** Destination or payee, if money moves. */
  payee?: string;
  /** USDC micro-units (or tinybars for hbar), decimal string. */
  amount?: string;
  asset?: string;
  kind?: GuardKind;
  /** Free-form, JSON only. */
  params?: Record<string, unknown>;
};
export type GuardKind = "payment" | "transfer" | "ens" | "bloxchain" | "hcs";
export type Verdict = { allowed: boolean; rule: string; detail?: string };

export type AgentState = {
  agent: AgentName;
  runId: string;
  trigger: string;
  event: Record<string, unknown>;
  memory: { recentScores: { decisionId: string; score: number; note: string | null }[]; lastRuns: { trigger: string; status: string; at: string }[] };
  observation: Record<string, unknown>;
  proposal: Proposal | null;
  verdict: Verdict | null;
  approval: { by: string; at: string } | null;
  result: unknown;
  spend: string; // USDC micro, summed by the nodes
  log: string[];
};

export type NodeName = "observe" | "reason" | "policy_gate" | "act" | "record";
export const NODES: NodeName[] = ["observe", "reason", "policy_gate", "act", "record"];

export type NodeCtx = { db: Db; runId: string; agent: AgentName };
export type StateUpdate = Partial<Omit<AgentState, "log">> & { log?: string[] };

/** One agent = five small functions. makeAgentGraph() wires them; lane C copies this shape for the CFO. */
export type AgentSpec = {
  agent: AgentName;
  observe(ctx: NodeCtx, s: AgentState): Promise<StateUpdate>;
  /** Decide what to do (LLM optional). Return proposal null for "nothing to do". Report inference spend. */
  reason(ctx: NodeCtx, s: AgentState): Promise<StateUpdate>;
  /** Only runs when the gate allowed the proposal. */
  act(ctx: NodeCtx, s: AgentState): Promise<StateUpdate>;
  /** A vault-sized action pauses with interrupt() until a human signature arrives (PE.5). */
  approval?: {
    required(p: Proposal): boolean;
    /** Verify the resume payload (e.g. the phone signature). Never trust it blindly. */
    verify(payload: unknown, p: Proposal): boolean | Promise<boolean>;
  };
};
