const SHELL_CACHE = 'evo-phonetics-shell-v2.2.0';
const ENGINE_CACHE = 'evophonetic-engine-v2-assets';
const SHELL = [
  '/',
  '/index.html',
  '/styles.css',
  '/app.js',
  '/engine.js',
  '/engine-v2/index.js',
  '/engine-v2/languages.js',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/credits.html'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await cache.addAll(SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key !== SHELL_CACHE && key !== ENGINE_CACHE && key.startsWith('evo-phonetics-')) {
        await caches.delete(key);
      }
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Always bypass cache for live API endpoints (e.g., /api/lyrics)
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(req));
    return;
  }

  // Serve engine v2 & dictionary assets cache-first from ENGINE_CACHE (opt-in downloads, no 40MB precache)
  if (url.pathname.startsWith('/engine-v2/') || url.pathname.startsWith('/data/') || url.pathname.startsWith('/licenses/')) {
    event.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      return res;
    })());
    return;
  }

  event.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    try {
      return await fetch(req);
    } catch {
      if (req.mode === 'navigate') {
        return (await caches.match('/index.html')) || Response.error();
      }
      return Response.error();
    }
  })());
});
