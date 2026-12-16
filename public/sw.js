const CACHE = 'roomix3d-v5';
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon.svg',
  '/icon-192.png',
  '/icon-512.png',
];

function unique(urls) {
  return Array.from(new Set(urls.filter(Boolean)));
}

function sameOriginUrl(specifier, base) {
  try {
    const url = new URL(specifier, base);
    if (url.origin !== self.location.origin) return null;
    return url.pathname + url.search;
  } catch {
    return null;
  }
}

function collectFromHtml(html, base) {
  const found = [];
  const re = /\b(?:src|href)\s*=\s*["']([^"']+)["']/g;
  let match;
  while ((match = re.exec(html))) {
    const url = sameOriginUrl(match[1], base);
    if (url) found.push(url);
  }
  return found;
}

function collectFromModule(code, base) {
  const found = [];
  const patterns = [
    /\bfrom\s*["']([^"']+)["']/g,
    /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g,
    /(?:^|;|\n)\s*import\s*["']([^"']+)["']/g,
    /\burl\(\s*["']?([^"'),]+)["']?\s*\)/g,
  ];
  for (const re of patterns) {
    let match;
    while ((match = re.exec(code))) {
      const url = sameOriginUrl(match[1], base);
      if (url) found.push(url);
    }
  }
  return found;
}

async function fetchText(url) {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Precache failed: ${url}`);
  return res.text();
}

// Dev servers attach `Vary: Origin`, which otherwise breaks cache matching for module scripts.
function cleanResponse(res) {
  const headers = new Headers(res.headers);
  headers.delete('vary');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

async function cacheAsset(cache, url) {
  const res = await fetch(url, { cache: 'reload' });
  if (res.ok) await cache.put(new Request(url), cleanResponse(res));
}

async function discoverAssets() {
  // Production builds emit an exact, hashed asset list at build time.
  try {
    const res = await fetch('/sw-precache.json', { cache: 'no-store' });
    if (res.ok) {
      const list = await res.json();
      if (Array.isArray(list)) return unique([...CORE_ASSETS, ...list]);
    }
  } catch {}

  // Dev/server fallback: crawl the local module graph from index.html.
  const list = [...CORE_ASSETS];
  const seen = new Set(list);
  const queue = [];
  try {
    const html = await fetchText('/index.html');
    for (const url of collectFromHtml(html, new URL('/index.html', self.location.href))) {
      if (!seen.has(url)) queue.push(url);
    }
  } catch {}

  let crawled = 0;
  while (queue.length && crawled < 500) {
    const url = queue.shift();
    if (!url || seen.has(url)) continue;
    seen.add(url);
    crawled += 1;
    try {
      const code = await fetchText(url);
      list.push(url);
      for (const next of collectFromModule(code, new URL(url, self.location.href))) {
        if (!seen.has(next)) queue.push(next);
      }
    } catch {}
  }
  return unique(list);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    discoverAssets()
      .then((urls) => caches.open(CACHE).then((cache) =>
        Promise.all(urls.map((url) => cacheAsset(cache, url).catch(() => {})))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = cleanResponse(res.clone());
            caches.open(CACHE).then((cache) => cache.put('/index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('/index.html', { ignoreVary: true }).then((cached) => cached || caches.match('/', { ignoreVary: true })))
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreVary: true }).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = cleanResponse(res.clone());
            caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached || caches.match('/index.html', { ignoreVary: true }));
      return cached || network;
    })
  );
});
