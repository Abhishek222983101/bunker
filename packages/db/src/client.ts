import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema.ts";

// Retry only when the TCP/TLS connect fails (the query never reached the server), never on a server answer.
const isConnectFailure = (e: unknown) => {
  const c = (e as { cause?: { code?: string; errors?: { code?: string }[] } })?.cause;
  const codes = [c?.code, ...(c?.errors ?? []).map((x) => x.code)];
  return e instanceof TypeError && codes.some((k) => k === "ETIMEDOUT" || k === "ECONNREFUSED" || k === "ENETUNREACH" || k === "ECONNRESET" || k === "UND_ERR_CONNECT_TIMEOUT");
};
neonConfig.fetchFunction = async (input: string | URL | Request, init?: RequestInit) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetch(input, init);
    } catch (e) {
      if (attempt >= 3 || !isConnectFailure(e)) throw e;
      await new Promise((r) => setTimeout(r, 300 * attempt));
    }
  }
};

const cache = new Map<string, ReturnType<typeof make>>();
const make = (url: string) => drizzle(neon(url), { schema });

export function db(url = process.env.DATABASE_URL) {
  if (!url) throw new Error("DATABASE_URL is not set");
  let d = cache.get(url);
  if (!d) cache.set(url, (d = make(url)));
  return d;
}
export type Db = ReturnType<typeof db>;
