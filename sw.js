/* GCC Connect — service worker: makes the app installable and opens offline.
   Bump VERSION whenever you change index.html / app.js / styles.css. */
const VERSION = 'gcc-v15';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'config.js', 'manifest.json',
  'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // API calls: let the app handle them (it keeps its own offline copy)
  if (url.hostname.endsWith('script.google.com') || url.hostname.endsWith('googleusercontent.com')) return;

  // App shell: NETWORK FIRST (always the latest version when online), cache when offline
  if (url.origin === location.origin) {
    e.respondWith(caches.open(VERSION).then(async cache => {
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        if (res.ok) cache.put(req, res.clone());
        return res;
      } catch (_) {
        return (await cache.match(req, { ignoreSearch: true })) || (await cache.match('index.html')) || Response.error();
      }
    }));
    return;
  }

  // Fonts, thumbnails, QR library: stale-while-revalidate
  if (/fonts\.(googleapis|gstatic)\.com|i\.ytimg\.com|cdnjs\.cloudflare\.com/.test(url.hostname)) {
    e.respondWith(caches.open(VERSION + '-ext').then(async cache => {
      const hit = await cache.match(req);
      const net = fetch(req).then(res => { cache.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
