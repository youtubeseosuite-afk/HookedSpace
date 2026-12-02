// public/sw.js
// NY FIL. Service worker til PWA'en. Gør tre ting:
// 1) Gemmer offline-siden og app-ikonerne, når appen installeres.
// 2) Gemmer Next.js' statiske filer (JS/CSS med hash i navnet) første gang de hentes, så appen åbner hurtigere.
// 3) Når en side ikke kan hentes (ingen forbindelse), vises offline-siden.
// Sider, login, Supabase og billeder hentes altid frisk fra nettet – intet personligt indhold gemmes.
// Ret VERSION, hvis du ændrer i filen, så gamle caches ryddes.

const VERSION = "v1";
const CACHE = `fiskoman-${VERSION}`;
const OFFLINE_URL = "/offline";
const PRECACHE = [
  OFFLINE_URL,
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("fiskoman-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase, Google osv. røres ikke

  // Sideskift: altid fra nettet, offline-siden hvis der ingen forbindelse er
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(() => caches.match(OFFLINE_URL).then((res) => res || Response.error()))
    );
    return;
  }

  // Statiske Next.js-filer og ikoner: fra cachen hvis vi har dem, ellers hent og gem
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(req).then(
        (cached) =>
          cached ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((cache) => cache.put(req, copy));
            }
            return res;
          })
      )
    );
  }
});
