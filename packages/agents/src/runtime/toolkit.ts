// Hedera Agent Kit v4 toolkit per agent with only that agent's plugins + the Bunker policies (PE.3).
import { AgentMode } from "@hashgraph/hedera-agent-kit";
import {
  coreAccountPlugin, coreAccountQueryPlugin, coreConsensusPlugin, coreConsensusQueryPlugin, coreTokenQueryPlugin, coreTransactionQueryPlugin, coreMiscQueriesPlugin,
} from "@hashgraph/hedera-agent-kit/plugins";
import { RejectToolPolicy } from "@hashgraph/hedera-agent-kit/policies";
import { HederaLangchainToolkit } from "@hashgraph/hedera-agent-kit-langchain";
import type { Client } from "@hiero-ledger/sdk";
import type { Db } from "@bunker/db";
import type { AgentName } from "@bunker/hedera";
import { CommittedDestinationPolicy, NEVER_TOOLS } from "./kit-policy.ts";
import { loadPolicy, logRefusal } from "./policy.ts";

const QUERIES = [coreAccountQueryPlugin, coreTokenQueryPlugin, coreConsensusQueryPlugin, coreTransactionQueryPlugin, coreMiscQueriesPlugin];
/** Plugins per agent. Guard has no write tools at all (deterministic, no LLM). */
export const PLUGINS: Record<AgentName, unknown[]> = {
  desk: [...QUERIES, coreConsensusPlugin],
  watch: [...QUERIES, coreConsensusPlugin],
  cfo: [...QUERIES, coreConsensusPlugin, coreAccountPlugin], // transfer_hbar lives in the account plugin; NEVER_TOOLS rejects the dangerous ones
  guard: [...QUERIES],
};
export const CAPS = { capTinybar: 5n * 10n ** 8n, capToken: 1_000_000n }; // 5 HBAR / 1 USDC per transfer, below any committed schedule

export async function makeAgentToolkit(agent: AgentName, client: Client, db: Db, over: { allowed?: ReadonlySet<string> } = {}) {
  const p = await loadPolicy(agent, db);
  const allowed = over.allowed ?? new Set<string>([...p.exits, ...Object.keys(p.payees)]);
  const policy = new CommittedDestinationPolicy({
    allowed, ...CAPS,
    onRefuse: (rule, detail, tool) => logRefusal(db, { agent, kind: "transfer", tool, purpose: "kit" }, rule, detail),
  });
  return new HederaLangchainToolkit({
    client,
    configuration: { plugins: PLUGINS[agent] as never, context: { mode: AgentMode.AUTONOMOUS, hooks: [new RejectToolPolicy(NEVER_TOOLS), policy] } },
  });
}
