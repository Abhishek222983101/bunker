// Paid Watchlist ($0.05 per account per 24 h): the watch agent re-checks the account on every run and pushes an alert over
// HCS (threat topic) when its exposure grade or the threat level changes. POST {"account":"0.0.N"} (or GET ?account=).
// Paying again for the same account from the same payer adds 24 h. No webhooks: alerts are HCS messages plus
// GET /api/data/agents/watchlist?account=… (no arbitrary URLs, so no SSRF path).
import type { NextRequest } from "next/server";
import { market, recordPayment } from "@bunker/agents";
import { runCheck, NotFound } from "@bunker/agents/check";
import { db } from "@bunker/db";
import { PRICES } from "@bunker/hedera/constants";
import { readRegistry } from "@bunker/hedera/registry";
import { paidRoute, badRequest } from "@/lib/server/x402";

type Body = { account: string; watching_until: string; grade: string; headline: string; alerts: { hcs_topic: string | null; status_url: string; first_alert: string } };

async function input(req: NextRequest): Promise<{ account: string } | Response> {
  let account = req.nextUrl.searchParams.get("account") ?? "";
  if (!account && req.method === "POST") account = String(((await req.clone().json().catch(() => ({}))) as { account?: unknown }).account ?? "");
  account = account.trim();
  if (!/^0\.0\.\d{1,12}$/.test(account)) return badRequest("bad_account", "account must be a Hedera account id like 0.0.429274");
  return { account };
}

const paid = paidRoute<{ account: string }, Body>({
  path: "/api/x402/watch",
  price: PRICES.watch,
  priceId: "watch",
  description: "Bunker Watchlist: $0.05 per Hedera account per 24 h. The watch agent re-checks the account's key control and quantum exposure on every run and pushes an alert over Hedera HCS when its grade or the post-quantum threat level changes.",
  tags: ["monitoring", "alerts", "post-quantum", "hedera", "watchlist"],
  discovery: {
    input: { account: "0.0.429274" },
    inputSchema: { type: "object", properties: { account: { type: "string", pattern: "^0\\.0\\.\\d{1,12}$", description: "Hedera account id to monitor for 24 h" } }, required: ["account"] },
    output: { example: { account: "0.0.429274", watching_until: "2026-12-07T10:00:00Z", grade: "F", headline: "One ED25519 key can mint or burn supply", alerts: { hcs_topic: "0.0.11757064", status_url: "https://…/api/data/agents/watchlist?account=0.0.429274", first_alert: "within 5 minutes" } } },
  },
  prepare: input,
  async work({ account }) {
    try {
      const rep = await runCheck(account);
      const reg = await readRegistry(db());
      return { body: { account, watching_until: new Date(Date.now() + market.WATCH_TTL_MS).toISOString(), grade: rep.grade, headline: rep.headline, alerts: { hcs_topic: reg.topics.threat?.id ?? null, status_url: `${process.env.APP_URL ?? ""}/api/data/agents/watchlist?account=${account}`, first_alert: "within 5 minutes (baseline), then on every grade or threat-level change" } } };
    } catch (e) {
      if (e instanceof NotFound) return { status: 404, body: { error: { code: "not_found", detail: e.message } } as never };
      throw e;
    }
  },
  async record({ input: { account }, settlement }) {
    await recordPayment({ route: "watch", ...settlement });
    await market.addToWatchlist(db(), { account, payer: settlement.payer });
  },
});
export const GET = paid;
export const POST = paid;
