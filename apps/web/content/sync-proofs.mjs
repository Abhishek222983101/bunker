// Copies docs/06-proofs/proofs.json into the app bundle (the app deploys without the docs/ folder).
// Run from anywhere: node apps/web/content/sync-proofs.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "../../../docs/06-proofs/proofs.json");
const rows = JSON.parse(readFileSync(src, "utf8")).map(({ id, title, url, chain, status, note, links }) => ({ id, title, url, chain, status, note, links }));
writeFileSync(join(here, "proofs.json"), JSON.stringify(rows));
console.log(`synced ${rows.length} rows, ${rows.filter((r) => r.status === "done").length} done`);
