// Service worker: działa offline, a przy internecie zawsze bierze świeżą wersję.
const CACHE = 'zaladunki-v6';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // np. geokodowanie – nie ruszamy

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // najpierw sieć (z pominięciem starej pamięci przeglądarki), ale max 4 s
      const res = await Promise.race([
        fetch(req.url, { cache: 'no-cache' }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))
      ]);
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    } catch (err) {
      const hit = (await cache.match(req, { ignoreSearch: true })) || (await cache.match('./index.html'));
      if (hit) return hit;
      throw err;
    }
  })());
});
