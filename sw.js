// v3 : le nom du cache change -> l'ancien est supprimé au prochain lancement.
// index.html et programme.json passent en "réseau d'abord" : on voit toujours
// la dernière version publiée, et le cache ne sert plus que hors connexion.
const CACHE = "programme-v3";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))));
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const u = new URL(e.request.url);
  const toujoursFrais = e.request.mode === "navigate"
    || u.pathname.endsWith("programme.json")
    || u.pathname.endsWith("index.html")
    || u.pathname.endsWith("/");

  if (toujoursFrais) {
    e.respondWith(
      fetch(e.request).then(r => {
        if (r && r.ok && u.origin === location.origin) {
          const cp = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, cp)).catch(() => {});
        }
        return r;
      }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html")))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      if (u.origin === location.origin) {
        const cp = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, cp)).catch(() => {});
      }
      return res;
    }))
  );
});
