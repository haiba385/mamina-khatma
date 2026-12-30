/* MAMINA-Khatma service worker v2.40.1 */
const CACHE = 'mk-v2.40.1';
const CDN = 'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@281dbbe8eed1370daa5a023b6cd81655cbfd6473/warsh/';
const SHELL = ['/', '/style.css?v=2.40.1', '/style2.css?v=2.1.0', '/theme.css?v=2.40.1', '/theme-c.css?v=2.40.1', '/design.css?v=2.40.1', '/theme-dark.css?v=2.40.1', '/design-dark.css?v=2.40.1', '/design.js?v=2.40.1', '/lock.js?v=2.40.1', '/app.js?v=2.40.1', '/adhkar.js?v=2.40.1', '/mic.js?v=2.40.1', '/dhikrtrain.js?v=2.40.1', '/dhikrvoice.js?v=2.40.1', '/pagelayout.js?v=2.40.1', '/hifz.js?v=2.40.1', '/about.js?v=2.40.1', '/guard.js?v=2.40.1', '/prayer.js?v=2.40.1', '/fajr.js?v=2.40.1', '/recite.js?v=2.40.1', '/offline.js?v=2.40.1', '/install.js?v=2.40.1', '/vendor/adhan-4.4.6.min.js', '/tajweed.js?v=2.40.1', '/ayah.js?v=2.40.1', '/tasmee.js?v=2.40.1', '/qengine.js?v=2.40.1', '/data/wordmap.json', '/livetasmee.js?v=2.40.1', '/ayahfind.js?v=2.40.1', '/data/warsh2hafs.json', '/fonts/scheherazade-new-ar-700.woff2', '/fonts/scheherazade-new-ar-400.woff2', '/fonts/amiri-quran-ar-400.woff2', '/img/chinguetti-deco-v3.webp?v=2.40.1', '/manifest.json?v=2.40.1', '/data/meta.json', '/data/nav.json', '/data/pagemeta.json', '/data/warsh-lines.json', '/data/adhkar.json', '/icons/icon2-192.png?v=2.40.1', '/icons/icon2-512.png?v=2.40.1', '/icons/icon2-maskable-512.png?v=2.40.1', '/apple-touch-icon.png', '/fonts/tajawal-ar-400.woff2', '/fonts/tajawal-ar-700.woff2', '/fonts/tajawal-ar-800.woff2', '/fonts/tajawal-lat-400.woff2', '/fonts/tajawal-lat-700.woff2', '/fonts/tajawal-lat-800.woff2', '/fonts/amiri-400.woff2', '/fonts/amiri-700.woff2'];
const REMOTE = ['/qd/warsh/font/warsh.10.woff2', '/qd/warsh/data/warshData_v10.json'];
/* v2.33.0 — الخط ونص المصحف (نحو 3 م.ب) لا يتغيران بين الإصدارات : يُنقلان من المخزن السابق بدل تنزيلهما من جديد،
   فلا يضيع المصحف دون اتصال بعد التحديث. وما نقص يُنزَّل بعد استقرار الصفحة (رسالة «warm»)، لا أثناء التفعيل الذي يوقف طلباتها. */
/* v2.36.1 — no-cache : يُسأل الخادم «هل تغيّر؟» بدل تنزيل كل ملف مرة ثانية بعد أن نزّلته الصفحة */
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL.map(u => new Request(u, { cache: 'no-cache' })));
    for (const u of REMOTE) { try { const m = await caches.match(u); if (m) await c.put(u, m); } catch (err) {} }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter(k => k.startsWith('mk-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', e => {
  if (e.data !== 'warm') return;
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const u of REMOTE) { try { if (!(await c.match(u))) { const r = await fetch(u); if (r.ok) await c.put(u, r); } } catch (err) {} }
  })());
});
/* v2.33.0 — فتح التطبيق : الشبكة أولا، فإن تأخرت 4 ثوانٍ أو ردّ الخادم بعطل (5xx) فُتحت النسخة المحفوظة.
   ولا تُستبدل الصفحة المحفوظة برد الشبكة : كانت صفحة عطل واحدة تكفي لإفساد العمل دون اتصال. */
const NAV_WAIT = 4000;
async function openPage(req) {
  const saved = async () => (await (await caches.open(CACHE)).match('/')) || null;
  const net = fetch(req);
  let t; const late = new Promise(res => { t = setTimeout(() => res('late'), NAV_WAIT); });
  try {
    const r = await Promise.race([net, late]); clearTimeout(t);
    if (r === 'late') { net.catch(() => {}); return (await saved()) || net; }
    return r.status >= 500 ? (await saved()) || r : r;
  } catch (err) { clearTimeout(t); const m = await saved(); if (m) return m; throw err; }
}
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
  /* v2.36.0 — حزمة المحرّك القرآني : تُحفظ ليعمل دون اتصال. وملفات تشغيله يحفظها qengine.js بعد فحص بصمتها (v2.36.1)، والنموذج يحفظه المحرّك نفسه */
  if (u.origin === location.origin && u.pathname === '/lab/engine.js') {
    e.respondWith(caches.open('khatma-qe-v1').then(async c => { const m = await c.match(e.request.url); if (m) return m; const r = await fetch(e.request); if (r.ok) c.put(e.request.url, r.clone()); return r; })); return;
  }
  const sameOrigin = u.origin === location.origin;
  if (sameOrigin && (u.pathname.indexOf('/_vercel/') === 0 || u.pathname.indexOf('/api/') === 0 || u.pathname.indexOf('/lab/') === 0 || u.pathname === '/sw.js')) return; /* v2.27.2 — الإحصاء لا يُخزَّن */
  if (!sameOrigin && !e.request.url.startsWith(CDN)) return;
  if (sameOrigin && e.request.mode === 'navigate') {
    e.respondWith(openPage(e.request));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreVary: true }).then(m => m || fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; })));
});
