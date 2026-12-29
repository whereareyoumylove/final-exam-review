const prefix = 'fer-ctai-' + self.registration.scope + '-';
// Bump when the shell or any cached course data changes.
const version = prefix + 'v10';
const assets = [
  './', './index.html', './styles.css', './app.js', './diagrams.js',
  './manifest.webmanifest', './assets/icon.svg', './data/knowledge.json',
  './data/questions.json', '../../courses.json',
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(assets)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    try {
      const response = await fetch(event.request);
      if (response.ok && new URL(event.request.url).origin === self.location.origin) {
        cache.put(event.request, response.clone()).catch(() => {});
      }
      return response;
    } catch {
      const cached = await cache.match(event.request, { ignoreSearch: true });
      if (cached) return cached;
      throw new Error('Offline and not cached');
    }
  })());
});
