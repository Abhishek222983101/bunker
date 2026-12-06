// Writes fresh random secrets straight into .env. Prints names only, never values.
// Existing non-empty values are kept, so re-running is safe.
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, existsSync, chmodSync } from "node:fs";

const NAMES = ["KEY_ENCRYPTION_KEY", "CRON_SECRET", "OPERATOR_TOKEN"] as const;
const path = new URL("../../.env", import.meta.url);
if (!existsSync(path)) throw new Error(".env missing: copy .env.example first");

const lines = readFileSync(path, "utf8").split("\n");
const set: string[] = [];
for (const name of NAMES) {
  const i = lines.findIndex((l) => l.startsWith(`${name}=`));
  const current = i >= 0 ? lines[i]!.slice(name.length + 1).trim() : "";
  if (current) continue;
  const value = randomBytes(32).toString("base64");
  if (i >= 0) lines[i] = `${name}=${value}`;
  else lines.push(`${name}=${value}`);
  set.push(name);
}
writeFileSync(path, lines.join("\n"), { mode: 0o600 });
chmodSync(path, 0o600);
console.log(set.length ? `set: ${set.join(", ")}` : "nothing to set (all present)");
