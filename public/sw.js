/* MAMINA-Khatma service worker v2.31.0 */
const CACHE = 'mk-v2.31.0';
const CDN = 'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@281dbbe8eed1370daa5a023b6cd81655cbfd6473/warsh/';
const SHELL = ['/', '/style.css?v=2.31.0', '/style2.css?v=2.1.0', '/theme.css?v=2.31.0', '/theme-c.css?v=2.31.0', '/design.css?v=2.31.0', '/theme-dark.css?v=2.31.0', '/design-dark.css?v=2.31.0', '/design.js?v=2.31.0', '/lock.js?v=2.31.0', '/app.js?v=2.31.0', '/adhkar.js?v=2.31.0', '/pagelayout.js?v=2.31.0', '/hifz.js?v=2.31.0', '/about.js?v=2.31.0', '/prayer.js?v=2.31.0', '/fajr.js?v=2.31.0', '/recite.js?v=2.31.0', '/offline.js?v=2.31.0', '/install.js?v=2.31.0', '/vendor/adhan-4.4.6.min.js', '/tajweed.js?v=2.31.0', '/ayah.js?v=2.31.0', '/tasmee.js?v=2.31.0', '/livetasmee.js?v=2.31.0', '/data/warsh2hafs.json', '/fonts/scheherazade-new-ar-700.woff2', '/fonts/scheherazade-new-ar-400.woff2', '/fonts/amiri-quran-ar-400.woff2', '/img/chinguetti-deco-v3.webp?v=2.31.0', '/manifest.json?v=2.31.0', '/data/meta.json', '/data/nav.json', '/data/pagemeta.json', '/data/warsh-lines.json', '/data/adhkar.json', '/icons/icon2-192.png?v=2.31.0', '/icons/icon2-512.png?v=2.31.0', '/icons/icon2-maskable-512.png?v=2.31.0', '/apple-touch-icon.png', '/fonts/tajawal-ar-400.woff2', '/fonts/tajawal-ar-700.woff2', '/fonts/tajawal-ar-800.woff2', '/fonts/tajawal-lat-400.woff2', '/fonts/tajawal-lat-700.woff2', '/fonts/tajawal-lat-800.woff2', '/fonts/amiri-400.woff2', '/fonts/amiri-700.woff2'];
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
/* v2.27.2 — التلاوات المحفوظة للاستماع دون اتصال : تُقرأ من «khatma-audio-v1»، مع إجابة طلب الأجزاء (Range) بـ 206 */
const AUDIO_CACHE = 'khatma-audio-v1';
const AUDIO_HOSTS = ['cdn.mp3quran.net', 'everyayah.com', 'www.mp3quran.net'];
async function fromAudioCache(req) {
  const c = await caches.open(AUDIO_CACHE);
  const m = await c.match(req.url, { ignoreVary: true });
  if (!m) return fetch(req);
  const range = req.headers.get('range');
  if (!range || m.type === 'opaque') return m;
  const buf = await m.arrayBuffer(), size = buf.byteLength;
  const mm = /bytes=(\d*)-(\d*)/.exec(range) || [];
  let a = mm[1] ? parseInt(mm[1], 10) : 0, b = mm[2] ? parseInt(mm[2], 10) : size - 1;
  if (!mm[1] && mm[2]) { a = Math.max(0, size - parseInt(mm[2], 10)); b = size - 1; }
  b = Math.min(b, size - 1);
  if (a > b || a >= size) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  return new Response(buf.slice(a, b + 1), { status: 206, statusText: 'Partial Content', headers: { 'Content-Type': m.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': 'bytes ' + a + '-' + b + '/' + size, 'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (AUDIO_HOSTS.indexOf(u.hostname) >= 0) { e.respondWith(fromAudioCache(e.request).catch(() => fetch(e.request))); return; }
  const sameOrigin = u.origin === location.origin;
  if (sameOrigin && u.pathname.indexOf('/_vercel/') === 0) return; /* v2.27.2 — الإحصاء لا يُخزَّن */
  if (!sameOrigin && !e.request.url.startsWith(CDN)) return;
  if (sameOrigin && e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put('/', cp)); return r; }).catch(() => caches.match('/')));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreVary: true }).then(m => m || fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; })));
});
