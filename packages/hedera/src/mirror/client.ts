// Typed mirror-node client: zod-validated, paging via links.next, bounded backoff on 429/5xx (250 ms → 4 s, 5 tries).
import type { z } from "zod";
import { MIRROR_URL } from "../constants.ts";
import * as S from "./schemas.ts";

export class MirrorError extends Error {
  constructor(message: string, readonly status: number, readonly url: string) { super(message); }
}

export type MirrorOptions = { baseUrl?: string; fetch?: typeof fetch; maxTries?: number; sleep?: (ms: number) => Promise<void> };

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export class Mirror {
  readonly base: string;
  private readonly f: typeof fetch;
  private readonly maxTries: number;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(opts: MirrorOptions = {}) {
    this.base = (opts.baseUrl ?? process.env.MIRROR_URL ?? MIRROR_URL).replace(/\/api\/v1\/?$/, "").replace(/\/$/, "");
    this.f = opts.fetch ?? fetch;
    this.maxTries = opts.maxTries ?? 5;
    this.sleep = opts.sleep ?? defaultSleep;
  }

  /** GET a mirror path ("/api/v1/..." or a links.next value). Returns null on 404. */
  async raw(path: string): Promise<unknown | null> {
    const url = path.startsWith("http") ? path : `${this.base}${path.startsWith("/api/v1") ? "" : "/api/v1"}${path}`;
    let delay = 250;
    for (let attempt = 1; ; attempt++) {
      const res = await this.f(url, { headers: { accept: "application/json" } });
      if (res.ok) return res.json();
      if (res.status === 404) return null;
      const retryable = res.status === 429 || res.status >= 500;
      if (!retryable || attempt >= this.maxTries) throw new MirrorError(`mirror ${res.status} for ${url}`, res.status, url);
      await this.sleep(delay);
      delay = Math.min(delay * 2, 4000);
    }
  }

  async get<T extends z.ZodTypeAny>(path: string, schema: T): Promise<z.infer<T> | null> {
    const json = await this.raw(path);
    return json === null ? null : schema.parse(json);
  }

  /** Follow links.next until `max` items or the end. */
  async *pages<T extends z.ZodTypeAny, K extends string>(path: string, schema: T, key: K, max = 10_000): AsyncGenerator<unknown> {
    let next: string | null | undefined = path;
    let count = 0;
    while (next && count < max) {
      const page = (await this.get(next, schema)) as Record<string, unknown> & { links?: { next?: string | null } } | null;
      if (!page) return;
      for (const item of (page[key] as unknown[]) ?? []) {
        if (count++ >= max) return;
        yield item;
      }
      next = page.links?.next ?? null;
    }
  }

  account = (idOrAlias: string) => this.get(`/accounts/${idOrAlias}`, S.Account);
  token = (id: string) => this.get(`/tokens/${id}`, S.Token);
  topic = (id: string) => this.get(`/topics/${id}`, S.Topic);
  schedule = (id: string) => this.get(`/schedules/${id}`, S.Schedule);
  transaction = async (txId: string) => {
    const page = await this.get(`/transactions/${toMirrorTxId(txId)}`, S.TransactionsPage);
    return page?.transactions ?? [];
  };

  async *transactions(accountId: string, opts: { after?: string; order?: "asc" | "desc"; max?: number } = {}) {
    const q = new URLSearchParams({ "account.id": accountId, order: opts.order ?? "asc", limit: "100" });
    if (opts.after) q.set("timestamp", `gt:${opts.after}`);
    for await (const t of this.pages(`/transactions?${q}`, S.TransactionsPage, "transactions", opts.max)) yield t as S.Transaction;
  }

  async *topicMessages(topicId: string, opts: { afterSeq?: number; order?: "asc" | "desc"; max?: number } = {}) {
    const q = new URLSearchParams({ order: opts.order ?? "asc", limit: "100" });
    if (opts.afterSeq !== undefined) q.set("sequencenumber", `gt:${opts.afterSeq}`);
    for await (const m of this.pages(`/topics/${topicId}/messages?${q}`, S.TopicMessagesPage, "messages", opts.max)) yield m as S.TopicMessage;
  }

  async latestTopicSeq(topicId: string): Promise<number> {
    const page = await this.get(`/topics/${topicId}/messages?order=desc&limit=1`, S.TopicMessagesPage);
    return page?.messages[0]?.sequence_number ?? 0;
  }

  /** Waits until the mirror has the transaction (consensus lag is a few seconds). */
  async waitForTransaction(txId: string, timeoutMs = 20_000) {
    const until = Date.now() + timeoutMs;
    while (Date.now() < until) {
      const txs = await this.transaction(txId);
      if (txs.length) return txs;
      await this.sleep(1000);
    }
    throw new Error(`mirror did not show ${txId} within ${timeoutMs} ms`);
  }
}

/** SDK form "0.0.123@1700000000.123456789" → mirror form "0.0.123-1700000000-123456789". */
export function toMirrorTxId(txId: string): string {
  const m = /^(\d+\.\d+\.\d+)@(\d+)\.(\d+)$/.exec(txId);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : txId;
}

export const tokenBalance = (acct: S.Account, tokenId: string): bigint =>
  BigInt(acct.balance.tokens.find((t) => t.token_id === tokenId)?.balance ?? 0);

let shared: Mirror | undefined;
export const mirror = () => (shared ??= new Mirror());

/** USD per HBAR from the mirror node's current exchange rate (the network's own fee rate). */
export async function usdPerHbar(m: Mirror = mirror()): Promise<number> {
  const r = (await m.raw("/network/exchangerate")) as { current_rate?: { cent_equivalent: number; hbar_equivalent: number } } | null;
  return r?.current_rate ? r.current_rate.cent_equivalent / r.current_rate.hbar_equivalent / 100 : 0;
}
