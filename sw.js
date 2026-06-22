/* ═══════════════════════ UNCOMMON SERVICE WORKER ═══════════════════════ */
var CACHE_NAME = "uncommon-v3-" + "20260621";
var ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.svg",
  "./icon-512.svg"
];

/* ── INSTALL : précache les assets essentiels ── */
self.addEventListener("install", function (event) {
  console.log("[SW] Install");
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      console.log("[SW] Caching assets");
      return cache.addAll(ASSETS).catch(function (err) {
        console.warn("[SW] Cache partial:", err.message);
      });
    })
  );
  /* Force l'activation immédiate sans attendre que les anciens workers ferment */
  self.skipWaiting();
});

/* ── ACTIVATE : nettoie les vieux caches ── */
self.addEventListener("activate", function (event) {
  console.log("[SW] Activate");
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (key) {
            return key !== CACHE_NAME;
          })
          .map(function (key) {
            console.log("[SW] Deleting old cache:", key);
            return caches.delete(key);
          })
      );
    })
  );
  /* Prend le contrôle de tous les clients immédiatement */
  self.clients.claim();
});

/* ── FETCH : stratégie Network First avec fallback cache ── */
self.addEventListener("fetch", function (event) {
  /* On ne cache que les requêtes GET */
  if (event.request.method !== "GET") return;

  /* Ne pas intercepter les appels Supabase (API) */
  if (event.request.url.includes("supabase.co")) return;

  event.respondWith(
    fetch(event.request)
      .then(function (response) {
        /* Cache la réponse si elle est valide */
        if (response && response.status === 200) {
          var clone = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(event.request, clone);
          });
        }
        return response;
      })
      .catch(function () {
        /* Hors-ligne : sert depuis le cache */
        return caches.match(event.request).then(function (cached) {
          return cached || new Response("Mode hors-ligne", { status: 503 });
        });
      })
  );
});

/* ── MESSAGE : permet de forcer un skipWaiting depuis la page ── */
self.addEventListener("message", function (event) {
  if (event.data === "skipWaiting") {
    self.skipWaiting();
  }
});