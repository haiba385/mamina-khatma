/* MAMINA-Khatma service worker v2.24.0 */
const CACHE = 'mk-v2.24.0';
const CDN = 'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@281dbbe8eed1370daa5a023b6cd81655cbfd6473/warsh/';
const SHELL = ['/', '/style.css?v=2.24.0', '/style2.css?v=2.1.0', '/theme.css?v=2.24.0', '/theme-c.css?v=2.24.0', '/theme-dark.css?v=2.24.0', '/lock.js?v=2.24.0', '/app.js?v=2.24.0', '/adhkar.js?v=2.24.0', '/pagelayout.js?v=2.24.0', '/hifz.js?v=2.24.0', '/about.js?v=2.24.0', '/prayer.js?v=2.24.0', '/fajr.js?v=2.24.0', '/recite.js?v=2.24.0', '/vendor/adhan-4.4.6.min.js', '/tajweed.js?v=2.24.0', '/ayah.js?v=2.24.0', '/tasmee.js?v=2.24.0', '/data/warsh2hafs.json', '/fonts/scheherazade-new-ar-700.woff2', '/fonts/scheherazade-new-ar-400.woff2', '/fonts/amiri-quran-ar-400.woff2', '/img/chinguetti-deco.webp?v=2.24.0', '/manifest.json?v=2.24.0', '/data/meta.json', '/data/nav.json', '/data/pagemeta.json', '/data/warsh-lines.json', '/data/adhkar.json', '/icons/icon-192.png?v=2.24.0', '/icons/icon-512.png?v=2.24.0', '/icons/icon-maskable-512.png?v=2.24.0', '/icons/apple-touch-icon.png?v=2.24.0', '/fonts/tajawal-ar-400.woff2', '/fonts/tajawal-ar-700.woff2', '/fonts/tajawal-ar-800.woff2', '/fonts/tajawal-lat-400.woff2', '/fonts/tajawal-lat-700.woff2', '/fonts/tajawal-lat-800.woff2', '/fonts/amiri-400.woff2', '/fonts/amiri-700.woff2'];
const REMOTE = ['/qd/warsh/font/warsh.10.woff2', '/qd/warsh/data/warshData_v10.json'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter(k => k.startsWith('mk-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    const c = await caches.open(CACHE);
    for (const u of REMOTE) { try { if (!(await c.match(u))) { const r = await fetch(u, { mode: 'cors' }); if (r.ok) await c.put(u, r); } } catch (err) {} }
  })());
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  const sameOrigin = u.origin === location.origin;
  if (!sameOrigin && !e.request.url.startsWith(CDN)) return;
  if (sameOrigin && e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put('/', cp)); return r; }).catch(() => caches.match('/')));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreVary: true }).then(m => m || fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; })));
});
