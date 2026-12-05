// Minimal service worker — just enough for "Add to Home Screen" installability.
// Deliberately does NOT cache or intercept cross-origin requests (CDN scripts,
// the Socket.io backend, Giphy, Google Fonts): only a same-origin navigation
// gets an offline fallback, so realtime chat/image/voice traffic is never
// touched by this worker.
const CACHE = 'rcm-shell-v1';
const SHELL = ['./', './index.html', './css/style.css', './js/theme.js', './assets/favicon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => caches.match('./index.html'))
    );
  }
});
