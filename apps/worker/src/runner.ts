// Routes events and timers to agent graphs. One run per agent at a time; a trigger that arrives meanwhile is coalesced.
import { runAgent, type RunOutcome } from "@bunker/agents/runtime";
import type { AgentName } from "@bunker/hedera";
import type { WorkerEvent } from "./events.ts";

export class Runner {
  private busy = new Set<AgentName>();
  private queued = new Map<AgentName, { trigger: string; events: unknown[] }>();
  counts: Record<string, { runs: number; failed: number; last?: string }> = {};

  async wake(agent: AgentName, trigger: string, events: unknown[] = []): Promise<RunOutcome | null> {
    if (this.busy.has(agent)) {
      const q = this.queued.get(agent);
      this.queued.set(agent, { trigger, events: [...(q?.events ?? []), ...events] });
      return null;
    }
    this.busy.add(agent);
    try {
      const out = await runAgent(agent, trigger, { events });
      const c = (this.counts[agent] ??= { runs: 0, failed: 0 });
      c.runs++; if (out.status === "failed") c.failed++; c.last = new Date().toISOString();
      console.log(`[worker] ${agent} ${trigger} → ${out.status} (${out.runId})`);
      return out;
    } finally {
      this.busy.delete(agent);
      const q = this.queued.get(agent);
      if (q) { this.queued.delete(agent); void this.wake(agent, q.trigger, q.events); }
    }
  }

  /** Event → agent: payments wake the desk, ceremony messages the guard, threat/decision messages the CFO. */
  route(events: WorkerEvent[]) {
    const pay = events.filter((e) => e.kind === "payment");
    if (pay.length) void this.wake("desk", "payment", pay);
    const cer = events.filter((e) => e.topic === "ceremony");
    if (cer.length) void this.wake("guard", "hcs:ceremony", cer);
    const thr = events.filter((e) => e.topic === "threat" || e.topic === "decisions");
    if (thr.length) void this.wake("cfo", "hcs:threat", thr);
  }
}
