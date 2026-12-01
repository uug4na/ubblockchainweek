// UBBW service worker: makes the installed app open fast and keeps working on bad venue Wi-Fi.
//   /_next/static                → cache first (file names are content-hashed)
//   images, icons, fonts         → saved copy at once, refreshed in the background (their names stay the same)
//   pages                        → network first (tried twice: a phone waking up often drops the first try), the last
//                                  good copy when offline, then /offline
//   /api                         → never cached here (the app keeps its own copy of your pass)
// Works at the site root or under a base path (the GitHub Pages demo lives at /ubbw-2026/).
const BASE = self.location.pathname.replace(/sw\.js$/, ""); // "/" or "/ubbw-2026/"
const SLASH = new URL(self.location.href).searchParams.get("slash") === "1"; // static build: folder/index.html URLs
const STATIC = "ubbw-v3-static"; // hashed files never go stale; an open page may still need an older build's files
const PAGES = "ubbw-v5-pages";
const ASSETS = "ubbw-v4-assets";
const KEEP = [STATIC, PAGES, ASSETS];
const OFFLINE = `${BASE}offline${SLASH ? "/" : ""}`;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(PAGES).then((c) => c.add(OFFLINE)).then(() => self.skipWaiting()));
});

// v4 (30 Nov): until v3 pages were saved too late (the body was already used), so a phone could keep an old copy for days
// and show it whenever the network wasn't ready. Those copies go, and an app sitting on Home loads the new one.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      const stale = keys.filter((k) => k.startsWith("ubbw-") && !KEEP.includes(k));
      await Promise.all(stale.map((k) => caches.delete(k)));
      await self.clients.claim();
      if (!stale.length) return;
      for (const c of await self.clients.matchAll({ type: "window" })) {
        // v5 (1 Dec): Scan too, so phones still running the old scan code (it asked for location) load the new one
        if ([`${BASE}app`, `${BASE}app/scan`].includes(new URL(c.url).pathname.replace(/\/$/, ""))) c.navigate(c.url).catch(() => {}); // no forms there
      }
    })(),
  );
});

// Save a copy without holding up the page. Clone first, before the browser starts reading the body.
function save(event, name, req, res) {
  const copy = res.clone();
  event.waitUntil(caches.open(name).then((c) => c.put(req, copy)).catch(() => {}));
  return res;
}
const again = (req) => fetch(req).catch(() => new Promise((ok) => setTimeout(ok, 800)).then(() => fetch(req)));

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const rel = "/" + url.pathname.slice(BASE.length); // path inside the app, e.g. "/app/scan"
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE) || rel.startsWith("/api/")) return;

  if (rel.startsWith("/_next/static/")) {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => (res.ok ? save(event, STATIC, req, res) : res))));
    return;
  }

  if (rel.startsWith("/icons/") || /\.(woff2?|png|jpe?g|webp|svg|ico)$/.test(rel)) {
    const fresh = fetch(req).then((res) => (res.status === 200 ? save(event, ASSETS, req, res) : res));
    event.waitUntil(fresh.catch(() => {}));
    event.respondWith(caches.open(ASSETS).then((c) => c.match(req)).then((hit) => hit || fresh));
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(
      again(req)
        .then((res) => {
          // Crew pages are personal and need the server anyway, so they're never kept.
          if (res.ok && !res.redirected && !rel.startsWith("/staff")) save(event, PAGES, url.origin + url.pathname, res); // one copy per page, whatever its ?query
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match(OFFLINE))),
    );
  }
});
