/* ROOMIX 3D service worker: precache the exact built asset list, then serve locally. */
/* Build version is injected by vite.config.ts so every deployment updates the worker. */
const BUILD_VERSION = '__ROOMIX_VERSION__';
const PRECACHE_MANIFEST = './sw-precache.json';
const FALLBACK_VERSION = `${BUILD_VERSION}-fallback`;
const FALLBACK_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
];

function scopeUrl(path) {
  return new URL(path, self.registration.scope).href;
}

function unique(urls) {
  return Array.from(new Set(urls.filter(Boolean)));
}

function isSameOrigin(url) {
  return url.origin === self.location.origin;
}

async function readPrecacheManifest() {
  try {
    const res = await fetch(scopeUrl(PRECACHE_MANIFEST), { cache: 'no-store' });
    if (!res.ok) throw new Error('manifest unavailable');
    const data = await res.json();
    if (!Array.isArray(data.assets) || !data.version) throw new Error('invalid manifest');
    return data;
  } catch {
    return { version: FALLBACK_VERSION, assets: FALLBACK_ASSETS };
  }
}

async function precache() {
  const { version, assets } = await readPrecacheManifest();
  const cache = await caches.open(version);
  const urls = unique([
    ...assets.map((asset) => scopeUrl(asset)),
    scopeUrl('./index.html'),
  ]);
  await Promise.allSettled(urls.map(async (url) => {
    try {
      const res = await fetch(new Request(url, { cache: 'reload' }));
      if (res && (res.ok || res.type === 'opaque')) await cache.put(url, res.clone());
    } catch {
      // Continue: runtime cache can fill gaps after first load.
    }
  }));
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache());
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const { version } = await readPrecacheManifest();
    const keep = new Set([version, FALLBACK_VERSION]);
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => !keep.has(key)).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (!isSameOrigin(url)) return;

  const isNavigation = request.mode === 'navigate';
  const isManifest = url.pathname.endsWith('sw-precache.json');

  event.respondWith((async () => {
    const cache = await caches.open((await readPrecacheManifest()).version);

    if (isManifest) {
      try {
        const res = await fetch(request);
        if (res && res.ok) cache.put(request, res.clone());
        return res;
      } catch {
        return (await cache.match(request)) || Response.error();
      }
    }

    const cached = await cache.match(request, { ignoreSearch: true });

    if (isNavigation) {
      try {
        const res = await fetch(request);
        if (res && res.ok) cache.put(scopeUrl('./index.html'), res.clone());
        return res;
      } catch {
        return cached
          || (await cache.match(scopeUrl('./index.html'), { ignoreSearch: true }))
          || new Response('ROOMIX 3D is offline and has not been cached yet.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          });
      }
    }

    if (cached) return cached;

    try {
      const res = await fetch(request);
      if (res && (res.ok || res.type === 'opaque')) cache.put(request, res.clone());
      return res;
    } catch {
      return new Response('', { status: 503, statusText: 'Offline' });
    }
  })());
});
