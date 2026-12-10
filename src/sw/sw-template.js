// The service worker: makes the site readable offline.
//
// This file is a template. After each build, src/sw/integration.ts copies it
// to dist/sw.js and fills in the two placeholders below: VERSION with a hash
// of the built site, and PRECACHE with the URLs to save in advance. Any change
// to the site changes the hash, so sw.js changes, so the browser installs it
// afresh: that's how updates reach readers.

const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;

/** Everything is kept in one cache per version of the site. */
const CACHE = `site-${VERSION}`;

// install: runs the first time someone visits, and again whenever sw.js has
// changed. Download every page and asset into this version's cache.
self.addEventListener('install', (event) => {
  // waitUntil tells the browser the work isn't done until the promise settles.
  // If any download fails, the install fails and the previous worker stays.
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      // Take over without waiting for every open tab of the site to close.
      .then(() => self.skipWaiting())
  );
});

// activate: runs once this worker has installed and is taking over. Delete
// every cache but this version's (the previous version's, and any the old
// Gatsby worker left behind), then take control of pages already open.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => {
        return Promise.all(
          keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))
        );
      })
      .then(() => self.clients.claim())
  );
});

// fetch: every request a page makes passes through here.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Not a plain read from this site (a form post, the analytics script on
  // cloud.umami.is): return without responding and the browser handles it
  // as if there were no worker.
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // Pages: the latest version when online; the saved copy, or the saved 404
    // page, when offline.
    event.respondWith(networkFirst(event, '/404.html'));
  } else if (url.pathname.startsWith('/_astro/')) {
    // Fonts, CSS, scripts, photos: their names contain a hash of their
    // contents, so a saved copy can never be out of date.
    event.respondWith(cacheFirst(event));
  } else {
    // Everything else (favicon, manifest, ...): fresh when possible.
    event.respondWith(networkFirst(event));
  }
});

/** Ask the network; save what comes back. Offline, use the saved copy, then the fallback. */
async function networkFirst(event, fallbackUrl) {
  try {
    const response = await fetch(event.request);
    if (response.ok) event.waitUntil(save(event.request, response.clone()));
    return response;
  } catch (error) {
    const cache = await caches.open(CACHE);
    // ignoreSearch: a link with ?utm_source=… still finds the saved page.
    const saved =
      (await cache.match(event.request, { ignoreSearch: true })) ??
      (fallbackUrl && (await cache.match(fallbackUrl)));
    if (saved) return saved;
    throw error; // Nothing saved: fail as the browser would without a worker.
  }
}

/** Use the saved copy if there is one; otherwise fetch it and save it for next time. */
async function cacheFirst(event) {
  const saved = await (await caches.open(CACHE)).match(event.request);
  if (saved) return saved;
  const response = await fetch(event.request);
  if (response.ok) event.waitUntil(save(event.request, response.clone()));
  return response;
}

async function save(request, response) {
  const cache = await caches.open(CACHE);
  await cache.put(request, response);
}
