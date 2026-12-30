const SHELL_CACHE = 'evo-phonetics-shell-v2.3.0';
const ENGINE_CACHE = 'evophonetic-engine-v2-assets';
const SHELL = [
  '/',
  '/index.html',
  '/styles.css',
  '/app.js',
  '/engine.js',
  '/engine-v2/index.js',
  '/engine-v2/languages.js',
  '/engine-v2/sections.js',
  '/engine-v2/pinyin.js',
  '/engine-v2/auto-segments.js',
  '/engine-v2/audience.js',
  '/engine-v2/ipa.js',
  '/engine-v2/thai.js',
  '/engine-v2/korean.js',
  '/engine-v2/japanese.js',
  '/engine-v2/arabic.js',
  '/engine-v2/latin.js',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/credits.html'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await cache.addAll(SHELL.map(path => new Request(new URL(path, self.location.origin), { cache: 'reload' })));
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
    // Refresh the changed core modules, but retain downloaded dictionaries/voices.
    if (await caches.has(ENGINE_CACHE)) {
      const engineCache = await caches.open(ENGINE_CACHE);
      const shellCache = await caches.open(SHELL_CACHE);
      for (const path of SHELL.filter(path => path === '/engine.js' || path.startsWith('/engine-v2/'))) {
        const fresh = await shellCache.match(path);
        if (fresh) await engineCache.put(path, fresh);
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

  // Online API calls must never be served an offline HTML response.
  if (url.pathname.startsWith('/api/')) { event.respondWith(fetch(req)); return; }

  // Prefer the current release's shell cache for shell assets, including the parser.
  if (SHELL.includes(url.pathname) || (req.mode === 'navigate' && url.pathname === '/index')) {
    event.respondWith((async () => {
      const shellCache = await caches.open(SHELL_CACHE);
      const key = url.pathname === '/index' ? '/index.html' : url.pathname;
      return (await shellCache.match(key)) || fetch(req, { cache: 'reload' });
    })());
    return;
  }

  // Serve engine v2 & dictionary assets cache-first from ENGINE_CACHE (opt-in downloads, no 40MB precache)
  if (url.pathname.startsWith('/engine-v2/') || url.pathname.startsWith('/data/') || url.pathname.startsWith('/licenses/')) {
    event.respondWith((async () => {
      const hit = await (await caches.open(ENGINE_CACHE)).match(req);
      if (hit) return hit;
      const res = await fetch(req);
      return res;
    })());
    return;
  }

  event.respondWith((async () => {
    try {
      return await fetch(req);
    } catch {
      if (req.mode === 'navigate') {
        return (await (await caches.open(SHELL_CACHE)).match('/index.html')) || Response.error();
      }
      return Response.error();
    }
  })());
});
