/* EISENKU OMNI · funciona sin internet una vez abierto */
const C = 'omni-1.0.0';
const CORE = ['./', 'index.html', 'css/omni.css', 'js/core.js', 'js/hands.js', 'js/mod-video.js', 'js/mod-draw.js', 'js/mod-3d.js', 'js/mod-desk.js', 'js/mod-photo.js', 'js/mod-music.js', 'js/mod-present.js', 'js/mod-games.js', 'vendor/three.module.min.js', 'img/icon-192.png', 'img/mascota.svg', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return res; })));
});
