// One multiplexed cursor over the mirror node (PE.2): every poll asks for everything newer than the cursor (minus a small
// overlap, deduplicated) across the desk account and our HCS topics, then backs off on errors. Events wake the owning agent.
import { eq } from "drizzle-orm";
import { db, kv } from "@bunker/db";
import { mirror, readRegistry, USDC } from "@bunker/hedera";

export type WorkerEvent = { id: string; ts: string; kind: "payment" | "hcs"; topic?: "threat" | "ceremony" | "decisions"; ref: string; detail: Record<string, unknown> };

const KEY = "worker.cursor";
const OVERLAP_S = 5;
const toNum = (ts: string) => Number(ts);
const fmt = (n: number) => n.toFixed(9);

type RawTx = { consensus_timestamp: string; transaction_id: string; result: string; name: string; transfers?: { account: string; amount: number }[]; token_transfers?: { account: string; token_id: string; amount: number }[] };
type RawMsg = { consensus_timestamp: string; sequence_number: number; message: string };

export class EventPoller {
  cursor = "";
  delayMs = 3000;
  errors = 0;
  private seen = new Set<string>();
  private desk = ""; private topics: Partial<Record<"threat" | "ceremony" | "decisions", string>> = {};

  async init() {
    const reg = await readRegistry(db());
    this.desk = reg.accounts.desk?.id ?? "";
    this.topics = { threat: reg.topics.threat?.id, ceremony: reg.topics.ceremony?.id, decisions: reg.topics.decisions?.id };
    const [row] = await db().select().from(kv).where(eq(kv.key, KEY));
    this.cursor = (row?.value as { ts?: string } | undefined)?.ts ?? fmt(Math.floor(Date.now() / 1000));
  }

  /** One poll. Throws on a failed source; the caller applies backoff. */
  async poll(): Promise<WorkerEvent[]> {
    const since = fmt(Math.max(0, toNum(this.cursor) - OVERLAP_S));
    const m = mirror();
    const jobs: Promise<WorkerEvent[]>[] = [];
    if (this.desk) {
      jobs.push(m.raw(`/transactions?account.id=${this.desk}&timestamp=gt:${since}&order=asc&limit=25`).then((j) =>
        ((j as { transactions?: RawTx[] } | null)?.transactions ?? [])
          .filter((t) => t.result === "SUCCESS" && (t.transfers?.some((x) => x.account === this.desk && x.amount > 0 && t.name === "CRYPTOTRANSFER") || t.token_transfers?.some((x) => x.account === this.desk && x.token_id === USDC.id && x.amount > 0)))
          .map((t): WorkerEvent => ({ id: `tx:${t.transaction_id}`, ts: t.consensus_timestamp, kind: "payment", ref: t.transaction_id, detail: { tx: t.transaction_id } }))));
    }
    for (const [name, id] of Object.entries(this.topics) as ["threat" | "ceremony" | "decisions", string | undefined][]) {
      if (!id) continue;
      jobs.push(m.raw(`/topics/${id}/messages?timestamp=gt:${since}&order=asc&limit=25`).then((j) =>
        ((j as { messages?: RawMsg[] } | null)?.messages ?? []).map((x): WorkerEvent => ({ id: `msg:${id}:${x.sequence_number}`, ts: x.consensus_timestamp, kind: "hcs", topic: name, ref: `${id}/${x.sequence_number}`, detail: { seq: x.sequence_number } }))));
    }
    const all = (await Promise.all(jobs)).flat().sort((a, b) => toNum(a.ts) - toNum(b.ts));
    const fresh = all.filter((e) => !this.seen.has(e.id));
    for (const e of fresh) this.seen.add(e.id);
    if (this.seen.size > 2000) this.seen = new Set([...this.seen].slice(-1000));
    const max = all.at(-1)?.ts;
    if (max && toNum(max) > toNum(this.cursor)) {
      this.cursor = max;
      await db().insert(kv).values({ key: KEY, value: { ts: max } }).onConflictDoUpdate({ target: kv.key, set: { value: { ts: max } } });
    }
    return fresh;
  }

  ok() { this.errors = 0; this.delayMs = 3000; }
  fail() { this.errors++; this.delayMs = Math.min(30_000, 3000 * 2 ** Math.min(this.errors, 4)); }
}
