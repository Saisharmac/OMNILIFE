const CACHE = 'omnilife-shell-v5';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const path of CORE) { try { await cache.add(path); } catch {} }
    try {
      const response = await fetch('./index.html');
      const html = await response.text();
      const paths = [...html.matchAll(/(?:src|href)="([^"]+\\.(?:js|css))"/g)].map(m => m[1]);
      await Promise.all(paths.map(async path => { try { await cache.add(new URL(path, self.registration.scope).toString()); } catch {} }));
    } catch {}
  })());
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    const copy = response.clone();
    if (response.ok && new URL(event.request.url).origin === self.location.origin) caches.open(CACHE).then(cache => cache.put(event.request, copy));
    return response;
  }).catch(() => caches.match('./index.html'))));
});
