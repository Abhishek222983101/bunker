// Writes apps/web/public/key-precache.json: every asset the /key route needs offline.
// Run after `next build` (pnpm tsx scripts/ops/key-precache.ts). Reads the .next build output only.
import { readFileSync, readdirSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const web = resolve(import.meta.dirname, "../../apps/web");
const next = join(web, ".next");
if (!existsSync(join(next, "static"))) {
  console.error("No .next build found. Run `pnpm --filter @bunker/web build` first.");
  process.exit(1);
}

const urls = new Set<string>(["/key", "/key.webmanifest", "/key-icon.svg", "/key-icon-192.png", "/key-icon-512.png"]);
const addStatic = (p: string) => urls.add("/_next/" + p.replace(/^\/?(_next\/)?/, "").replace(/^\//, ""));
const REF = /static\/(?:chunks|css|media)\/[\w.~%-]+\.(?:js|css|woff2?|wasm)/g;

// 1. Everything mentioned by the route's HTML / RSC payload and client-reference manifest.
const sources: string[] = [];
for (const f of ["server/app/key.html", "server/app/key.rsc", "server/app/key/page_client-reference-manifest.js"]) {
  const p = join(next, f);
  if (existsSync(p)) sources.push(readFileSync(p, "utf8"));
}
// 2. Root main files from the build manifest (framework, polyfills).
const bm = join(next, "build-manifest.json");
if (existsSync(bm)) {
  const m = JSON.parse(readFileSync(bm, "utf8"));
  for (const f of [...(m.rootMainFiles ?? []), ...(m.polyfillFiles ?? [])]) addStatic(f);
}
for (const s of sources) for (const m of s.matchAll(REF)) addStatic(m[0]);

// 3. Transitive: chunks refer to other chunks (the Web Worker, the lazy PQ code, fonts in CSS).
const queue = [...urls].filter((u) => u.startsWith("/_next/static/"));
const seen = new Set(queue);
while (queue.length) {
  const u = queue.pop()!;
  const file = join(next, u.replace("/_next/", ""));
  if (!existsSync(file) || !/\.(js|css)$/.test(file)) continue;
  const txt = readFileSync(file, "utf8");
  for (const m of txt.matchAll(REF)) {
    const n = "/_next/" + m[0];
    if (!seen.has(n) && existsSync(join(next, m[0]))) { seen.add(n); urls.add(n); queue.push(n); }
  }
  // fonts referenced from css as ../media/x.woff2
  for (const m of txt.matchAll(/\.\.\/media\/([\w.~%-]+\.woff2?)/g)) {
    const n = `/_next/static/media/${m[1]}`;
    if (!seen.has(n)) { seen.add(n); urls.add(n); }
  }
}

const list = [...urls].filter((u) => !u.startsWith("/_next/") || existsSync(join(next, u.replace("/_next/", "")))).sort();
const bytes = list.filter((u) => u.startsWith("/_next/")).reduce((n, u) => n + statSync(join(next, u.replace("/_next/", ""))).size, 0);
writeFileSync(join(web, "public/key-precache.json"), JSON.stringify({ built: new Date().toISOString(), urls: list }, null, 1) + "\n");
console.log(`key-precache: ${list.length} urls, ${(bytes / 1024).toFixed(0)} KB of /_next assets -> apps/web/public/key-precache.json`);
