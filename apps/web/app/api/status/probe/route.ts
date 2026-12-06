// Server-side reachability probes for /status (the browser cannot call these hosts: CORS). Public endpoints only, no keys.
import { connection } from "next/server";
import { json } from "@/lib/server/http";

async function probe(name: string, url: string, check?: (j: unknown) => boolean) {
  const t0 = Date.now();
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(9000), headers: { accept: "application/json" } });
    let ok = r.ok;
    if (ok && check) ok = check(await r.json().catch(() => null));
    return { name, url, ok, ms: Date.now() - t0, status: r.status };
  } catch {
    return { name, url, ok: false, ms: Date.now() - t0, status: 0 };
  }
}

export async function GET() {
  await connection();
  const checks = await Promise.all([
    probe("Railway worker", "https://bunker-worker-production.up.railway.app/healthz", (j) => !!(j as { ok?: boolean })?.ok),
    probe("Hedera mirror node", "https://testnet.mirrornode.hedera.com/api/v1/blocks?limit=1&order=desc"),
    probe("x402 facilitator (Blocky402)", "https://api.testnet.blocky402.com/supported"),
  ]);
  return json({ as_of: new Date().toISOString(), checks }, { cache: 10 });
}
