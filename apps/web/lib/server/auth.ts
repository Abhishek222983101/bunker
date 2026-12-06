import { timingSafeEqual, createHash } from "node:crypto";
const h = (s: string) => createHash("sha256").update(s).digest();
/** Constant-time bearer check against an env secret. A missing secret always fails closed. */
export function bearer(req: Request, envName: "CRON_SECRET" | "OPERATOR_TOKEN"): boolean {
  const secret = process.env[envName];
  const got = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  return !!secret && !!got && timingSafeEqual(h(got), h(secret));
}
