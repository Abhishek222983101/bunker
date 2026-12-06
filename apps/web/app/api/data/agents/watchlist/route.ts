// Free status for a Watchlist subscriber: GET ?account=0.0.N → active window and the alerts pushed so far (also on the HCS threat topic).
import { connection, type NextRequest } from "next/server";
import { and, desc, eq, gt } from "drizzle-orm";
import { db, kv, watchlist } from "@bunker/db";
import { json, problem } from "@/lib/server/http";

export async function GET(req: NextRequest) {
  await connection();
  const account = req.nextUrl.searchParams.get("account") ?? "";
  if (!/^0\.0\.\d{1,12}$/.test(account)) return problem(400, "bad_account", "account must look like 0.0.N");
  const [[row], [alerts]] = await Promise.all([
    db().select().from(watchlist).where(and(eq(watchlist.account, account), gt(watchlist.expiresAt, new Date()))).orderBy(desc(watchlist.expiresAt)).limit(1),
    db().select().from(kv).where(eq(kv.key, `watchlist.alerts.${account}`)),
  ]);
  return json({ account, watching: !!row, expires_at: row?.expiresAt ?? null, last_grade: row?.lastGrade ?? null, alerts: (alerts?.value as { alerts?: unknown[] } | undefined)?.alerts ?? [] }, { cache: 3 });
}
