// Script env helpers. Loads the repo .env; writes PUBLIC ids back into it. Never prints values.
import { existsSync, readFileSync, writeFileSync, chmodSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const ENV_PATH = `${ROOT}.env`;

export function loadEnv() {
  if (existsSync(ENV_PATH)) process.loadEnvFile(ENV_PATH);
}
loadEnv();

/** Upserts NAME=value lines in .env (public ids only). */
export function setEnv(values: Record<string, string>) {
  const lines = existsSync(ENV_PATH) ? readFileSync(ENV_PATH, "utf8").split("\n") : [];
  for (const [k, v] of Object.entries(values)) {
    const i = lines.findIndex((l) => l.startsWith(`${k}=`));
    if (i >= 0) lines[i] = `${k}=${v}`;
    else lines.push(`${k}=${v}`);
    process.env[k] = v;
  }
  writeFileSync(ENV_PATH, lines.join("\n"), { mode: 0o600 });
  chmodSync(ENV_PATH, 0o600);
}

/** Reads one variable from an owner env file given by path, without exposing the rest. */
export function readFromEnvFile(pathVar: string, name: string): string {
  const path = process.env[pathVar];
  if (!path) throw new Error(`${pathVar} is not set`);
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m && m[1] === name) return m[2]!.trim().replace(/^["']|["']$/g, "");
  }
  throw new Error(`${name} not found in the file named by ${pathVar}`);
}

export const need = (name: string): string => {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
};
