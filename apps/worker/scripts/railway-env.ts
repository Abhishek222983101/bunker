// Pushes the worker's env to the linked Railway service. Names come from .env.example, values from the loaded .env.
// Prints names only, never values. Local-only names (key-file paths, owner phone, direct DB URL) are excluded.
import "../../../scripts/lib/env.ts";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const LOCAL_ONLY = new Set(["OWNER_KEY_FILE", "SEED_SOURCE_ENV_FILE", "OWNER_PHONE", "TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_FROM", "DATABASE_URL_DIRECT", "CRON_SECRET", "OPERATOR_TOKEN", "SEPOLIA_RPC_URL", "BASE_SEPOLIA_RPC_URL"]);
const names = readFileSync(new URL("../../../.env.example", import.meta.url), "utf8").split("\n").map((l) => /^([A-Z0-9_]+)=/.exec(l)?.[1]).filter((n): n is string => !!n);
const pushed: string[] = [], skipped: string[] = [];
const args = ["variables", "--skip-deploys"];
for (const n of names) {
  const v = process.env[n];
  if (LOCAL_ONLY.has(n) || !v) { skipped.push(n); continue; }
  args.push("--set", `${n}=${v}`);
  pushed.push(n);
}
try { execFileSync("railway", args, { stdio: ["ignore", "ignore", "pipe"] }); }
catch { console.error("railway variables failed (message withheld: it would contain the values). Is a service linked? Run: railway add --service bunker-worker"); process.exit(1); }
console.log(`pushed: ${pushed.join(", ")}\nskipped (local-only or empty): ${skipped.join(", ")}`);
