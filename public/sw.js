/*
 * Service worker NOVA LIEN (espace privé).
 * Volontairement minimal : AUCUNE donnée privée n'est mise en cache.
 * Seule la page hors ligne et ses éléments statiques le sont.
 */
const CACHE = "nl-offline-v1";
const OFFLINE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll([OFFLINE, "/icons/icon-192.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.mode !== "navigate") return;
  const url = new URL(req.url);
  if (!url.pathname.startsWith("/espace") && !url.pathname.startsWith("/admin")) return;
  event.respondWith(fetch(req).catch(() => caches.match(OFFLINE)));
});
