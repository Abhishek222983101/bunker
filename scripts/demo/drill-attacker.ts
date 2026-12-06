// P8.3: the DRILL attacker bot. Five attempts, every one expected to fail, each with its evidence. Labelled drill everywhere.
// Usage: drill-attacker.ts --all [--vault bunker|client]      or      drill-attacker.ts a,c,e
//  a  retired desk key -> INVALID_SIGNATURE (precheck)      b  ScheduleCreate vault -> attacker: pending, never executes
//  c  agent approves its own withdrawal -> NoPermission     d  non-whitelisted token -> TargetNotWhitelisted
//  e  ENS setAddress with the watch key -> EACUnauthorizedAccountRoles
import "../lib/env.ts";
import { attackA, attackB, attackCD, attackE } from "./drill-lib.ts";
import type { AttackerRow } from "../../packages/agents/src/guard/drill-state.ts";

const a = process.argv.slice(2);
const only = (a.find((x) => /^[a-e,]+$/.test(x)) ?? "").split(",").filter(Boolean);
const want = (id: string) => a.includes("--all") || only.includes(id);
const vi = a.indexOf("--vault");
const vault = (vi >= 0 ? a[vi + 1] : "bunker") as "bunker" | "client";
console.log("DRILL ATTACKER BOT (labelled drill): every attempt below should be rejected");
const rows: AttackerRow[] = [];
const safe = <T,>(p: Promise<T>, id: string) => p.catch((e) => { console.log(`  [${id}] ERROR ${e instanceof Error ? e.message : e}`); });
const jobs = [
  want("a") ? safe(attackA(null).then((r) => rows.push(r)), "a") : null,
  want("b") ? safe(attackB(null).then((r) => rows.push(r)), "b") : null,
  want("c") || want("d") ? safe(attackCD(null, vault).then((r) => rows.push(...r)), "c/d") : null,
  want("e") ? safe(attackE(null).then((r) => rows.push(r)), "e") : null,
].filter(Boolean);
await Promise.all(jobs);
const rejected = rows.filter((r) => r.result === "rejected").length;
const expected = a.includes("--all") ? 5 : rows.length;
console.log(`\n${rejected}/${expected} rejected`);
process.exit(rejected === expected ? 0 : 1);
