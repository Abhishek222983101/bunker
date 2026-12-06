// Bunker Key service worker: precaches the /key route so the app opens in airplane mode.
// The asset list is written by scripts/ops/key-precache.ts into /key-precache.json after `next build`.
const CACHE = "bunker-key-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      let urls = ["/key"];
      try {
        const res = await fetch("/key-precache.json", { cache: "no-store" });
        if (res.ok) urls = (await res.json()).urls;
      } catch {
        /* offline at install: fall back to runtime caching */
      }
      // Add one by one so a single missing file does not abort the whole install.
      await Promise.all(urls.map((u) => cache.add(u).catch(() => {})));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith("bunker-key-") && k !== CACHE) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const inScope = url.pathname === "/key" || url.pathname.startsWith("/key/");
  const asset = url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/key-");
  if (!inScope && !asset && url.pathname !== "/key.webmanifest") return;

  // Cache first, fill on a miss. Navigations fall back to the cached /key shell when offline.
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req, { ignoreSearch: req.mode === "navigate" });
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      } catch (e) {
        if (req.mode === "navigate") {
          const shell = await cache.match("/key");
          if (shell) return shell;
        }
        throw e;
      }
    })(),
  );
});
