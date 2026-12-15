/* CAPACITY CONNECT offline study-pack cache (no sensitive administrative data). */
const CACHE = 'cc-study-packs-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(self.caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => self.caches.delete(k)))));
});
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !url.pathname.includes('/api/v1/offline-packs/')) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      try {
        const response = await fetch(event.request);
        if (response.ok) void cache.put(event.request, response.clone());
        return response;
      } catch {
        return (await cache.match(event.request)) || new Response(JSON.stringify({ offline: true, message: 'Study pack not cached yet' }), { headers: { 'Content-Type': 'application/json' } });
      }
    }),
  );
});
