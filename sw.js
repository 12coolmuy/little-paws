// Little Paws service worker: makes the hosted app installable and usable offline.
// Pages are fetched fresh when online (so updates arrive) and served from the cache when offline.
const CACHE = "little-paws-v8";
const SHELL = ["./", "./index.html", "./Lapki.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

const remember = (request, response) => {
  if (response && response.ok) {
    const copy = response.clone();
    caches.open(CACHE).then(cache => cache.put(request, copy));
  }
  return response;
};

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    if (url.pathname.endsWith("firebase-config.json")) return; // Always ask the server for the sync settings.
    if (request.mode === "navigate") {
      event.respondWith(fetch(request).then(response => remember(request, response))
        .catch(() => caches.match(request).then(hit => hit || caches.match("./index.html"))));
      return;
    }
    event.respondWith(caches.match(request).then(hit => hit || fetch(request).then(response => remember(request, response))));
    return;
  }
  // The optional sync library is versioned, so a cached copy never goes stale.
  if (url.hostname === "www.gstatic.com" && url.pathname.startsWith("/firebasejs/")) {
    event.respondWith(caches.match(request).then(hit => hit || fetch(request).then(response => remember(request, response))));
  }
});
