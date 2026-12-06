// Threat feeds (P3.1). RSS/Atom + arXiv API + the Polymarket Gamma event. Conditional GETs (ETag /
// If-Modified-Since kept in kv) so a tick that finds nothing new costs almost nothing. All feed text is untrusted.
import { createHash } from "node:crypto";
import { XMLParser } from "fast-xml-parser";
import { eq, inArray } from "drizzle-orm";
import { kv, threatItems, type Db } from "@bunker/db";

export type FeedItem = { source: string; title: string; url: string; summary: string; publishedAt: Date | null; official: boolean };
export type Feed = { id: string; url: string; official: boolean; filter: boolean; kind: "rss" | "atom" };

/** Topic filter: only cryptography / quantum items go to the classifier (cost control). */
export const TOPIC = /post-quantum|quantum[- ](computer|computing|resistant|safe|attack|algorithm)|\bpqc\b|\bshor|grover|lattice|ml-kem|ml-dsa|slh-dsa|kyber|dilithium|sphincs|falcon|cryptograph|\brsa\b|rsa-?2048|\becdsa\b|elliptic|secp256k1|discrete log|factori[sz]|isogen|cnsa|harvest now/i;
/** Research feeds publish nothing but cryptography, so they need the narrower quantum/PQ/public-key filter. */
export const RESEARCH_TOPIC = /quantum|post-quantum|\bshor|grover|lattice|ml-kem|ml-dsa|slh-dsa|kyber|dilithium|sphincs|falcon|\brsa\b|\becdsa\b|elliptic|secp256k1|discrete log|factori[sz]|isogen/i;

export const FEEDS: Feed[] = [
  { id: "cisa", url: "https://www.cisa.gov/news.xml", official: true, filter: true, kind: "rss" },
  { id: "cisa-advisories", url: "https://www.cisa.gov/cybersecurity-advisories/all.xml", official: true, filter: true, kind: "rss" },
  { id: "nsa", url: "https://www.nsa.gov/DesktopModules/ArticleCS/RSS.ashx?ContentType=1&Site=920&max=20", official: true, filter: true, kind: "rss" },
  { id: "nist", url: "https://www.nist.gov/news-events/news/rss.xml", official: true, filter: true, kind: "rss" },
  { id: "iacr", url: "https://eprint.iacr.org/rss/rss.xml", official: false, filter: true, kind: "rss" },
  { id: "arxiv", url: "https://export.arxiv.org/api/query?search_query=cat:cs.CR+AND+(abs:quantum+OR+abs:lattice+OR+abs:ECDSA+OR+abs:Shor)&sortBy=submittedDate&sortOrder=descending&max_results=25", official: false, filter: false, kind: "atom" },
];
export const POLYMARKET = { slug: "quantum-breaks-bitcoin-by", url: "https://polymarket.com/event/quantum-breaks-bitcoin-by", api: "https://gamma-api.polymarket.com/events?slug=quantum-breaks-bitcoin-by" } as const;

const xml = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@", textNodeName: "#text", processEntities: true });
const str = (v: unknown): string => (typeof v === "string" ? v : v && typeof v === "object" && "#text" in v ? String((v as Record<string, unknown>)["#text"]) : v == null ? "" : String(v));
const clean = (s: string, n: number) => s.replace(/<[^>]*>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim().slice(0, n);
const date = (s: string) => { const d = new Date(s); return Number.isNaN(d.getTime()) ? null : d; };
const arr = <T,>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
export const urlHash = (u: string) => createHash("sha256").update(u.trim()).digest("hex").slice(0, 40);

export function parseFeed(f: Feed, body: string): FeedItem[] {
  const doc = xml.parse(body);
  const raw = f.kind === "atom" ? arr(doc?.feed?.entry) : arr(doc?.rss?.channel?.item ?? doc?.["rdf:RDF"]?.item);
  const items = raw.map((e: Record<string, unknown>): FeedItem => {
    const link = f.kind === "atom" ? str(arr(e.link as never).find((l: Record<string, string>) => l?.["@rel"] === "alternate")?.["@href"] ?? str(e.id)) : str(e.link) || str(e.guid);
    return {
      source: f.id, official: f.official,
      title: clean(str(e.title), 300),
      url: link.trim(),
      summary: clean(str(e.summary ?? e.description), 2000),
      publishedAt: date(str(e.published ?? e.updated ?? e.pubDate ?? e["dc:date"])),
    };
  }).filter((i) => i.title && /^https?:\/\//.test(i.url));
  const re = f.official ? TOPIC : RESEARCH_TOPIC;
  return f.filter ? items.filter((i) => re.test(`${i.title} ${i.summary}`)) : items;
}

type Cond = { etag?: string; lastModified?: string };
async function conditionalGet(db: Db, key: string, url: string, pending: Map<string, Cond>, conditional: boolean): Promise<string | null> {
  const [row] = await db.select().from(kv).where(eq(kv.key, key));
  const c = (row?.value ?? {}) as Cond;
  const headers: Record<string, string> = { "user-agent": "BunkerWatch/1.0 (+https://bunker-delta-two.vercel.app/llms.txt)", accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" };
  if (conditional && c.etag) headers["if-none-match"] = c.etag;
  if (conditional && c.lastModified) headers["if-modified-since"] = c.lastModified;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
  if (res.status === 304) return null;
  if (!res.ok) throw new Error(`${res.status}`);
  const next: Cond = { etag: res.headers.get("etag") ?? undefined, lastModified: res.headers.get("last-modified") ?? undefined };
  pending.set(key, next); // saved by commit() only after the items are stored, so a failed run never loses items
  return res.text();
}

export type FeedRun = { feed: string; status: "new" | "unchanged" | "error"; items: number; error?: string };

/** Fetches every feed; returns only items we have not stored before (dedupe on url_hash). */
export async function pollFeeds(db: Db, feeds: Feed[] = FEEDS, opts: { conditional?: boolean } = {}): Promise<{ fresh: FeedItem[]; runs: FeedRun[]; commit: () => Promise<void> }> {
  const runs: FeedRun[] = [];
  const pending = new Map<string, Cond>();
  const commit = async () => {
    for (const [key, value] of pending) await db.insert(kv).values({ key, value }).onConflictDoUpdate({ target: kv.key, set: { value } });
  };
  const all: FeedItem[] = [];
  await Promise.all(feeds.map(async (f) => {
    try {
      const body = await conditionalGet(db, `feed.cond.${f.id}`, f.url, pending, opts.conditional !== false);
      if (body === null) return void runs.push({ feed: f.id, status: "unchanged", items: 0 });
      const items = parseFeed(f, body);
      all.push(...items);
      runs.push({ feed: f.id, status: "new", items: items.length });
    } catch (e) {
      runs.push({ feed: f.id, status: "error", items: 0, error: (e as Error).message.slice(0, 80) });
    }
  }));
  if (!all.length) return { fresh: [], runs, commit };
  const hashes = all.map((i) => urlHash(i.url));
  const seen = new Set<string>();
  for (let i = 0; i < hashes.length; i += 300) {
    const rows = await db.select({ h: threatItems.urlHash }).from(threatItems).where(inArray(threatItems.urlHash, hashes.slice(i, i + 300)));
    rows.forEach((r) => seen.add(r.h));
  }
  const fresh = all.filter((i, k) => !seen.has(hashes[k]!) && !seen.has(`dup:${hashes[k]}`) && (seen.add(`dup:${hashes[k]}`), true));
  return { fresh, runs, commit };
}

export type Market = { slug: string; question: string; probability: number; url: string; asOf: Date };
/** Polymarket Gamma: the end-2027 "quantum breaks Bitcoin" market's Yes price. Returns null if unreachable. */
export async function pollMarket(): Promise<Market | null> {
  try {
    const res = await fetch(POLYMARKET.api, { signal: AbortSignal.timeout(10_000), headers: { accept: "application/json" } });
    if (!res.ok) return null;
    const [ev] = (await res.json()) as { markets?: { question?: string; outcomePrices?: string; endDate?: string; closed?: boolean }[] }[];
    const markets = (ev?.markets ?? []).filter((m) => !m.closed && m.outcomePrices);
    const latest = markets.sort((a, b) => Date.parse(b.endDate ?? "") - Date.parse(a.endDate ?? ""))[0];
    if (!latest) return null;
    const yes = Number(JSON.parse(latest.outcomePrices!)[0]);
    if (!Number.isFinite(yes) || yes < 0 || yes > 1) return null;
    return { slug: POLYMARKET.slug, question: latest.question ?? "Quantum breaks Bitcoin by end-2027?", probability: yes, url: POLYMARKET.url, asOf: new Date() };
  } catch {
    return null;
  }
}
