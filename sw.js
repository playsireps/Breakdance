/* Cypher Breakdance : fonctionnement hors ligne (v15) */
const SHELL = 'cypher-shell-v15';
const VIDEOS = 'cypher-videos-v1';
const FONTS = 'cypher-fonts-v1';
const SHELL_FILES = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => ![SHELL, VIDEOS, FONTS].includes(k)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin && url.pathname.includes('/videos/')) {
    e.respondWith(caches.open(VIDEOS).then(c => c.match(req, {ignoreSearch: true}).then(hit => hit || fetch(req))));
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com' || url.hostname === 'cdn.jsdelivr.net') {
    e.respondWith(caches.open(FONTS).then(c => c.match(req).then(hit => hit || fetch(req).then(res => { c.put(req, res.clone()); return res; }))));
    return;
  }
  if (url.origin === location.origin && url.pathname.endsWith('/sw.js')) return;
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  if (url.origin === location.origin && isPage) {
    e.respondWith(caches.open(SHELL).then(c => {
      const net = fetch(req).then(res => { if (res.ok) { c.put(req, res.clone()); return res; } return null; }).catch(() => null);
      const wait = new Promise(r => setTimeout(() => r(null), 3500));
      return Promise.race([net, wait]).then(res => res || c.match(req, {ignoreSearch: true}).then(hit => hit || net.then(r2 => r2 || c.match('./'))));
    }));
    return;
  }
  if (url.origin === location.origin) {
    e.respondWith(caches.open(SHELL).then(c => c.match(req, {ignoreSearch: true}).then(hit => {
      const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })));
  }
});
