self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const clientsList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clientsList) {
      if ('focus' in client) {
        await client.focus();
        client.postMessage({ type: 'OPEN_JARVIS' });
        return;
      }
    }
    await self.clients.openWindow(new URL('?open=jarvis', self.registration.scope).toString());
  })());
});

const CACHE = 'omnilife-shell-v57';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './omni-avatar-96.png', './favicon-64.png'];

const scopeUrl = (path) => new URL(path, self.registration.scope).toString();
const isSameOrigin = (url) => url.origin === self.location.origin;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(CORE.map(async (path) => {
      try { await cache.add(scopeUrl(path)); } catch { /* keep install resilient */ }
    }));
    try {
      const response = await fetch(scopeUrl('./index.html'), { cache: 'no-store' });
      if (response.ok) {
        await cache.put(scopeUrl('./index.html'), response.clone());
        const html = await response.text();
        const assets = [...html.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css))["']/g)]
          .map((match) => match[1])
          .filter((path) => !/^(?:https?:)?\/\//i.test(path));
        await Promise.all(assets.map(async (path) => {
          try {
            const assetUrl = new URL(path, scopeUrl('./index.html'));
            if (isSameOrigin(assetUrl)) await cache.add(assetUrl.toString());
          } catch { /* one missing optional asset must not block installation */ }
        }));
      }
    } catch { /* offline install may still retain the core shell */ }
  })());
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith('omnilife-shell-') && key !== CACHE)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (!isSameOrigin(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request, { cache: 'no-store' });
        if (response.ok) {
          await cache.put(scopeUrl('./'), response.clone());
          await cache.put(scopeUrl('./index.html'), response.clone());
        }
        return response;
      } catch {
        return (await cache.match(scopeUrl('./')))
          || (await cache.match(scopeUrl('./index.html')))
          || new Response('OMNILIFE is not available offline yet. Open it once while connected to cache the app.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch {
      return new Response('This file is not cached yet.', { status: 503 });
    }
  })());
});
