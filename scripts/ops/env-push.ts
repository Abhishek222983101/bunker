// Pushes .env values to the linked Vercel project (production) through stdin.
// Prints names only. Local-only names (key file paths, owner phone) are never pushed.
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const LOCAL_ONLY = new Set(["OWNER_KEY_FILE", "SEED_SOURCE_ENV_FILE", "OWNER_PHONE", "TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_FROM", "DATABASE_URL_DIRECT"]);
const only = process.argv.slice(2); // optional: push just these names
const env = new Map<string, string>();
for (const line of readFileSync(new URL("../../.env", import.meta.url), "utf8").split("\n")) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line);
  if (!m) continue;
  const v = m[2]!.trim().replace(/^"(.*)"$/, "$1");
  if (v) env.set(m[1]!, v);
}
const pushed: string[] = [], failed: string[] = [];
for (const [name, value] of env) {
  if (LOCAL_ONLY.has(name) || (only.length && !only.includes(name))) continue;
  const r = spawnSync("vercel", ["env", "add", name, "production", "--force", "--sensitive"], {
    input: value, stdio: ["pipe", "ignore", "ignore"],
  });
  (r.status === 0 ? pushed : failed).push(name);
}
console.log(`pushed: ${pushed.join(", ") || "none"}`);
if (failed.length) { console.log(`failed: ${failed.join(", ")}`); process.exit(1); }
