/* Działanie bez internetu: wszystkie pliki trafiają do pamięci przy pierwszym otwarciu. */
const V = 'organizer-92701e9f09', F = ["./", "./fonts/lexend-latin-400-normal.woff2", "./fonts/lexend-latin-500-normal.woff2", "./fonts/lexend-latin-600-normal.woff2", "./fonts/lexend-latin-700-normal.woff2", "./fonts/lexend-latin-ext-400-normal.woff2", "./fonts/lexend-latin-ext-500-normal.woff2", "./fonts/lexend-latin-ext-600-normal.woff2", "./fonts/lexend-latin-ext-700-normal.woff2", "./fonts/lexend.css", "./icons/192.png", "./icons/512.png", "./icons/apple-180.png", "./index.html", "./lib/pdf.min.js", "./lib/pdf.worker.min.js", "./lokalne.js", "./manifest.webmanifest"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('organizer-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('./')) || fetch(e.request)));
});
