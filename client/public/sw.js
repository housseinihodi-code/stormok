// Incrémenter cette version à chaque déploiement pour vider les caches des utilisateurs
const CACHE_NAME = 'storm-connect-v3';

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/stom.PNG',
  '/manifest.json',
];

// Installation
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .catch(() => {})
  );
  self.skipWaiting();
});

// Activation : suppression de TOUS les anciens caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  if (event.request.method !== 'GET') return;

  // Ignorer les requêtes cross-origin (Stripe, Google Fonts, CDN...)
  if (url.origin !== self.location.origin) return;

  // API → Network-First, pas de mise en cache
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(event.request).catch(() =>
        new Response(
          JSON.stringify({ message: 'Pas de connexion internet' }),
          { status: 503, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );
    return;
  }

  // Assets avec hash (/static/js/, /static/css/) → Cache-First
  // Ces fichiers ont un hash dans leur nom, ils changent à chaque build → safe
  if (url.pathname.startsWith('/static/')) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response && response.ok) {
            const cloned = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, cloned));
          }
          return response;
        }).catch(() => new Response('', { status: 404 }));
      })
    );
    return;
  }

  // Tout le reste (index.html, manifest.json, images) → Network-First
  // Si réseau disponible : toujours la version fraîche
  // Si hors-ligne : fallback sur le cache
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.ok) {
          const cloned = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, cloned));
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request).then((cached) => {
          if (cached) return cached;
          const accept = event.request.headers.get('accept') || '';
          if (accept.includes('text/html')) {
            return caches.match('/index.html');
          }
          return new Response('', { status: 404 });
        })
      )
  );
});
