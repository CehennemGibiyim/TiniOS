/* TınıOS servis işçisi: sayfa gezintileri her zaman ağdan (güncel sürüm),
 * statik varlıklar (JS/CSS/görsel/ses) önce önbellekten sunulur.
 * Yeni dağıtımda HTML yeni karmalı dosya adlarını gösterdiği için takılma olmaz;
 * eski önbellekler activate adımında silinir. */
const CACHE = "tinios-v1";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== location.origin) return;
  // API uçları (sunuculu sürümde) asla önbelleklenmez.
  if (url.pathname.includes("/api/")) return;

  if (event.request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(event.request);
          const cache = await caches.open(CACHE);
          cache.put(event.request, res.clone());
          return res;
        } catch {
          const cache = await caches.open(CACHE);
          return (await cache.match(event.request)) || Response.error();
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(event.request);
      if (hit) return hit;
      const res = await fetch(event.request);
      if (res.ok) cache.put(event.request, res.clone());
      return res;
    })(),
  );
});
