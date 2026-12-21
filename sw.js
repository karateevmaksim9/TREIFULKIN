// TREIFULKIN service worker v19.
const CACHE = 'treifulkin-shell-v19';
const SHELL = ['./manifest.webmanifest', './icon.svg'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(SHELL).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('treifulkin-shell-') && key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  const url = new URL(request.url);
  const isAppDocument = request.mode === 'navigate' ||
    url.pathname.endsWith('/index.html') ||
    url.pathname.endsWith('/supabase-config.js');

  if (isAppDocument) {
    event.respondWith(
      fetch(new Request(request, { cache: 'no-store' })).catch(() => {
        if (request.mode === 'navigate') {
          return new Response(
            'TREIFULKIN временно недоступен. Проверь подключение к интернету и обнови страницу.',
            { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
          );
        }
        return Response.error();
      })
    );
    return;
  }

  event.respondWith(
    fetch(request).then(response => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {});
      }
      return response;
    }).catch(async () => {
      const cached = await caches.match(request);
      return cached || Response.error();
    })
  );
});
