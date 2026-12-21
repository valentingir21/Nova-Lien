/*
 * Service worker NOVA LIEN (espace privé).
 * Volontairement minimal : AUCUNE donnée privée n'est mise en cache.
 * Seule la page hors ligne et ses éléments statiques le sont.
 * Il reçoit aussi les notifications push (rappels d'entraînement).
 */
const CACHE = "nl-offline-v3";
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
  if (!url.pathname.startsWith("/espace-client") && !url.pathname.startsWith("/admin")) return;
  event.respondWith(fetch(req).catch(() => caches.match(OFFLINE)));
});

// Notifications push : le contenu ne contient jamais de donnée sensible (titre, phrase, lien).
self.addEventListener("push", (event) => {
  let data = { title: "NOVA LIEN", body: "Un petit moment d'entraînement ?", url: "/espace-client/exercices", tag: "rappel" };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    /* charge utile illisible : message par défaut */
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: data.tag,
      data: { url: data.url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "/espace-client/exercices";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (new URL(c.url).origin === self.location.origin && "focus" in c) {
          c.navigate(target);
          return c.focus();
        }
      }
      return self.clients.openWindow(target);
    }),
  );
});
