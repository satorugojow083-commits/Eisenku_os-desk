/* EISENKU Store · la portada abre sin conexión; las descargas siempre vienen del servidor */
const C = 'eks-2026-11-28-1', CORE = ['/', '/index.html', '/assets/store.css', '/assets/store.js', '/assets/qrcode.js', '/assets/fonts/sora-latin-wght-normal.woff2', '/img/brand/store-192.png', '/img/brand/mascota.svg', '/manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || /^\/(descargas|omni|apps|ar)\//.test(u.pathname)) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put('/index.html', cp)); return r; }).catch(() => caches.match('/index.html'))); return; }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok && /^\/(assets|img|wallpapers)\//.test(u.pathname)) { const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return res; })));
});
