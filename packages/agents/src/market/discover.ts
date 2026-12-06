// Bazaar discovery (Blocky402). Everything in a listing is untrusted input: text is stripped and capped, and nothing in it
// can raise a limit, add a payee or change what we buy (the allow-list is human config in the guard).
import { BLOCKY402, USDC, X402_NETWORK } from "@bunker/hedera";

export type Listing = { resource: string; payTo: string; amount: bigint; description: string; method: string };

export const clean = (s: unknown, n = 300) => String(s ?? "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);

type RawItem = { resource?: string; description?: string; accepts?: { network?: string; asset?: string; amount?: string; payTo?: string }[]; extensions?: { bazaar?: { info?: { input?: { method?: string } } } } };

export function parseDiscovery(json: unknown): Listing[] {
  const items = ((json as { items?: RawItem[] })?.items ?? []).slice(0, 200);
  const out: Listing[] = [];
  for (const it of items) {
    const offer = it.accepts?.find((a) => a.network === X402_NETWORK && a.asset === USDC.id && /^\d{1,18}$/.test(a.amount ?? "") && /^0\.0\.\d+$/.test(a.payTo ?? ""));
    if (!offer || !it.resource || !/^https:\/\//.test(it.resource)) continue;
    out.push({ resource: it.resource.slice(0, 300), payTo: offer.payTo!, amount: BigInt(offer.amount!), description: clean(it.description), method: it.extensions?.bazaar?.info?.input?.method ?? "GET" });
  }
  return out;
}

export async function discover(limit = 100): Promise<Listing[]> {
  const base = (process.env.X402_FACILITATOR_URL || BLOCKY402.url).replace(/\/$/, "");
  const res = await fetch(`${base}/discovery/resources?limit=${limit}`, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`bazaar ${res.status}`);
  return parseDiscovery(await res.json());
}

/** A human-curated lead (kv `market.leads` = {urls: [...]}): an https resource we were told about. We probe it unpaid and read its 402. */
export async function probe(resource: string): Promise<Listing | null> {
  if (!/^https:\/\//.test(resource)) return null;
  const res = await fetch(resource, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(15_000) });
  const h = res.headers.get("payment-required");
  if (res.status !== 402 || !h) return null;
  try {
    const j = JSON.parse(Buffer.from(h, "base64").toString("utf8")) as { resource?: { description?: string }; accepts?: { network?: string; asset?: string; amount?: string; payTo?: string }[] };
    return parseDiscovery({ items: [{ resource, description: j.resource?.description, accepts: j.accepts }] })[0] ?? null;
  } catch { return null; }
}

export async function leads(db: import("@bunker/db").Db): Promise<Listing[]> {
  const { kv } = await import("@bunker/db");
  const { eq } = await import("drizzle-orm");
  const [row] = await db.select().from(kv).where(eq(kv.key, "market.leads"));
  const urls = ((row?.value as { urls?: string[] } | undefined)?.urls ?? []).slice(0, 10);
  const out: Listing[] = [];
  for (const u of urls) { try { const l = await probe(u); if (l) out.push(l); } catch { /* unreachable lead */ } }
  return out;
}
