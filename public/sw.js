// public/sw.js
// OPDATERET (viser push-notifikationer og åbner den rigtige side, når man trykker på dem). Service worker til PWA'en:
// 1) Gemmer offline-siden og app-ikonerne, når appen installeres.
// 2) Gemmer Next.js' statiske filer (JS/CSS med hash i navnet) første gang de hentes, så appen åbner hurtigere.
// 3) Når en side ikke kan hentes (ingen forbindelse), vises offline-siden.
// 4) Viser push-notifikationer fra /api/push.
// Sider, login, Supabase og billeder hentes altid frisk fra nettet – intet personligt indhold gemmes.
// Ret VERSION, hvis du ændrer i filen, så gamle caches ryddes.

const VERSION = "v2";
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

// ---------- Push-notifikationer ----------
self.addEventListener("push", (event) => {
  let data = { title: "FiskoMan", body: "", url: "/notifikationer", tag: undefined };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    // Ugyldig besked – vis standardteksten
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body || undefined,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: data.tag,
      renotify: Boolean(data.tag),
      data: { url: data.url },
    })
  );
});

// Tryk på notifikationen: brug et åbent FiskoMan-vindue, hvis der er et, ellers åbn et nyt
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if (client.url.startsWith(self.location.origin) && "focus" in client) {
          return client.focus().then((c) => (c && "navigate" in c ? c.navigate(target) : undefined));
        }
      }
      return self.clients.openWindow(target);
    })
  );
});
