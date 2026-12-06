// Shared by the owner-run ENS scripts. Reads the owner key INSIDE the process only; never prints it.
import { existsSync, readFileSync } from "node:fs";
import { privateKeyToAccount } from "../../packages/ens/src/index.ts";
import { need } from "../lib/env.ts";

export function ownerAccount() {
  const configured = need("OWNER_KEY_FILE");
  // The owner's file name ends in a space; tolerate a path written without it.
  const path = existsSync(configured) ? configured : `${configured} `;
  const raw = readFileSync(path, "utf8").trim();
  return privateKeyToAccount((raw.startsWith("0x") ? raw : `0x${raw}`) as `0x${string}`);
}
