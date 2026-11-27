// Cache hors-ligne. Change VERSION à chaque mise à jour de l'appli.
const VERSION = 'placard-v1.0';
const FILES = ['./', 'index.html', 'app.js', 'style.css', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const req = e.request.mode === 'navigate' ? 'index.html' : e.request;
    const cached = await cache.match(req);
    const net = fetch(e.request).then(r => { if (r.ok) cache.put(req, r.clone()); return r; }).catch(() => cached);
    return cached || net;
  }));
});
