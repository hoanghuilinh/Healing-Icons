// Healing Icons service worker: offline support and instant repeat visits.
//   /data/* and /_next/static/*  content-hashed, never change -> cache first
//   pages (navigations)          network first, cached copy when offline
//   other same-origin GETs        stale-while-revalidate (logo, icons, fonts, OG image)
// Bump VERSION to drop old caches after changing this file.
const VERSION = "v1";
const STATIC = `hi-static-${VERSION}`;
const PAGES = `hi-pages-${VERSION}`;
const ASSETS = `hi-assets-${VERSION}`;

self.addEventListener("install", (event) => {
  // Make the home pages available offline right away.
  event.waitUntil(caches.open(PAGES).then((c) => c.addAll(["/", "/vi"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  const keep = new Set([STATIC, PAGES, ASSETS]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("hi-") && !keep.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const cacheFirst = async (request) => {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
};

const networkFirst = async (request) => {
  const cache = await caches.open(PAGES);
  try {
    const res = await fetch(request);
    if (res.ok) cache.put(request, res.clone());
    return res;
  } catch {
    return (await cache.match(request, { ignoreSearch: true })) ?? (await cache.match("/")) ?? Response.error();
  }
};

const staleWhileRevalidate = async (request, event) => {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(request);
  const update = fetch(request)
    .then((res) => {
      if (res.ok) cache.put(request, res.clone());
      return res;
    })
    .catch(() => hit);
  if (hit) {
    event.waitUntil(update);
    return hit;
  }
  return update;
};

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Never cache the admin or its API.
  if (url.pathname.startsWith("/admin") || url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/data/") || url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request));
  } else if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
  } else if (!url.pathname.startsWith("/_next/")) {
    event.respondWith(staleWhileRevalidate(request, event));
  }
});
