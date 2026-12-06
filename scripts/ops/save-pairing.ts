// Saves the phone's pairing (public keys only) to the live app with the operator token from .env, which is never
// printed. Usage: click "Copy pairing" on /ceremony/scan-spike, then `pnpm pair:save` (reads the Wayland/X clipboard),
// or `pnpm pair:save path/to/pairing.json`.
import "../lib/env.ts";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { need } from "../lib/env.ts";

const arg = process.argv[2];
const raw = arg ? readFileSync(arg, "utf8") : (() => {
  for (const [cmd, args] of [["wl-paste", ["--no-newline"]], ["xclip", ["-o", "-selection", "clipboard"]]] as const) {
    try { return execFileSync(cmd, [...args], { encoding: "utf8" }); } catch { /* try the next one */ }
  }
  throw new Error("no clipboard tool (wl-paste / xclip); pass a file path instead");
})();
let body: unknown;
try { body = JSON.parse(raw); } catch { console.error("clipboard does not hold the pairing JSON: click 'Copy pairing' first"); process.exit(1); }
const url = `${process.env.APP_URL ?? "https://bunker-delta-two.vercel.app"}/api/ceremony/pair`;
const res = await fetch(url, { method: "POST", headers: { authorization: `Bearer ${need("OPERATOR_TOKEN")}`, "content-type": "application/json" }, body: JSON.stringify(body) });
const out = (await res.json()) as Record<string, unknown>;
console.log(res.ok ? `saved: reviewer ${out.evm_reviewer}, key ${out.key_id}` : `failed (${res.status}): ${JSON.stringify(out).slice(0, 300)}`);
