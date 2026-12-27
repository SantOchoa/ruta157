// Permite abrir la app sin internet. Con conexión siempre usa la versión más reciente.
const VERSION = 'ruta157-v2';
const FILES = ['./','index.html','styles.css','config.js','data.js','store.js','charts.js','app.js','vendor/supabase.js','fonts/u300.woff2','fonts/u500.woff2','fonts/u700.woff2','manifest.webmanifest','icons/icon-192.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('ruta157-') && x !== VERSION).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(url.pathname, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
