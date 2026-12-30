/* MAMINA-Khatma — زرّ الرجوع، ونافذتان مفتوحتان (v2.40.0، 29/12/2026)
   1) زرّ الرجوع في أندرويد (وإيماءته، والسحب للرجوع في Safari) كان يُخرج من التطبيق من أي شاشة. صار يغلق الشاشة العليا وحدها :
      لكل شاشة مفتوحة خطوة في تاريخ المتصفح، تُضاف عند فتحها (بعد لمسة) وتُحذف إن أُغلقت بزرّها.
   2) إن كان التطبيق مفتوحا في نافذتين وتغيّرت القراءة في إحداهما، تُحدَّث الأخرى قبل أن تكتب فوقها ما عندها من قديم. */
/* v2.40.1 (30/12/2026 07:14 : أعطال ميكروفون متكررة على آيفون بعد 2.40.0) — في WebKit يُسكت أي تغيير في تاريخ المتصفح الميكروفونَ المفتوح، ويعيد طلب إذنه
   (WebKit 215884 و212040 و272704). فلا يُمسّ التاريخ على آيفون أبدا (لا زرّ رجوع فيه)، ولا يُمسّ على غيره ما دام الميكروفون مفتوحا. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, MK = window.__MK; if (!MK) return;
  function vis(e) { return !!e && !e.hidden && e.isConnected; }
  function press(id) { var b = $(id); if (b) b.click(); }
  /* من الأسفل إلى الأعلى */
  function layers() {
    var L = [], t = document.body.getAttribute('data-tab'), P = window.__PRAY;
    if (t && t !== HOME) L.push(function () { var b = document.querySelector('#tabbar [data-tab="' + HOME + '"]'); if (b) b.click(); });
    if (vis($('tsbOver'))) L.push(function () { var b = $('tsbOver').querySelector('button'); if (b) b.click(); });
    if (vis($('reader'))) L.push(function () { press('rClose'); });
    if (vis($('hReader'))) L.push(function () { press('hrClose'); });
    if (vis($('cRead'))) L.push(function () { press('crX'); });
    if (P && P.on()) L.push(function () { P.end(false); });
    if (vis($('tfView'))) L.push(function () { window.__AYAH.closeFull(); });
    if (document.querySelector('.loupe .lp-x')) L.push(function () { document.querySelector('.loupe .lp-x').click(); });
    if (vis($('modal'))) L.push(function () { MK.closeModal(); });
    if ($('fjNight')) L.push(function () { $('fjNight').click(); });
    if ($('micAsk')) L.push(function () { press('micNo'); });
    return L;
  }
  var IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), mt = null;
  function micOn() { return !!(window.__MIC && window.__MIC.active && window.__MIC.active()); }
  var HOME = 'ward', want = -1, tm = []; /* want : خطوات طلبنا نحن الرجوع عنها ولم تتمّ بعد؛ لا يُطلب رجوع ثان قبل تمامها، وإلا خرج التطبيق */
  function have() { var s = history.state; return s && typeof s.mkb === 'number' ? s.mkb : 0; }
  function sync() {
    if (IOS || $('lockOv')) return; if (micOn()) { clearTimeout(mt); mt = setTimeout(sync, 1000); return; } var w = layers().length, h = have(); if (want >= 0) { if (h !== want) return; want = -1; }
    try { while (h < w) history.pushState({ mkb: ++h }, ''); if (h > w) { want = w; history.go(w - h); } else { var t = document.body.getAttribute('data-tab'), x = !t || t === HOME ? '' : '#' + t; if (t && location.hash !== x) history.replaceState(history.state, '', location.pathname + location.search + x); } } catch (e) { }
  }
  function soon() { if (IOS) return; tm.forEach(clearTimeout); tm = [80, 450, 1200].map(function (ms) { return setTimeout(sync, ms); }); }
  addEventListener('popstate', function () {
    if (IOS) return;
    if (want >= 0) { want = -1; soon(); return; } var n = have(), L = layers(), g = 0; if ($('lockOv')) return;
    while (L.length > n && g++ < 12) { L[L.length - 1](); var M = layers(); if (M.length >= L.length) break; L = M; } soon();
  });
  document.addEventListener('click', soon, true); document.addEventListener('keyup', soon, true);

  /* ---- نافذتان ---- */
  var WATCH = /^(completed_pages|cycle_start|archived_khatmas|mk_read|mk_rec|mk_rec_log|mk_kh_active|mk_khatmas|mk_bookmarks|mk_notes|mk_adhkar|mk_adk_custom|mk_tasbih|mk_hifz|mk_segnotes)$/, stale = false, t2 = null;
  function busy() {
    var a = document.activeElement, L = window.__LIVETS, D = window.__DV, P = window.__PRAY;
    return (P && P.on()) || (L && L.isOn()) || (D && D.isOn && D.isOn()) || vis($('hReader')) || vis($('modal')) || !!$('lockOv') || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
  }
  function refresh() { if (!stale || document.hidden) return; if (busy()) { clearTimeout(t2); t2 = setTimeout(refresh, 1500); return; } stale = false; location.reload(); }
  addEventListener('storage', function (e) { if (e.storageArea !== localStorage || (e.key && !WATCH.test(e.key)) || e.oldValue === e.newValue) return; stale = true; clearTimeout(t2); t2 = setTimeout(refresh, 1200); });
  document.addEventListener('visibilitychange', refresh); addEventListener('focus', refresh);
  soon();
  window.__GUARD = { layers: function () { return layers().length; }, have: have, stale: function () { return stale; } };
})();
