/* MAMINA-Khatma v2.40.1
   Compatibilité : les clés localStorage de la v1 sont conservées à l'identique
   (completed_pages, cycle_start, archived_khatmas, hijri_offset). */
'use strict';
(function () {
  var VERSION = '2.40.1';
  var VERSION_DATE = '30/12/2026';
  /* v2.17.0 — التحقق من التحديث : يقارن النسخة المثبتة بالنسخة المنشورة (sw.js) ويحدّث عند الطلب */
  function vnum(v) { return String(v).split('.').map(function (x) { return parseInt(x, 10) || 0; }); }
  function vnewer(a, b) { a = vnum(a); b = vnum(b); for (var i = 0; i < 3; i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); } return false; }
  function checkUpdate(cb) {
    fetch('/sw.js?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) {
      var m = /mk-v([0-9.]+)/.exec(t); var live = m ? m[1] : null;
      cb({ live: live, newer: !!(live && vnewer(live, VERSION)) });
    }).catch(function () { cb({ err: 1 }); });
  }
  function applyUpdate() {
    toast('جارٍ التحديث…');
    var go = function () { location.reload(); };
    try { if (navigator.serviceWorker) navigator.serviceWorker.getRegistration().then(function (r) { if (r) r.update().then(function () { setTimeout(go, 1500); }, go); else go(); }, go); else go(); } catch (e) { go(); }
  }
  function versionBox(id) {
    return '<div class="ver-box" id="' + id + '"><span class="ver-tag">الإصدار <b>' + VERSION + '</b></span><small>' + VERSION_DATE + '</small><button class="link sm" data-vchk="1">التحقق من التحديث</button><span class="ver-res"></span></div>';
  }
  function bindVersion(root) {
    (root || document).querySelectorAll('[data-vchk]').forEach(function (b) {
      b.onclick = function () {
        var res = b.parentNode.querySelector('.ver-res'); res.textContent = 'جارٍ التحقق…';
        checkUpdate(function (r) {
          if (r.err) { res.textContent = 'تعذّر التحقق؛ تحقق من الاتصال.'; return; }
          if (r.newer) { res.innerHTML = 'نسخة أحدث متاحة: <b>' + r.live + '</b> <button class="btn primary sm" data-vupd="1">تحديث الآن</button>'; res.querySelector('[data-vupd]').onclick = applyUpdate; }
          else res.textContent = '✓ لديك أحدث نسخة (' + (r.live || VERSION) + ')';
        });
      };
    });
  }
  var TOTAL_PAGES = 604, DAYS = 30, PAGES_PER_DAY = 20;
  var PRAYERS = ['prayer_0', 'prayer_1', 'prayer_2', 'prayer_3', 'prayer_4'];
  var WEEKDAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var HMONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  var GMONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var BASMALA = 'بِسْمِ اِ۬للَّهِ اِ۬لرَّحْمَٰنِ اِ۬لرَّحِيمِ';
  var APP_URL = 'https://mamina-khatma.vercel.app/';

  /* ---------- stockage (mêmes clés que la v1) ---------- */
  var LS = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { saveFailed(); return false; } },
    /* v2.33.0 — قيمة تالفة لا توقف التطبيق : «null» أو نوع غير المنتظر تُردّ إلى الأصل، وتُحذف العناصر الفارغة من القوائم */
    json: function (k, dflt) {
      var v = LS.get(k), o; if (v == null) return dflt; try { o = JSON.parse(v); } catch (e) { return dflt; }
      if (dflt == null) return o;
      if (o == null || typeof o !== typeof dflt || Array.isArray(o) !== Array.isArray(dflt)) return dflt;
      return Array.isArray(o) ? o.filter(function (x) { return x != null; }) : o;
    }
  };
  /* v2.33.0 — كان فشل الحفظ (ذاكرة المتصفح ممتلئة أو ممنوعة) صامتا : يُنبَّه إليه مرة في كل فتح */
  var saveWarned = false;
  function saveFailed() { if (saveWarned) return; saveWarned = true; setTimeout(function () { try { toast('تعذّر حفظ التقدّم في هذا المتصفح (الذاكرة ممتلئة أو التصفّح خاص). احفظ نسخة احتياطية.', 'error'); } catch (e) { } }, 0); }
  function todayISO() { return new Date().toISOString().split('T')[0]; } // identique à la v1 (date UTC)
  function localISO(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  // Copie de sécurité unique des données v1 avant tout usage de la v2
  (function snapshotV1() {
    if (LS.get('mk_v1_backup') != null) return;
    var snap = {};
    ['completed_pages', 'cycle_start', 'archived_khatmas', 'hijri_offset'].forEach(function (k) { snap[k] = LS.get(k); });
    snap.savedAt = new Date().toISOString();
    LS.set('mk_v1_backup', JSON.stringify(snap));
  })();

  var S = {
    completed: LS.json('completed_pages', {}),
    readPages: LS.json('mk_read', []),
    offset: parseInt(LS.get('hijri_offset') || '0', 10) || 0,
    archive: LS.json('archived_khatmas', []),
    cycleStart: LS.get('cycle_start'),
    log: LS.json('mk_log', {}),
    font: parseInt(LS.get('mk_font') || '26', 10) || 26,
    night: LS.get('mk_night') === '1',
    speed: parseInt(LS.get('mk_speed') || '3', 10) || 3,
    last: LS.json('mk_last', null),
    marks: LS.json('mk_bookmarks', []),
    sel: null,
    meta: null
  };
  if (!S.completed || typeof S.completed !== 'object' || Array.isArray(S.completed)) S.completed = {};
  if (!Array.isArray(S.archive)) S.archive = [];
  if (!Array.isArray(S.marks)) S.marks = [];
  /* v2.24.0 — أول تشغيل : لا بيانات سابقة على هذا الجهاز → شاشة ترحيب */
  var FIRST_RUN = !LS.get('cycle_start') && !LS.get('mk_rec') && !LS.get('completed_pages') && !LS.get('mk_welcomed') && !LS.get('archived_khatmas');
  if (!LS.get('mk_first_use')) LS.set('mk_first_use', String(Date.now()));
  if (!S.cycleStart) { S.cycleStart = localISO(); /* v2.33.0 — تاريخ البلد لا تاريخ غرينتش */ LS.set('cycle_start', S.cycleStart); }

  /* v2.14.0 — ختمات متعددة. La ختمة active utilise les clés existantes (completed_pages, mk_read, cycle_start, mk_last) ;
     les autres sont rangées telles quelles dans mk_khatmas. Par défaut : une seule ختمة de 30 jours (comportement inchangé). */
  var KH = LS.json('mk_kh_active', null);
  if (!KH || typeof KH !== 'object') KH = { id: 'main', name: 'الختمة', days: 30 };
  var KHS = LS.json('mk_khatmas', []); if (!Array.isArray(KHS)) KHS = [];
  function clampDays(n) { return Math.max(1, Math.min(365, parseInt(n, 10) || 30)); }
  DAYS = clampDays(KH.days);
  function saveKH() { LS.set('mk_kh_active', JSON.stringify(KH)); LS.set('mk_khatmas', JSON.stringify(KHS)); }

  function saveCompleted() { LS.set('completed_pages', JSON.stringify(S.completed)); }
  if (!Array.isArray(S.readPages)) S.readPages = [];
  var READ = {}; S.readPages.forEach(function (p) { READ[p] = 1; });
  setTimeout(function () { lastReadN = S.readPages.length; }, 0);
  /* v2.20.0 — سجل النشاط اليومي : { 'YYYY-MM-DD': { p: صفحات قُرئت، a: أذكار اكتملت } } ؛ التسبيح من سجل المسبحة، والتسميع من سجله */
  var ACT = (function () { try { return JSON.parse(LS.get('mk_act') || '{}') || {}; } catch (e) { return {}; } })();
  function actAdd(f, n) { var d = localISO(); var o = ACT[d] = ACT[d] || {}; o[f] = (o[f] || 0) + n; LS.set('mk_act', JSON.stringify(ACT)); }
  var lastReadN = null;
  function saveRead() { S.readPages = Object.keys(READ).map(Number).sort(function (a, b) { return a - b; }); LS.set('mk_read', JSON.stringify(S.readPages)); var n = S.readPages.length; if (lastReadN != null && n > lastReadN) actAdd('p', n - lastReadN); lastReadN = n; }
  function clearRead() { READ = {}; saveRead(); }
  function readCount(d) { var r = dayRange(d), n = 0; for (var p = r.start; p <= r.end; p++) if (READ[p]) n++; return n; }
  function saveArchive() { LS.set('archived_khatmas', JSON.stringify(S.archive)); }

  /* ---------- calculs ---------- */
  /* v2.13.0 : la ختمة ne boucle plus tous les 30 jours. Jour écoulé = (aujourd'hui − date de début) + 1, en dates locales.
     Au-delà de 30, la ختمة est en dépassement : les 30 jours sont dus, et l'on se place sur le premier ورد inachevé. */
  function isoDate(v) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function elapsedDays() {
    var g = isoDate(S.cycleStart); if (!g) return 1;
    var t = new Date(); t = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    return Math.round((t - g) / 864e5) + 1;
  }
  function overdueDays() { return Math.max(0, elapsedDays() - DAYS); }
  function todayDay() { var e = elapsedDays(); return e >= 1 && e <= DAYS ? e : 0; }
  function currentDay() {
    var e = elapsedDays();
    if (e < 1) return 1;
    if (e <= DAYS) return e;
    for (var i = 1; i <= DAYS; i++) if (!isDone(i)) return i;
    return DAYS;
  }
  function dayRange(d) {
    if (DAYS === 30) return { start: (d - 1) * PAGES_PER_DAY + 1, end: d === DAYS ? TOTAL_PAGES : d * PAGES_PER_DAY };
    return { start: Math.floor((d - 1) * TOTAL_PAGES / DAYS) + 1, end: Math.floor(d * TOTAL_PAGES / DAYS) }; /* répartition égale des 604 pages */
  }
  function dayPages(d) { var r = dayRange(d); return r.end - r.start + 1; }
  function parts(d) { var a = S.completed['day_' + d]; return Array.isArray(a) ? a.filter(function (x) { return PRAYERS.indexOf(x) > -1; }).length : 0; }
  function isDone(d) { return parts(d) >= 5; }
  function pagesRead(d) { var n = parts(d); if (n >= 5) return dayPages(d); return Math.max(Math.min(DAYS === 30 ? n * 4 : Math.round(n * dayPages(d) / 5), dayPages(d)), readCount(d)); }
  function isPartial(d) { return !isDone(d) && (parts(d) > 0 || readCount(d) > 0); }
  function totals() {
    var pages = 0, days = 0;
    for (var d = 1; d <= DAYS; d++) { pages += pagesRead(d); if (isDone(d)) days++; }
    /* v2.22.0 — لا تبلغ النسبة 100٪ قبل اكتمال الصفحات كلها */
    return { pages: pages, days: days, pct: pages >= TOTAL_PAGES ? 100 : Math.floor(pages / TOTAL_PAGES * 100) };
  }
  function streak() {
    var dates = {}; Object.keys(S.log).forEach(function (k) { dates[k] = 1; });
    var d = new Date(); var n = 0;
    if (!dates[localISO(d)]) d.setDate(d.getDate() - 1);
    while (dates[localISO(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function toLatinDigits(t) { return String(t).replace(/[\u0660-\u0669]/g, function (c) { return c.charCodeAt(0) - 0x0660; }).replace(/[\u06F0-\u06F9]/g, function (c) { return c.charCodeAt(0) - 0x06F0; }); }
  function hijriIntl(dt, loc) {
    var p = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }).formatToParts(dt);
    var v = {};
    p.forEach(function (x) { if (x.type === 'day' || x.type === 'month' || x.type === 'year' || x.type === 'relatedYear') v[x.type] = parseInt(toLatinDigits(x.value).replace(/[^0-9]/g, ''), 10); });
    var r = { day: v.day, month: v.month, year: v.year || v.relatedYear };
    if (r.day >= 1 && r.day <= 30 && r.month >= 1 && r.month <= 12 && r.year > 1300 && r.year < 1700) return r;
    return null;
  }
  function hijriTabular(dt) { // calendrier hijri arithmetique (secours, ecart possible de 1 jour)
    var jd = Math.floor(dt.getTime() / 864e5) + 2440588;
    var l = jd - 1948440 + 10632, n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    var j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    var m = Math.floor((24 * l) / 709), d = l - Math.floor((709 * m) / 24);
    return { day: d, month: m, year: 30 * n + j - 30 };
  }
  function hijri(date) {
    var src = new Date(date);
    var dt = new Date(Date.UTC(src.getFullYear(), src.getMonth(), src.getDate() + S.offset, 12));
    var locs = ['en-US-u-ca-islamic-umalqura', 'ar-SA-u-ca-islamic-umalqura-nu-latn', 'en-US-u-ca-islamic', 'en-US-u-ca-islamic-civil'];
    for (var i = 0; i < locs.length; i++) { try { var r = hijriIntl(dt, locs[i]); if (r) return r; } catch (e) { } }
    return hijriTabular(dt);
  }

  /* ---------- utilitaires UI ---------- */
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* v2.30.0 — الأرقام 0123456789 في التطبيق كله (قرار Pr Ahmed 25/12/2026)؛ وأرقام الآيات في نص المصحف تبقى من رسمه */
  function arNum(n) { return String(n); }
  var toastT;
  function toast(msg, type) { var t = $('toast'); t.textContent = msg; t.className = 'toast' + (type === 'error' ? ' error' : ''); t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 3000); }
  function openModal(title, html) { $('modal').classList.remove('full'); $('mTitle').textContent = String(title).replace(/^\s*\p{Extended_Pictographic}\uFE0F?\s*/u, ''); /* v2.30.0 — عناوين النوافذ دون رموز تعبيرية */ $('mBody').innerHTML = html; $('modal').hidden = false; }
  function closeModal() { $('modal').hidden = true; $('modal').classList.remove('full'); $('mBody').innerHTML = ''; }
  /* v2.28.0 — الإخفاء هو الأصل في شاشات القراءة : تظهر الأشرطة بلمس لسان الحافة، وتختفي وحدها بعد 10 ثوانٍ
     دون لمس لزرّ فيها. كل لمسة على الأشرطة تعيد العدّ، ولا تختفي ما دامت نافذة أو قائمة مفتوحة. */
  var AUTOHIDE_MS = 10000;
  function autoHide(o) {
    var T = null;
    function busy() { return !$('modal').hidden || (o.busy && o.busy()); }
    function fire() { if (!o.shown()) return; if (busy()) { arm(); return; } o.hide(); }
    function arm() { clearTimeout(T); if (o.shown()) T = setTimeout(fire, AUTOHIDE_MS); }
    o.el.addEventListener('pointerdown', function (e) { if (!o.shown()) return; if (o.ignore && o.ignore(e.target)) return; arm(); }, true);
    o.el.addEventListener('input', arm, true);
    return { arm: arm, cancel: function () { clearTimeout(T); } };
  }
  var rAH = autoHide({
    el: $('reader'),
    shown: function () { return !$('reader').hidden && !$('reader').classList.contains('fs'); },
    hide: function () { $('reader').classList.add('fs'); $('rEdge').classList.remove('open'); $('rViewPop').hidden = true; },
    busy: function () { return !$('rViewPop').hidden || !!document.querySelector('.rec-ban:not([hidden])'); },
    ignore: function (t) { return !!(t.closest && t.closest('#rBody')) && !t.closest('.reader-end'); }
  });
  /* حماية الإجراءات الحساسة برمز الدخول (إن وُجد) — مهلة دقيقة بعد إدخال صحيح */
  var graceUntil = 0;
  function guard(fn, onCancel) {
    var L = window.__LOCK;
    if (!L || !L.get() || Date.now() < graceUntil) return fn();
    openModal('🔒 إجراء محمي', '<p class="note">هذا الإجراء يغيّر بياناتك، فهو محمي برمز الدخول.</p><input class="field" id="gdIn" type="password" autocomplete="off" placeholder="رمز الدخول"><p class="note" id="gdMsg"></p><div class="reader-nav"><button class="btn ghost" id="gdNo">إلغاء</button><button class="btn primary" id="gdOk">متابعة</button></div>');
    setTimeout(function () { try { $('gdIn').focus(); } catch (e) { } }, 80);
    function go() { L.check($('gdIn').value).then(function (ok) { if (!ok) { $('gdMsg').textContent = 'الرمز غير صحيح'; $('gdIn').value = ''; return; } graceUntil = Date.now() + 60000; closeModal(); fn(); }); }
    $('gdOk').onclick = go; $('gdIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    $('gdNo').onclick = function () { closeModal(); if (onCancel) onCancel(); };
  }
  function confirmBox(msg, onOk, okLabel, raw) {
    openModal('تأكيد', '<p>' + (raw ? msg : esc(msg)) + '</p><div class="reader-nav"><button class="btn ghost" id="cNo">إلغاء</button><button class="btn primary" id="cYes">' + esc(okLabel || 'تأكيد') + '</button></div>');
    $('cNo').onclick = closeModal; $('cYes').onclick = function () { closeModal(); onOk(); };
  }

  /* ---------- rendu principal ---------- */
  function renderDate() {
    var now = new Date();
    $('hWeekday').textContent = WEEKDAYS[now.getDay()];
    var h = hijri(now);
    if (h) { $('hDay').textContent = h.day; $('hMonth').textContent = HMONTHS[h.month - 1]; $('hYear').textContent = h.year + ' هـ'; }
    $('gDate').textContent = now.getDate() + ' ' + GMONTHS[now.getMonth()] + ' ' + now.getFullYear() + ' م';
  }
  function rangeText(d) {
    if (!S.meta) return '';
    if (DAYS !== 30) { var rr = dayRange(d), s1 = suraOfPage(rr.start), s2 = suraOfPage(rr.end); return s1 === s2 ? 'سورة ' + s1 : 'من سورة ' + s1 + ' إلى سورة ' + s2; }
    var m = S.meta.days[d - 1], sn = S.meta.suras;
    return 'من ' + sn[m.from[0]] + ' ' + arNum(m.from[1]) + ' إلى ' + sn[m.to[0]] + ' ' + arNum(m.to[1]);
  }
  /* ---------- design C : الأجزاء والتبويب ---------- */
  function pageRead(p) { var d = dayOfPage(p), r = dayRange(d); if (isDone(d)) return true; return (p - r.start) < pagesRead(d); }
  function renderJuz() {
    var box = $('juzGrid'); if (!box || !S.meta || !S.meta.juzPage) return;
    var jp = S.meta.juzPage, h = '';
    for (var j = 0; j < jp.length; j++) {
      var a = jp[j], b = j + 1 < jp.length ? jp[j + 1] - 1 : TOTAL_PAGES, n = 0;
      for (var p = a; p <= b; p++) if (pageRead(p)) n++;
      var pc = Math.round(n / (b - a + 1) * 100);
      h += '<button class="dcell' + (pc === 100 ? ' done' : pc > 0 ? ' part' : '') + '" data-page="' + a + '"><span class="dc-n">' + (j + 1) + '</span><span class="dc-p">ص ' + a + '-' + b + '</span><span class="dc-s">' + (S.meta.suraPage ? esc(suraOfPage(a)) : '') + '</span>' + (pc === 100 ? '<span class="dc-st">✓</span>' : '') + '<span class="dc-bar"><i style="width:' + pc + '%"></i></span></button>';
    }
    box.innerHTML = h;
  }
  function setSeg(k) {
    ['days', 'juz', 'stats'].forEach(function (x) { var el = $(x === 'days' ? 'pDays' : x === 'juz' ? 'pJuz' : 'pStats'); if (el) el.hidden = x !== k; });
    document.querySelectorAll('[data-wseg]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-wseg') === k); b.setAttribute('aria-pressed', b.getAttribute('data-wseg') === k ? 'true' : 'false'); });
    LS.set('mk_wseg', k);
  }
  function render() {
    var cur = currentDay(); var d = S.sel || cur; var r = dayRange(d); var el = elapsedDays(), tdy = todayDay();
    $('wardLabel').textContent = d !== cur ? 'ورد يوم مختار' : tdy ? 'ورد اليوم' : el < 1 ? 'أول ورد في الختمة' : 'الورد التالي للاستدراك';
    $('wardDay').textContent = 'اليوم ' + d + ' / ' + DAYS;
    $('wardPages').innerHTML = 'ص ' + r.start + ' ← ' + r.end + '<small>' + dayPages(d) + ' صفحة</small>';
    $('wardRange').textContent = rangeText(d);
    var p = parts(d);
    $('wardPartial').hidden = !isPartial(d);
    if (isPartial(d)) $('wardPartial').textContent = 'قرأت ' + pagesRead(d) + ' من ' + dayPages(d) + ' صفحة من هذا الورد';
    var done = isDone(d);
    $('wardCard').classList.toggle('is-done', done);
    $('btnDone').classList.toggle('on', done);
    $('btnDone').textContent = done ? '✓ مكتمل — إلغاء' : '✓ تمّ ورد اليوم';
    if (d !== cur) $('btnDone').textContent = done ? '✓ مكتمل — إلغاء' : '✓ تمّ هذا الورد';
    $('btnBackToday').hidden = d === cur;
    var rl = $('btnResume');
    if (REC && REC.page && REC.page <= TOTAL_PAGES) { var rd = dayOfPage(REC.page); rl.hidden = false; rl.innerHTML = '<span class="rl-main">🔖 موضعك: ' + esc(recLabel(REC)) + '</span><span class="rl-sub"><button class="rl-day" id="rlDay" data-d="' + rd + '">الورد ' + arNum(rd) + '</button> · سُجّل ' + esc(recWhen(REC.t)) + '</span>'; }
    else if (REC && REC.page > TOTAL_PAGES) { rl.hidden = false; rl.innerHTML = '<span class="rl-main">🔖 قرأت الختمة كلها</span>'; }
    else { rl.hidden = false; rl.innerHTML = '<span class="rl-main">🔖 لم تسجّل موضعا بعد — في المصحف المس زرّ العلامة 🔖 في الشريط العلوي</span>'; }
    if ($('rlDay')) $('rlDay').onclick = function (e) { e.stopPropagation(); selectDay(+this.getAttribute('data-d')); };
    /* v2.22.0 — نهاية الختمة في الصفحة الرئيسية */
    (function () { var T = totals(), cd = currentDay(), eb = $('khEndBox'); if (!eb) return; var full = T.pages >= TOTAL_PAGES, last = cd >= DAYS || overdueDays() > 0;
      eb.hidden = !(full || last); if (!eb.hidden) $('khEndT').textContent = full ? '🌙 تمّت الختمة بحمد الله' : (overdueDays() > 0 ? '🌙 انتهت مدة الختمة' : '🌙 اليوم آخر ورد من الختمة'); })();
    var bm = $('btnMarks'); if (bm) { bm.hidden = !S.marks.length; bm.textContent = '📑 علاماتي (' + arNum(S.marks.length) + ')'; }

    var t = totals();
    $('sPages').textContent = t.pages; $('sDays').textContent = t.days; $('sStreak').textContent = streak();
    try { renderActivity(); } catch (e) { }
    $('sBar').style.width = t.pct + '%'; if ($('sRing')) { var C = 2 * Math.PI * 42; $('sRing').style.strokeDasharray = C; $('sRing').style.strokeDashoffset = C * (1 - t.pct / 100); $('sRingPct').textContent = t.pct + '%'; } $('sPct').textContent = 'الإنجاز ' + t.pct + '% · ' + t.pages + ' / ' + TOTAL_PAGES + ' صفحة';

    var g = '';
    var missed = [];
    for (var i = 1; i <= DAYS; i++) {
      var c = 'dcell';
      if (isDone(i)) c += ' done'; else if (isPartial(i)) c += ' part'; else if (i < el) { c += ' missed'; }
      if (!isDone(i) && i < el) missed.push(i);
      if (i === tdy) c += ' today';
      if (i === d) c += ' sel';
      var dr = dayRange(i), st = isDone(i) ? '✓' : (isPartial(i) ? '\u2066' + Math.round(pagesRead(i) / dayPages(i) * 100) + '%\u2069' : (i < el ? '!' : (i === tdy ? '•' : ''))), pr = isDone(i) ? 100 : Math.round(pagesRead(i) / dayPages(i) * 100);
      var fs = DAYS !== 30 ? suraOfPage(dr.start) : S.meta && S.meta.days && S.meta.days[i - 1] ? S.meta.suras[S.meta.days[i - 1].from[0]] : '';
      g += '<button class="' + c + '" data-d="' + i + '"><span class="dc-n">' + i + '</span><span class="dc-p">ص ' + dr.start + '-' + dr.end + '</span><span class="dc-s">' + esc(fs) + '</span>' + (st ? '<span class="dc-st">' + st + '</span>' : '') + (i === tdy ? '<span class="dc-today">اليوم</span>' : '') + '<span class="dc-bar"><i style="width:' + pr + '%"></i></span></button>';
    }
    $('dayGrid').innerHTML = g;
    if ($('wPie')) {
      $('wPie').style.setProperty('--p', t.pct); $('wPieT').textContent = t.pct + '%'; $('wPieL').textContent = 'من الختمة';
    }
    renderLag(cur);
    renderJuz();
    try { renderNextOcc(); } catch (e) { }
    renderKhBar();
    var mb = $('missedBanner'); LAG_MISSED = missed.slice();
    /* v2.30.0 — لا مربّع أحمر في الرئيسية : الأيام الفائتة في تفاصيل سطر التأخر الهادئ */
    if (missed.length && false) {
      mb.hidden = false;
      mb.innerHTML = 'أيام فائتة في هذه الختمة (' + missed.length + '): ' + missed.map(function (x) { return '<button data-d="' + x + '">' + x + '</button>'; }).join('،');
    } else mb.hidden = true;
    var b = $('archBadge'); b.hidden = !S.archive.length; b.textContent = S.archive.length;
  }

  function khList() { return [{ id: KH.id, name: KH.name, days: DAYS, on: true }].concat(KHS.map(function (k) { return { id: k.id, name: k.name, days: k.days }; })); }
  function renderKhBar() {
    var b = $('khBar'); if (!b) return;
    b.hidden = !KHS.length; if (!KHS.length) return;
    b.innerHTML = khList().map(function (k) { return '<button class="chip' + (k.on ? ' on' : '') + '" data-kh="' + esc(k.id) + '">' + esc(k.name) + ' <small>' + k.days + ' يوما</small></button>'; }).join('');
  }
  function packActive() { return { id: KH.id, name: KH.name, days: DAYS, start: S.cycleStart, completed: S.completed, read: S.readPages, last: S.last, rec: REC }; }
  function loadKh(k) {
    KH = { id: k.id, name: k.name, days: clampDays(k.days) }; DAYS = KH.days;
    S.cycleStart = k.start || localISO(); LS.set('cycle_start', S.cycleStart);
    S.completed = k.completed && typeof k.completed === 'object' ? k.completed : {}; saveCompleted();
    READ = {}; (k.read || []).forEach(function (p) { READ[p] = 1; }); lastReadN = null; saveRead();
    S.last = k.last || null; LS.set('mk_last', JSON.stringify(S.last));
    REC = k.rec || null; LS.set('mk_rec', JSON.stringify(REC)); RECLOG = []; LS.set('mk_rec_log', '[]');
    saveKH(); S.sel = null; render();
  }
  function switchKh(id) {
    if (String(id) === String(KH.id)) return;
    var t = null; KHS.forEach(function (k) { if (String(k.id) === String(id)) t = k; }); if (!t) return;
    KHS = KHS.filter(function (k) { return k !== t; }).concat([packActive()]);
    loadKh(t); toast('الختمة الحالية: ' + KH.name);
  }
  /* changement de durée : on garde les pages lues et on recalcule les أوراد complets selon le nouveau découpage */
  function remapDays(n) {
    n = clampDays(n); if (n === DAYS) return;
    for (var d = 1; d <= DAYS; d++) { var r = dayRange(d), k = isDone(d) ? dayPages(d) : Math.min(parts(d) ? pagesRead(d) : 0, dayPages(d)); for (var q = 0; q < k; q++) READ[r.start + q] = 1; }
    saveRead(); DAYS = n; KH.days = n; S.completed = {};
    RECLOG.forEach(function (x) { delete x.prev; }); LS.set('mk_rec_log', JSON.stringify(RECLOG)); /* v2.36.1 — لقطات التراجع بتقسيم الأيام القديم : لا تصلح بعده */
    for (var e = 1; e <= DAYS; e++) if (readCount(e) >= dayPages(e)) S.completed['day_' + e] = PRAYERS.slice();
    saveCompleted(); saveKH();
  }
  function khForm(edit) {
    var k = edit ? { name: KH.name, days: DAYS, start: S.cycleStart } : { name: '', days: 30, start: localISO() };
    openModal(edit ? 'تعديل الختمة الحالية' : 'ختمة جديدة',
      '<label class="note">اسم الختمة</label><input class="field" id="kfN" placeholder="مثلا: ختمة التدبر" value="' + esc(k.name) + '">' +
      '<div class="row"><label>المدة (أيام)</label><input class="field" style="width:100px" type="number" min="1" max="365" inputmode="numeric" id="kfD" value="' + k.days + '"></div>' +
      '<div class="chips" id="kfDQ">' + [7, 10, 15, 30, 60, 90].map(function (n) { return '<button class="chip' + (n === k.days ? ' on' : '') + '" data-n="' + n + '">' + n + '</button>'; }).join('') + '</div>' +
      '<p class="note" id="kfInfo"></p>' +
      '<div class="row"><label>تاريخ البدء</label><input class="field" style="width:auto" type="date" id="kfS" value="' + esc(k.start) + '"></div>' +
      (edit ? '<p class="note">تغيير المدة يعيد تقسيم المصحف، ويحتفظ بالصفحات التي قرأتها.</p>' : '') +
      '<div class="reader-nav"><button class="btn ghost" id="kfNo">رجوع</button><button class="btn primary" id="kfOk">' + (edit ? 'حفظ' : 'إنشاء وفتحها') + '</button></div>');
    function info() { var n = clampDays($('kfD').value); $('kfInfo').textContent = 'نحو ' + Math.round(TOTAL_PAGES / n * 10) / 10 + ' صفحة في اليوم (' + TOTAL_PAGES + ' صفحة على ' + n + ' يوما).'; }
    info(); $('kfD').oninput = info;
    $('kfDQ').onclick = function (e) { var c = e.target.closest('[data-n]'); if (!c) return; $('kfD').value = c.getAttribute('data-n'); $('kfDQ').querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === c); }); info(); };
    $('kfNo').onclick = showSettings;
    $('kfOk').onclick = function () {
      var nm = $('kfN').value.trim() || (edit ? KH.name : 'ختمة ' + (KHS.length + 2)), n = clampDays($('kfD').value), st = $('kfS').value || localISO();
      guard(function () {
        if (edit) { KH.name = nm; remapDays(n); S.cycleStart = st; LS.set('cycle_start', st); saveKH(); S.sel = null; render(); toast('حُفظت الختمة'); }
        else { KHS.push(packActive()); loadKh({ id: Date.now(), name: nm, days: n, start: st, completed: {}, read: [], last: null }); toast('بدأت «' + nm + '»'); }
        showSettings();
      });
    };
  }

  /* مؤشر الالتزام بالخطة : التأخر محسوب على الأيام الماضية (قبل اليوم) بالصفحات المقروءة فعلا */
  function pagesAr(n) { return n === 1 ? 'صفحة واحدة' : n === 2 ? 'صفحتان' : n <= 10 ? n + ' صفحات' : n + ' صفحة'; }
  function daysGen(n) { return n === 2 ? 'يومين' : daysAr(n); }
  function daysAr(n) { if (n === 1) return 'يوم واحد'; if (n === 2) return 'يومان'; if (n >= 3 && n <= 10) return n + ' أيام'; return n + ' يوما'; }
  var LAG_MISSED = [], LAG_INFO = null;
  function renderLag(cur) {
    if (!$('wBarBox')) return;
    var lag = 0, lagPages = 0, first = 0, el = elapsedDays(), od = overdueDays();
    for (var i = 1; i <= DAYS && i < el; i++) {
      var tp = dayPages(i), rp = isDone(i) ? tp : Math.min(tp, pagesRead(i));
      if (rp < tp) { lag += 1 - rp / tp; lagPages += tp - rp; if (!first) first = i; }
    }
    /* v2.22.0 — أي صفحة فائتة تُعدّ تأخرا (كان ما دون 5٪ من يوم يُهمَل فيظهر «اكتملت الختمة» مع صفحة ناقصة) */
    var T = totals(), full = T.pages >= TOTAL_PAGES;
    var lv = lagPages === 0 ? 0 : lag <= 1 ? 1 : lag <= 3 ? 2 : 3;
    var dd = Math.round(lag * 10) / 10, txt;
    var remDays = Math.max(0, DAYS - Math.max(el, 1) + 1), pace = remDays ? Math.ceil((TOTAL_PAGES - T.pages) / remDays) : 0;
    if (full) txt = '✓ اكتملت الختمة بحمد الله';
    else if (el < 1) txt = 'تبدأ الختمة بعد ' + daysGen(1 - el);
    else if (lv === 0) txt = isDone(cur) ? '✓ في الموعد — ورد اليوم مكتمل' : '✓ في الموعد';
    else txt = (lv === 3 ? '⚠ ' : '') + 'متأخر ' + (dd < 1 ? pagesAr(lagPages) + ' (أقل من ورد واحد)' : (dd === Math.round(dd) ? daysAr(dd) : dd + ' يوم') + ' · ' + pagesAr(lagPages)) + (od ? ' · انتهت مدة الختمة منذ ' + daysGen(od) : (pace ? ' · لتلحق: ' + pace + ' صفحة يوميا حتى نهاية الختمة' : ''));
    var box = $('wBarBox'); box.className = 'wbar lag' + lv;
    /* lv0 : barre pleine verte (à jour) ; sinon la longueur mesure le retard (15 jours ou plus = barre pleine) */
    $('wBar').style.width = (lv === 0 ? 100 : Math.max(8, Math.min(100, Math.round(lag / 15 * 100)))) + '%'; $('wBarT').textContent = txt;
    if (full) first = 0;
    var go = $('wLagGo'); go.hidden = !first; if (first) { go.textContent = 'ابدأ الاستدراك ← ورد اليوم ' + first; go.onclick = function () { openReader(first); }; }
    /* v2.30.0 — التأخر في سطر واحد هادئ بلون ذهبي تحت بطاقة الورد؛ ولمسه يفتح التفاصيل (الأيام الفائتة والاستدراك) */
    var ln = $('wLagLine'), late = !full && el >= 1 && lv > 0;
    LAG_INFO = { txt: txt, first: first, lagPages: lagPages, dd: dd, pace: pace, od: od };
    box.hidden = late; if (ln) {
      ln.hidden = !late;
      if (late) ln.innerHTML = '<span class="wl-i"><svg class="ico"><use href="#i-hourglass"/></svg></span><span class="wl-t">' + (od ? 'انتهت مدة الختمة منذ ' + daysGen(od) + ' · بقي ' + pagesAr(lagPages) : 'عليك ' + (dd < 1 ? pagesAr(lagPages) : daysAr(Math.round(dd))) + (pace ? ' — تلحق بـ ' + pace + ' صفحة يوميا' : '')) + '</span><span class="wl-go">تدارك ›</span>';
    }
  }
  function lagSheet() {
    var I = LAG_INFO; if (!I) return;
    openModal('⏳ التأخر في الختمة',
      '<p class="lg-txt">' + esc(String(I.txt).replace(/^⚠ /, '')) + '</p>' +
      (LAG_MISSED.length ? '<p class="note">الأيام الفائتة في هذه الختمة (' + LAG_MISSED.length + '): المس يوما لتراه.</p><div class="lg-days">' + LAG_MISSED.map(function (x) { return '<button class="chip" data-lgd="' + x + '">' + x + '</button>'; }).join('') + '</div>' : '') +
      (I.first ? '<button class="btn primary" id="lgGo" style="width:100%;margin-top:12px">📖 ابدأ الاستدراك ← ورد اليوم ' + I.first + '</button>' : '') +
      '<p class="note">يُحسب التأخر بالصفحات المقروءة فعلا في الأيام الماضية، لا يدخل فيه ورد اليوم.</p>');
    $('mBody').querySelectorAll('[data-lgd]').forEach(function (b) { b.onclick = function () { closeModal(); selectDay(+b.getAttribute('data-lgd')); }; });
    if ($('lgGo')) $('lgGo').onclick = function () { closeModal(); openReader(I.first); };
  }
  function toggleDay(d, after) {
    if (isDone(d)) {
      guard(function () { confirmBox('إلغاء تسجيل ورد اليوم ' + d + '؟', function () { S.completed['day_' + d] = []; saveCompleted(); var r = dayRange(d); var n0 = 0; for (var q = r.start; q <= r.end; q++) { if (READ[q]) n0++; delete READ[q]; } saveRead(); var td = ACT[localISO()]; if (td && td.p) actAdd('p', -Math.min(td.p, n0)); patchPrev(d, false); render(); }); });
      return;
    }
    /* v2.31.0 — «تمّ ورد اليوم» محمي (طلب 25/12/2026) : لمسة خاطئة لا تُتمّ الورد؛ نافذة تأكيد، وزرّ التأكيد لا يعمل إلا بعد ثانية ونصف */
    var rg = dayRange(d), nx = doneTarget(d);
    openModal('تأكيد إتمام الورد',
      '<p>هل قرأت <b>الورد ' + arNum(d) + '</b> كاملا (ص ' + arNum(rg.start) + '–' + arNum(rg.end) + ')؟</p>' +
      '<p class="note">يُعدّ هذا الورد وحده مقروءا' + (nx == null ? '، ويبقى موضعك 🔖 كما هو' : nx <= TOTAL_PAGES ? '، وينتقل موضعك 🔖 إلى أول صفحة لم تقرأها (ص ' + arNum(nx) + ')' : '') + '. هذا الزرّ لمن قرأ في مصحف ورقي؛ وإن قرأت في التطبيق فيكفي أن تسجّل موضعك بـ🔖.</p>' +
      '<div class="reader-nav"><button class="btn ghost" id="dnNo">إلغاء</button><button class="btn primary" id="dnYes" disabled>نعم، قرأته كاملا</button></div>');
    setTimeout(function () { var y = $('dnYes'); if (y) y.disabled = false; }, 1500);
    $('dnNo').onclick = closeModal;
    $('dnYes').onclick = function () { closeModal(); markDayDone(d); if (after) after(); };
  }
  /* v2.36.1 — «تمّ» يضيف صفحات ورده وحدها : لا يمحو وردا أُتمّ بعده، ولا يعدّ ما فات قبله مقروءا (تدقيق 28/12/2026).
     والموضع، إن كان داخل هذا الورد أو لم يُسجَّل بعد، ينتقل إلى أول صفحة غير مقروءة بعده */
  function doneTarget(d) {
    var r = dayRange(d); if (!recNone() && !(REC.page >= r.start && REC.page <= r.end)) return null;
    var p = r.end + 1; while (p <= TOTAL_PAGES && pageDone(p)) p++;
    if (p > TOTAL_PAGES) { for (var q = 1; q <= TOTAL_PAGES; q++) if ((q < r.start || q > r.end) && !pageDone(q)) return q; }
    return p;
  }
  /* إتمام ورد أو إلغاؤه دون نقل الموضع : يُكتب في لقطات التراجع أيضا، فلا يضيع بالتراجع عن علامة أقدم منه */
  function patchPrev(d, on) {
    var r = dayRange(d); RECLOG.forEach(function (x) {
      if (!x.prev) return; var m = {}; (x.prev.read || []).forEach(function (q) { m[q] = 1; }); for (var q = r.start; q <= r.end; q++) { if (on) m[q] = 1; else delete m[q]; }
      x.prev.read = Object.keys(m).map(Number); x.prev.completed = x.prev.completed || {}; x.prev.completed['day_' + d] = on ? PRAYERS.slice() : [];
    }); LS.set('mk_rec_log', JSON.stringify(RECLOG));
  }
  function markDayDone(d) {
    var np = doneTarget(d), prev = snapRead(), r = dayRange(d);
    for (var q = r.start; q <= r.end; q++) READ[q] = 1;
    S.completed['day_' + d] = PRAYERS.slice(); saveCompleted(); saveRead();
    S.log[localISO()] = d; LS.set('mk_log', JSON.stringify(S.log));
    if (np != null) setRec({ page: np, k: null }, 'done', prev); else patchPrev(d, true);
    render();
    if (totals().days === DAYS) {
      confirmBox('اكتملت الختمة بحمد الله. هل تريد حفظها في السجل وبدء ختمة جديدة؟', function () { archiveNow(); whenClear(function () { shareInvite('k'); }); }, 'حفظ الختمة');
    } else { toast('تقبّل الله — تمّ ورد اليوم ' + d); if (totals().days >= 3) whenClear(function () { shareInvite('w'); }); }
  }
  /* v2.27.0 — دعوة لطيفة إلى نشر التطبيق : مرة واحدة بعد ثالث ورد مكتمل، ومرة عند تمام الختمة؛ لا إلحاح */
  /* تنتظر الدعوة حتى تختفي الأشرطة والإشعارات والنوافذ، فلا تتداخل معها */
  function whenClear(fn, tries) {
    tries = tries || 0; var rb = $('recBan');
    var clear = (!rb || rb.hidden) && $('toast').hidden && $('modal').hidden;
    if (clear && tries > 2) return fn();
    if (tries < 40) setTimeout(function () { whenClear(fn, tries + 1); }, 500);
  }
  function shareInvite(kind) {
    var key = 'mk_inv_' + kind; if (LS.get(key) || !window.__ABOUT) return;
    LS.set(key, String(Date.now()));
    openModal('🤲 الدالّ على الخير كفاعله',
      '<p class="inv-lead">' + (kind === 'k' ? 'بارك الله لك في ختمتك.' : 'تقبّل الله وردك.') + ' إن نفعك هذا التطبيق، فلعلّ غيرك ينتفع به أيضا، ولك مثل أجره بإذن الله.</p>' +
      '<p class="note">قال النبي ﷺ: «مَن دلَّ على خيرٍ فله مثلُ أجرِ فاعلِه» (رواه مسلم).</p>' +
      '<button class="btn primary" id="invGo" style="width:100%">📤 شارك التطبيق</button>' +
      '<button class="btn ghost" id="invNo" style="width:100%;margin-top:8px">ليس الآن</button>');
    $('invGo').onclick = function () {
      var t = window.__ABOUT.text; closeModal();
      if (navigator.share) navigator.share({ title: 'ختمة مامين', text: t }).catch(function () { });
      else window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
    };
    $('invNo').onclick = closeModal;
  }

  /* ---------- lecteur Warsh ---------- */
  /* v2.24.0 — نص المصحف (مجمع الملك فهد، ورش الإصدار 10) مستضاف مع التطبيق نفسه؛ والنسخة على jsDelivr احتياط */
  var QD = '/qd/warsh/', CDN = 'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@281dbbe8eed1370daa5a023b6cd81655cbfd6473/warsh/';
  var allRows = null, allPromise = null;
  function loadAll() {
    if (allRows) return Promise.resolve(allRows);
    if (!allPromise) {
      allPromise = fetch(QD + 'data/warshData_v10.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .catch(function () { return fetch(CDN + 'data/warshData_v10.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); })
        .then(function (j) {
          /* [صفحة، سورة، آية، نص، سطر البداية، سطر النهاية، الصفحة كما في المصدر (مثل 85-86 للآية الممتدة على صفحتين)] */
          allRows = j.map(function (x) { return [parseInt(String(x.page).split('-')[0], 10), x.sura_no, x.aya_no, String(x.aya_text).trim(), x.line_start, x.line_end, String(x.page)]; });
          return allRows;
        })
        .catch(function (e) { allPromise = null; throw e; });
    }
    return allPromise;
  }
  function loadDay(d) {
    var r = dayRange(d);
    return loadAll().then(function (rows) { return rows.filter(function (a) { return a[0] >= r.start && a[0] <= r.end; }); });
  }
  function ayaHTML(text) {
    var m = String(text).match(/^([\s\S]*?)[\u00a0\s]*([\u0660-\u0669]+)\s*$/);
    if (!m) return esc(text);
    return esc(m[1]) + '\u00a0<span class="ano">' + esc(m[2]) + '</span>';
  }
  function openReader(d, gotoPage) {
    var r = dayRange(d); curDay = d; stopScroll();
    $('rTitle').textContent = 'اليوم ' + d + ' · ص ' + r.start + '–' + r.end;
    $('rBody').innerHTML = '<div class="loading">جارٍ تحميل الورد…</div>';
    $('reader').hidden = false; document.body.style.overflow = 'hidden';
    applyFont(); askWake(); $('rSpeed').textContent = S.speed; $('rPage').textContent = ''; $('rEdgeP').textContent = ''; applyCont();
    /* v2.23.0 — القراءة بملء الشاشة في كل أوضاع العرض؛ لسان الحافة يُظهر الأشرطة والإعدادات. تغيير العرض من الشريط يُبقي حالته */
    var fsOn = keepFs == null ? true : keepFs; keepFs = null; $('reader').classList.toggle('fs', fsOn); $('rEdge').classList.toggle('open', !fsOn); if (!fsOn) rAH.arm(); else rAH.cancel();
    loadDay(d).then(function (rows) {
      var html = '', page = null, buf = '', psura = null;
      /* v2.17.0 — رأس كل صفحة : السورة والجزء والحزب (جدول quran-meta لورش، مطابق لترقيم مجمع الملك فهد صفحةً صفحة) */
      function phead(p, s) {
        var m = S.pm && S.pm[p - 1]; /* v2.30.0 — ربع الحزب ونصفه وثلاثة أرباعه بالكلمات بدل ¼ ½ ¾ */
        return '<div class="qp-head"><span>سورة ' + esc(S.meta ? S.meta.suras[s] : s) + '</span>' + (m ? '<span>الجزء ' + arNum(m[1]) + ' · ' + ['الحزب ', 'ربع الحزب ', 'نصف الحزب ', 'ثلاثة أرباع الحزب '][(m[3] - 1) % 4] + arNum(m[2]) + '</span>' : '') + '</div>';
      }
      function flush() { if (page != null) html += '<section class="qpage" data-p="' + page + '">' + phead(page, psura) + '<div class="qtext">' + buf + '</div><div class="pno">صفحة ' + arNum(page) + '</div></section>'; buf = ''; }
      rows.forEach(function (a) {
        if (a[0] !== page) { flush(); page = a[0]; psura = a[1]; }
        if (a[2] === 1) {
          buf += '</div><div class="surah-h">سورة ' + esc(S.meta ? S.meta.suras[a[1]] : a[1]) + '</div>' + (a[1] !== 9 ? '<div class="basmala">' + BASMALA + '</div>' : '') + '<div class="qtext">';
        }
        buf += '<span class="aya" data-k="' + a[1] + ':' + a[2] + '" data-p="' + a[0] + '">' + ayaHTML(a[3]) + '</span> ';
      });
      flush();
      var done = isDone(d);
      html += '<div class="reader-end">' +
        (d >= DAYS ?
          /* v2.22.0 — آخر ورد من الختمة : تمام الختمة ودعاؤها والختمة الجديدة بدل «اليوم التالي» */
          '<div class="kh-end"><div class="kh-end-t">🌙 آخر ورد من الختمة</div>' +
          '<button class="btn ' + (done ? 'done on' : 'primary') + '" id="rDone">' + (done ? '✓ تمّت الختمة بحمد الله' : '✓ تمّت الختمة') + '</button>' +
          '<button class="btn gold" id="rKhatm"><svg class="ico"><use href="#i-hands"/></svg> دعاء ختم القرآن</button>' +
          '<button class="btn ghost" id="rNewKh">📿 ابدأ ختمة جديدة</button>' +
          '<div class="reader-nav"><button class="btn ghost" id="rPrev"' + (d <= 1 ? ' disabled' : '') + '>اليوم السابق</button></div></div>'
        :
          '<button class="btn ' + (done ? 'done on' : 'primary') + '" id="rDone">' + (done ? '✓ هذا الورد مكتمل' : '✓ تمّ ورد اليوم ' + d) + '</button>' +
          '<div class="reader-nav"><button class="btn ghost" id="rPrev"' + (d <= 1 ? ' disabled' : '') + '>اليوم السابق</button><button class="btn ghost" id="rNext">اليوم التالي</button></div>') +
        '<p class="note">النص: مجمع الملك فهد لطباعة المصحف الشريف — رواية ورش عن نافع، الإصدار 10. ترقيم الصفحات وفق مصحف المدينة برواية ورش (604 صفحات).</p></div>';
      if (window.__LIVETS && window.__LIVETS.isOn() && window.__LIVETS.adapter() === LIVE_MUSHAF) { window.__LIVETS.stop(true); toast('توقّف التسميع المباشر لتغيّر العرض'); }
      $('rBody').innerHTML = html.replace(/<div class="qtext"><\/div>/g, ''); MW = null; revTo = -1; if ($('rBody').classList.contains('masked')) wordify(); markRecAya();
      $('rBody').scrollTop = 0; $('rBody').scrollLeft = 0;
      var post = function () {
      if (gotoPage) scrollToPage(gotoPage);
      if (pendingAya) { var ak = pendingAya; pendingAya = null; var el = $('rBody').querySelector('.aya[data-k="' + ak + '"]'); if (el) { if (pendingResume || el.getBoundingClientRect().height > $('rBody').clientHeight * 0.7) { anchorAya(el); } else el.scrollIntoView({ block: 'center', inline: 'nearest' }); el.classList.add('aya-flash'); setTimeout(function () { el.classList.remove('aya-flash'); }, 2600); } }
      if (pendingResume) { var pr = pendingResume; pendingResume = false; toast('🔖 فتحت عند موضعك: ' + lastLabel(pr)); }
      saveLast(); readerProg(); footPage(); paintNotes(); markRecAya();
      };
      if (S.view === 'print') printify(rows).then(post, post); else post();
      $('rDone').onclick = function () { if (!isDone(d)) toggleDay(d, closeReader); };
      $('rPrev').onclick = function () { if (d > 1) { openReader(d - 1); } };
      if ($('rNext')) $('rNext').onclick = function () { if (d < DAYS) { openReader(d + 1); } };
      if ($('rKhatm')) $('rKhatm').onclick = function () { showKhatm(); };
      if ($('rNewKh')) $('rNewKh').onclick = function () { closeReader(); setTimeout(archiveNow, 200); };
    }).catch(function (e) {
      try { console.error("reader-load", e && (e.stack || e)); } catch (x) { }
      $('rBody').innerHTML = '<div class="loading">تعذّر تحميل نص الورد. تحقق من الاتصال ثم أعد المحاولة؛ بعد أول تحميل يعمل الورد دون اتصال.</div>';
    });
  }
  /* v2.21.0 — تثبيت الآية في أعلى الشاشة : يُعاد الضبط بعد تحميل الخطوط وتغيّر التخطيط، ما لم تحرّك الصفحة بنفسك */
  function anchorAya(el) {
    var bb = $('rBody'), stop = false, mine = 0;
    function put() {
      if (stop || !el.isConnected || $('reader').hidden) return;
      var sc = el.closest('.qpage'), slide = bb.classList.contains('slide') && sc, box = slide ? sc : bb;
      var d = el.getBoundingClientRect().top - box.getBoundingClientRect().top - 40;
      if (slide) { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
      if (Math.abs(d) > 2) { mine = Date.now(); box.scrollTop = Math.max(0, box.scrollTop + d); }
    }
    function user() { if (Date.now() - mine > 250) stop = true; }
    ['touchstart', 'wheel', 'keydown'].forEach(function (ev) { bb.addEventListener(ev, function f() { stop = true; bb.removeEventListener(ev, f); }, { passive: true }); });
    bb.addEventListener('scroll', user, { passive: true });
    put(); [120, 400, 900, 1600, 2600].forEach(function (t) { setTimeout(put, t); });
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(put, 30); }); } catch (e) { }
    setTimeout(function () { stop = true; bb.removeEventListener('scroll', user); }, 3200);
  }
  function closeReader() { /* v2.36.1 — الميكروفون يُغلق مع المصحف */ (function () { var L = window.__LIVETS; if (L && L.isOn() && L.adapter() === LIVE_MUSHAF) L.stop(true); })(); var pos0 = null; try { pos0 = curPos(); } catch (e) { } if (readerApi.closeHook) try { readerApi.closeHook(); } catch (e) { } saveLast(); stopScroll(); setRHide(false); closeLoupe(); releaseWake(); $('reader').hidden = true; document.body.style.overflow = ''; render();  /* v2.21.0 — بطلب أحمد (22:36) : لا سؤال عند الإغلاق ؛ التسجيل بزر 🔖 أو من نافذة الآية فقط */ }
  var QFONTS = { k: 'خط مجمع الملك فهد (ورش)', s: 'شهرزاد — واضح على الآيفون', a: 'أميري قرآن' };
  /* Safari (iPhone/iPad/Mac) ne place pas les signes du خط مجمع الملك فهد pour ورش : شهرزاد par défaut sur Apple */
  var IS_APPLE = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && !/Chrome|CriOS|Android/.test(navigator.userAgent) || (/iPhone|iPad|iPod/.test(navigator.userAgent));
  S.qf = LS.get('mk_qfont') || (IS_APPLE ? 's' : 'k'); if (!QFONTS[S.qf]) S.qf = 's';
  function applyQFont() { document.documentElement.setAttribute('data-qf', S.qf); }
  function setQFont(k) { if (!QFONTS[k]) return; S.qf = k; LS.set('mk_qfont', k); applyQFont(); }
  applyQFont();
  /* v2.19.0 — المظهر : تلقائي (يتبع الهاتف) أو نهاري أو ليلي، للتطبيق كله ؛ والمصحف يتبعه */
  S.theme = LS.get('mk_theme') || (LS.get('mk_night') === '1' ? 'night' : 'day'); if (!/^(auto|day|night)$/.test(S.theme)) S.theme = 'day';
  var MQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function isDark() { return S.theme === 'night' || (S.theme === 'auto' && !!(MQ && MQ.matches)); }
  function applyTheme() {
    var d = isDark(); S.night = d;
    document.documentElement.classList.toggle('dark', d);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', d ? '#0d1712' : '#0b3d2e');
    if ($('reader')) $('reader').classList.toggle('night', d);
  }
  function setTheme(t) { S.theme = t; LS.set('mk_theme', t); LS.set('mk_night', t === 'night' ? '1' : '0'); applyTheme(); }
  if (MQ && MQ.addEventListener) MQ.addEventListener('change', function () { if (S.theme === 'auto') applyTheme(); });
  applyTheme();
  function applyFont() { document.documentElement.style.setProperty('--qfs', S.font + 'px'); applyTheme(); }
  /* ---------- outils du lecteur : position, signets, defilement, veille ---------- */
  var curDay = null, scrollTimer = null, scrollAcc = 0, wake = null, saveT = null;
  /* v2.22.0 — حساب الموضع الموحّد : الآية التي تحت سطر القراءة (90 بكسل تحت أعلى المصحف)، من عناصر الآيات نفسها لا من إطارات الصفحات.
     كانت الصفحة تُحسب من إطاراتها، فتخطئ في «القراءة المتصلة» على الآيفون (الإطار سطري فيُعاد دائما آخر صفحة 604). */
  function slideSec() {
    var body = $('rBody'), br = body.getBoundingClientRect(), secs = body.querySelectorAll('.qpage'), best = -1, out = null;
    for (var k = 0; k < secs.length; k++) { var rr = secs[k].getBoundingClientRect(), ov = Math.min(rr.right, br.right) - Math.max(rr.left, br.left); if (ov > best) { best = ov; out = secs[k]; } }
    return out;
  }
  /* الموضع = أول آية تبدأ في أول سطر ظاهر (ظهوره 60٪ فأكثر) أعلى المصحف ؛ فإن لم تبدأ فيه آية فالآية التي يظهر منها ذلك السطر.
     يُحسب من مستطيلات أسطر الآيات نفسها (getClientRects)، فيصلح للخط الكبير والقراءة المتصلة وصفحات المطبوع. */
  function readingAya() {
    var body = $('rBody'); if (!body || $('reader').hidden) return null;
    var br = body.getBoundingClientRect(); if (!br.height) return null;
    var scope = body;
    if (body.classList.contains('slide')) { scope = slideSec(); if (!scope) return null; }
    var ay = scope.querySelectorAll('.aya[data-k][data-p]'), Y = null, owner = null, prevK = null;
    for (var i = 0; i < ay.length; i++) {
      var el = ay[i], k = el.getAttribute('data-k'), isStart = k !== prevK; prevK = k;
      var rs = el.getClientRects();
      for (var j = 0; j < rs.length; j++) {
        var r = rs[j]; if (!r.width || !r.height) continue;
        if (r.right < br.left || r.left > br.right) continue;
        if (r.bottom - br.top < 0.6 * r.height) continue;
        if (Y === null) { Y = r.top; owner = el; }
        if (r.top > Y + 8) return owner ? { el: owner, k: owner.getAttribute('data-k'), page: +owner.getAttribute('data-p') } : null;
        if (isStart && j === 0) return { el: el, k: k, page: +el.getAttribute('data-p') };
      }
    }
    return owner ? { el: owner, k: owner.getAttribute('data-k'), page: +owner.getAttribute('data-p') } : null;
  }
  function pageInView() {
    var body = $('rBody');
    if (body.classList.contains('slide')) { var sc = slideSec(); return sc ? +sc.getAttribute('data-p') : null; }
    var R = readingAya(); if (R) return R.page;
    var secs = body.querySelectorAll('.qpage'); return secs.length ? +secs[0].getAttribute('data-p') : null;
  }
  /* v2.19.0 — موضع المتابعة بالآية : أول آية ظاهرة في أعلى الشاشة من الصفحة الحالية */
  function topAya(p) { var R = readingAya(); return R && (!p || R.page === p) ? R.k : null; }
  function lastLabel(L) {
    if (!L || !L.page) return '';
    if (L.k) { var k = L.k.split(':'); return 'سورة ' + (S.meta ? S.meta.suras[+k[0]] : k[0]) + ' · الآية ' + arNum(+k[1]) + ' · ص ' + arNum(L.page); }
    return 'ص ' + arNum(L.page) + ' (' + suraOfPage(L.page) + ')';
  }
  /* v2.20.0 — المتابعة بالترتيب : نقطة المتابعة هي أول صفحة غير مقروءة في ترتيب الأوراد (frontier).
     لا يغيّرها فتح ورد لاحق أو سابق خطأً ؛ ويُحفظ موضع الآية فقط إذا كان عند هذه النقطة. */
  function frontier() {
    for (var d = 1; d <= DAYS; d++) { if (isDone(d)) continue; var r = dayRange(d); for (var p = r.start; p <= r.end; p++) if (!READ[p]) return { day: d, page: p }; }
    return null;
  }
  /* v2.22.0 — frontier و resumeTarget لا يُستعملان إلا لنقل الموضع القديم إلى mk_rec عند أول تشغيل */
  function resumeTarget() {
    var f = frontier();
    if (!f) return S.last && S.last.page ? S.last : null;
    if (f.page === 1 && !(S.last && S.last.page)) return null;
    if (S.last && S.last.page && S.last.page >= f.page - 1 && S.last.page <= f.page) return S.last;
    return { day: f.day, page: f.page, k: null };
  }
  /* v2.21.0 — «سجّل قراءتي إلى هنا» : موضع الورد الثابت (mk_rec).
     لا يتغير إلا بتسجيلك، وتسجيله يعدّ ما بينه وبين الموضع السابق مقروءا (انظر applyRec). «اقرأ الورد» يفتح عنده دائما.
     ألغي الحساب التلقائي بالتخمين (مدة بقاء الصفحة). سجل التسجيلات mk_rec_log مع إمكان التراجع عن الأخير. */
  var REC = LS.json('mk_rec', null), RECLOG = LS.json('mk_rec_log', []);
  if (!Array.isArray(RECLOG)) RECLOG = [];
  if (!REC) { try { var RT0 = resumeTarget(); if (RT0 && RT0.page) { REC = { page: RT0.page, k: RT0.k || null, t: RT0.t || Date.now(), mig: 1 }; LS.set('mk_rec', JSON.stringify(REC)); } } catch (e) { } }
  function ayOrd(k) { if (!k) return 0; var a = k.split(':'); return (+a[0]) * 1000 + (+a[1]); }
  function recCmp(a, b) { if (!a) return b ? -1 : 0; if (!b) return 1; return a.page !== b.page ? a.page - b.page : ayOrd(a.k) - ayOrd(b.k); }
  function recLabel(R) { return R ? lastLabel(R) : ''; }
  function recWhen(t) { var d = new Date(t || Date.now()); return WEEKDAYS[d.getDay()] + ' ' + d.getDate() + ' ' + GMONTHS[d.getMonth()] + ' · ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function wirdPages() { return Math.ceil(TOTAL_PAGES / DAYS); }
  function recLabelFull(R) { return R ? lastLabel(R) + ' · الورد ' + arNum(dayOfPage(Math.min(R.page, TOTAL_PAGES))) : ''; }
  var recBanT = null;
  function recBanner(html, undo) {
    var b = $('recBan'); if (!b) { b = document.createElement('div'); b.id = 'recBan'; b.className = 'rec-ban'; document.body.appendChild(b); }
    b.innerHTML = '<span>' + html + '</span>' + (undo ? '<button id="recBanUndo">↩ تراجع</button>' : '');
    b.hidden = false; b.classList.remove('out');
    if (undo) { var ub = $('recBanUndo'); ub.disabled = true; setTimeout(function () { ub.disabled = false; }, 1200); ub.onclick = function () { b.hidden = true; askUndoRec(); }; }
    clearTimeout(recBanT); recBanT = setTimeout(function () { b.classList.add('out'); setTimeout(function () { b.hidden = true; }, 300); }, undo ? 7000 : 4000);
  }
  /* v2.24.0 — خلفية ذهبية خفيفة خلف آية الورد المسجّلة كلها (لا يُضاف شيء إلى النص)، تنتقل مع كل تسجيل وتراجع */
  function markRecAya() {
    try {
      var B = $('rBody'); if (!B) return;
      B.querySelectorAll('.rec-aya').forEach(function (x) { x.classList.remove('rec-aya'); });
      if (REC && REC.k) B.querySelectorAll('.aya[data-k="' + REC.k + '"]').forEach(function (x) { x.classList.add('rec-aya'); });
    } catch (e) { }
  }
  /* v2.36.1 — التسجيل يغيّر ما بين الموضعين فقط (كان يعيد بناء الختمة كلها من موضع واحد، فيمحو أورادا أُتمّت بعده) :
     إلى الأمام : ما بين الموضعين مقروء، أو ما قبل الموضع من ورده وحده إن قال المستخدم إنه لم يقرأ ما بينهما (skip)؛
     إلى الخلف : ما بين الموضعين غير مقروء. وما وراء ذلك لا يُمسّ */
  function snapRead() { return { rec: REC, read: S.readPages ? S.readPages.slice() : Object.keys(READ).map(Number), completed: JSON.parse(JSON.stringify(S.completed || {})) }; }
  function pageDone(p) { return !!READ[p] || isDone(dayOfPage(p)); }
  function recNone() { return !REC || (!!REC.mig && REC.page === 1 && !REC.k); }
  function unreadIn(a, b) { var n = 0; for (var p = Math.max(1, a); p <= Math.min(b, TOTAL_PAGES); p++) if (!pageDone(p)) n++; return n; }
  function doneIn(a, b) { var o = []; for (var d = 1; d <= DAYS; d++) { var r = dayRange(d); if (isDone(d) && r.end >= a && r.start <= b) o.push(d); } return o; }
  function applyRec(R, why, skip) {
    var prev = snapRead(), from = recNone() ? 1 : REC.page, q, d, r;
    if (R.page >= from) { for (q = skip ? Math.max(from, skip === true ? dayRange(dayOfPage(R.page)).start : skip) : from; q < R.page; q++) READ[q] = 1; }
    else if (why !== 'pray') for (d = 1; d <= DAYS; d++) { /* الصلاة لا تمحو مقروءا أبدا : من صلّى بعد تمام الختمة يبدأ من موضع أقدم */
      r = dayRange(d); if (r.end < R.page || r.start >= from) continue;
      if (isDone(d)) for (q = r.start; q <= r.end; q++) READ[q] = 1; /* ورد أُتمّ بالزرّ : تبقى صفحاته التي خارج المدى */
      for (q = Math.max(r.start, R.page); q <= Math.min(r.end, from - 1); q++) delete READ[q];
      S.completed['day_' + d] = [];
    }
    for (d = 1; d <= DAYS; d++) if (!isDone(d) && readCount(d) >= dayPages(d)) S.completed['day_' + d] = PRAYERS.slice();
    saveCompleted(); saveRead(); lastReadN = null;
    setRec(R, why, prev);
  }
  function setRec(R, why, prev) {
    REC = { page: R.page, k: R.k || null, t: Date.now() }; LS.set('mk_rec', JSON.stringify(REC));
    S.last = { day: dayOfPage(R.page), page: R.page, k: R.k || null, t: REC.t }; LS.set('mk_last', JSON.stringify(S.last));
    RECLOG.unshift({ page: REC.page, k: REC.k, t: REC.t, why: why || '', prev: prev });
    RECLOG = RECLOG.slice(0, 30); RECLOG.forEach(function (x, i) { if (i >= 5) delete x.prev; });
    LS.set('mk_rec_log', JSON.stringify(RECLOG));
    render(); try { if (!$('reader').hidden) readerProg(); } catch (e) { }
    try { if (R.el) { R.el.classList.add('aya-flash'); setTimeout(function () { R.el.classList.remove('aya-flash'); }, 1400); } } catch (e) { }
    try { if (window.__HAP) window.__HAP(20); } catch (e) { }
    markRecAya();
    recBanner('🔖 سُجّل: <b>' + esc(recLabelFull(REC)) + '</b>', true);
  }
  /* v2.22.0 — التراجع محمي : نافذة تذكر الموضع الحالي والموضع الذي يُعاد إليه، وزر التأكيد لا يعمل إلا بعد ثانيتين، ورمز القفل إن كان مفعّلا */
  function askUndoRec() {
    var e = RECLOG[0]; if (!e || !e.prev) { toast('لا يوجد تسجيل يمكن التراجع عنه', 'error'); return; }
    guard(function () {
      openModal('↩ التراجع عن آخر تسجيل',
        '<p>موضعك الآن: <b>' + esc(recLabel(REC)) + '</b></p>' +
        '<p>سيعود إلى: <b>' + (e.prev.rec ? esc(recLabel(e.prev.rec)) : 'بداية الختمة') + '</b></p>' +
        '<p class="note">تعود الصفحات والأوراد المقروءة إلى ما كانت عليه قبل هذا التسجيل.</p>' +
        '<div class="reader-nav"><button class="btn primary" id="unNo">إبقاء الموضع</button><button class="btn ghost" id="unYes" disabled>↩ تراجع (2)</button></div>');
      var n = 2, y = $('unYes'), tm = setInterval(function () { n--; if (!document.body.contains(y)) { clearInterval(tm); return; } if (n > 0) y.textContent = '↩ تراجع (' + arNum(n) + ')'; else { clearInterval(tm); y.disabled = false; y.textContent = '↩ نعم، تراجع'; } }, 1000);
      $('unNo').onclick = function () { clearInterval(tm); closeModal(); };
      y.onclick = function () { if (y.disabled) return; clearInterval(tm); closeModal(); undoRec(); };
    });
  }
  function undoRec() {
    var e = RECLOG[0]; if (!e || !e.prev) { toast('لا يوجد تسجيل يمكن التراجع عنه', 'error'); return; }
    READ = {}; (e.prev.read || []).forEach(function (p) { READ[p] = 1; }); saveRead(); lastReadN = null;
    S.completed = e.prev.completed || {}; saveCompleted();
    REC = e.prev.rec || null; LS.set('mk_rec', JSON.stringify(REC));
    if (REC) { S.last = { day: dayOfPage(REC.page), page: REC.page, k: REC.k, t: REC.t }; LS.set('mk_last', JSON.stringify(S.last)); }
    RECLOG.shift(); LS.set('mk_rec_log', JSON.stringify(RECLOG)); markRecAya();
    render(); toast('↩ رجع الموضع إلى: ' + (REC ? recLabel(REC) : 'بداية الختمة'));
  }
  /* تسجيل موضع : إذا كان قبل الموضع المسجّل يُطلب التأكيد */
  function recordAt(R, why) {
    if (!R || !R.page || !R.k) { toast('تعذّر تحديد الآية تحت سطر القراءة؛ حرّك الصفحة قليلا ثم أعد الضغط', 'error'); return; }
    if (REC && recCmp(R, REC) === 0) { recBanner('🔖 موضعك مسجّل هنا أصلا: <b>' + esc(recLabelFull(REC)) + '</b>', false); return; }
    var from = recNone() ? 1 : REC.page, none = recNone();
    if (R.page < from) {
      var ds = doneIn(R.page, from - 1);
      if (ds.length || from - R.page > wirdPages()) {
        confirmBox('انتبه: هذا الموضع قبل موضعك المسجّل.<br>المسجّل الآن: <b>' + esc(recLabelFull(REC)) + '</b><br>الجديد: <b>' + esc(recLabelFull(R)) + '</b><br>ستُعدّ الصفحات بينهما غير مقروءة' + (ds.length ? '، وفيها ' + (ds.length === 1 ? 'الورد ' + arNum(ds[0]) + ' المكتمل' : 'أوراد مكتملة (' + (ds.length > 6 ? arNum(ds[0]) + '–' + arNum(ds[ds.length - 1]) : ds.map(arNum).join('، ')) + ')') : '') + '. هل تريد تسجيل الجديد؟', function () { applyRec(R, why); }, 'نعم، سجّل', true);
        return;
      }
    } else {
      /* أول تسجيل، أو قفزة أبعد من ورد، وقبلها صفحات لم تُقرأ : لا تُعدّ مقروءة إلا بجواب المستخدم */
      var ws = dayRange(dayOfPage(R.page)).start, gap = unreadIn(from, ws - 1);
      if (gap && (none || R.page - from > wirdPages())) { askGap(R, why, from, ws - 1, gap); return; }
    }
    applyRec(R, why);
  }
  function askGap(R, why, a, b, gap) {
    openModal('🔖 هل قرأت ما قبله؟',
      '<p>الموضع الجديد: <b>' + esc(recLabelFull(R)) + '</b></p>' +
      '<p>قبله ' + pagesAr(gap) + ' لم تُسجَّل قراءتها (ص ' + arNum(a) + '–' + arNum(b) + '). هل قرأتها؟</p>' +
      '<button class="btn primary" id="gpYes" style="width:100%">نعم، قرأتها كلها</button>' +
      '<button class="btn ghost" id="gpNo" style="width:100%;margin-top:8px">لا، سجّل موضعي هنا فقط</button>' +
      '<button class="btn ghost" id="gpX" style="width:100%;margin-top:8px">إلغاء</button>' +
      '<p class="note">إن أجبت بـ«لا» بقيت تلك الصفحات لتستدركها، ولا يُعدّ مقروءا إلا ما قبل موضعك من ورده.</p>');
    $('gpYes').onclick = function () { closeModal(); applyRec(R, why); };
    $('gpNo').onclick = function () { closeModal(); applyRec(R, why, true); };
    $('gpX').onclick = closeModal;
  }
  /* الضغطة المطوّلة على 🔖 : العلامات الدائمة */
  function openMarkMenu() {
    var pos = curPos();
    openModal('🔖 العلامات', '<p class="note">الضغطة العادية على 🔖 تسجّل موضع وردك، وهو نفسه موضعك في الصلاة.' + (REC ? '<br>المسجّل الآن: <b>' + esc(recLabelFull(REC)) + '</b>' : '') + '</p>' +
      '<div class="mm-acts">' + (pos ? '<button class="btn primary" id="mmRec">🔖 سجّل موضع الورد هنا<br><small>' + esc(recLabelFull(pos)) + '</small></button><button class="btn ghost" id="mmMark">🔖 علامة دائمة باسم هنا</button>' : '') +
      '<button class="btn ghost" id="mmList">📑 علاماتي (' + arNum(S.marks.length) + ')</button></div>');
    if ($('mmRec')) $('mmRec').onclick = function () { closeModal(); recordAt(pos, 'menu'); };
    if ($('mmMark')) $('mmMark').onclick = function () { closeModal(); setTimeout(function () { addMarkAt(pos.page, pos.k); }, 60); };
    $('mmList').onclick = function () { closeModal(); setTimeout(showMyMarks, 60); };
  }
  function showMyMarks() {
    var h = '<p class="note">العلامات الدائمة المسمّاة. لإضافة علامة: اضغط مطوّلا على 🔖 في المصحف ثم «علامة دائمة باسم هنا».</p>';
    h += S.marks.length ? '<div class="mk-list">' + S.marks.map(function (m, i) { var d = new Date(m.t || 0); return '<div class="mk-item"><button class="mk-go" data-gom="' + i + '"><b>🔖 ' + esc(markLabel(m)) + '</b><small>' + (m.k ? 'سورة ' + esc(S.meta ? S.meta.suras[+m.k.split(':')[0]] : '') + ' · آية ' + arNum(+m.k.split(':')[1]) + ' · ' : '') + 'ص ' + arNum(m.page) + ' · الورد ' + arNum(dayOfPage(m.page)) + (m.t ? ' · ' + esc(recWhen(m.t)) : '') + '</small></button><button class="mk-ed" data-edm="' + i + '" aria-label="تعديل">✎</button></div>'; }).join('') + '</div>' : '<p>لا توجد علامات دائمة بعد.</p>';
    openModal('📑 علاماتي', h);
    document.querySelectorAll('[data-gom]').forEach(function (x) { x.onclick = function () { closeModal(); goMark(S.marks[+x.getAttribute('data-gom')]); }; });
    document.querySelectorAll('[data-edm]').forEach(function (x) { x.onclick = function () { editMark(+x.getAttribute('data-edm'), function () { setTimeout(showMyMarks, 60); }); }; });
  }
  function curPos() { var R = readingAya(); return R ? { page: R.page, k: R.k, el: R.el } : null; }
  function openRec() {
    if (REC && REC.page <= TOTAL_PAGES && totals().days < DAYS) { pendingAya = REC.k || null; pendingResume = REC; openPage(REC.page); }
    else openReader(S.sel || currentDay());
  }
  function showRecLog() {
    var h = '<p>موضعك المسجّل: <b>' + (REC ? esc(recLabel(REC)) : 'لم تسجّل بعد') + '</b>' + (REC ? '<br><small>' + esc(recWhen(REC.t)) + '</small>' : '') + '</p>' +
      '<p class="note">لا يتغير هذا الموضع إلا حين تسجّل أنت: بزر 🔖 في أعلى المصحف، أو من نافذة الآية. «اقرأ الورد» يفتح عنده دائما.</p>';
    if (RECLOG.length) h += '<h4>آخر التسجيلات</h4><div class="rec-log">' + RECLOG.slice(0, 15).map(function (x) { return '<div><span>' + esc(recLabel(x)) + '</span><small>' + esc(recWhen(x.t)) + '</small></div>'; }).join('') + '</div>';
    if (RECLOG[0] && RECLOG[0].prev) h += '<div class="reader-nav"><button class="btn ghost" id="rcUndo">↩ تراجع عن آخر تسجيل</button></div>';
    openModal('🔖 موضع الورد', h);
    if ($('rcUndo')) $('rcUndo').onclick = function () { closeModal(); setTimeout(askUndoRec, 60); };
  }
  var pendingResume = false;
  function saveLast() {
    if (curDay == null || $('reader').hidden) return;
    var R = readingAya(), p = R ? R.page : pageInView();
    if (p) { $('rPage').textContent = 'ص ' + p; $('rEdgeP').textContent = arNum(p); }
    if (R) { S.last = { day: curDay, page: R.page, k: R.k, t: Date.now() }; LS.set('mk_last', JSON.stringify(S.last)); }
  }
  /* v2.18.0 / v2.19.0 — عرض المصحف :
     view = print (صفحات المصحف المطبوع، 15 سطرا) | big (خط كبير يتكيّف مع الشاشة) | cont (قراءة متصلة بملء الشاشة)
     turn = scroll (تمرير عمودي) | slide (انزلاق الصفحة أفقيا، صفحة صفحة) ؛ ink = color | mono (حبر واحد) */
  S.view = LS.get('mk_view') || (LS.get('mk_cont') === '1' ? 'cont' : 'big'); if (!/^(print|big|cont)$/.test(S.view)) S.view = 'big';
  S.turn = LS.get('mk_turn') === 'slide' ? 'slide' : 'scroll';
  S.ink = LS.get('mk_ink') === 'mono' ? 'mono' : 'color';
  S.cont = S.view === 'cont';
  function isSlide() { return S.turn === 'slide' && S.view !== 'cont'; }
  var keepFs = null;
  function applyCont() {
    S.cont = S.view === 'cont';
    var b = $('rBody'), rd = $('reader');
    b.classList.toggle('cont', S.cont); b.classList.toggle('slide', isSlide()); b.classList.toggle('ppv', S.view === 'print');
    rd.classList.toggle('mono', S.ink === 'mono'); rd.classList.toggle('slidev', isSlide());
    $('rEdge').hidden = false;
    $('rCont').classList.toggle('on', S.cont); $('rViewP').classList.toggle('on', S.view === 'print'); $('rViewB').classList.toggle('on', S.view === 'big');
    $('rTurnS').classList.toggle('on', S.turn !== 'slide'); $('rTurnL').classList.toggle('on', S.turn === 'slide'); $('rTurnL').disabled = S.cont; $('rTurnS').disabled = S.cont;
    $('rInkC').classList.toggle('on', S.ink !== 'mono'); $('rInkM').classList.toggle('on', S.ink === 'mono');

  }
  function setView(v) {
    $('rViewPop').hidden = true;
    if (v === S.view) return;
    var p = pageInView(); S.view = v; LS.set('mk_view', v); LS.set('mk_cont', v === 'cont' ? '1' : '0');
    if (!$('reader').hidden && curDay != null) { keepFs = $('reader').classList.contains('fs'); applyCont(); openReader(curDay, p); }
    toast(v === 'cont' ? 'قراءة متصلة — الزر على الحافة اليسرى يُظهر الإعدادات' : v === 'print' ? 'صفحات المصحف المطبوع' : 'خط كبير');
  }
  function setCont(on) { setView(on ? 'cont' : (LS.get('mk_view_prev') || 'big')); }
  function setTurn(t) { var p = pageInView(); S.turn = t; LS.set('mk_turn', t); applyCont(); if (p) setTimeout(function () { scrollToPage(p); footPage(); }, 40); }
  function setInk(k) { S.ink = k; LS.set('mk_ink', k); applyCont(); }
  /* صفحات المطبوع : يُعاد بناء كل صفحة بأسطرها من المحرّك المشترك */
  function printify(rows) {
    if (!window.__PL) return Promise.reject();
    var pages = []; rows.forEach(function (a) { if (pages.indexOf(a[0]) < 0) pages.push(a[0]); });
    return loadAll().then(function (all) {
      if (!window.__PL.hasRows()) window.__PL.setRows(all);
      return window.__PL.prepare(pages, $('rBody'));
    }).then(function (L) {
      if (!L) { toast('تعذّر ترتيب الصفحات، عُرضت بالخط الكبير'); return; }
      pages.forEach(function (p) {
        var sec = $('rBody').querySelector('.qpage[data-p="' + p + '"]'); if (!sec) return;
        var head = sec.querySelector('.qp-head'), first = (rows.filter(function (a) { return a[0] === p; })[0]) || [];
        sec.classList.add('pp'); if (p <= 2) sec.classList.add('pl-open');
        sec.innerHTML = (head ? head.outerHTML : '') + window.__PL.linesHTML(p, L[p], { span: function (it) { return ['aya pa', ' data-p="' + p + '"']; } }) + '<div class="pno">' + arNum(p) + '</div>';
      });
      window.__PL.fit($('rBody'));
    });
  }
  /* الشريط السفلي : رقم الصفحة، والانتقال، والإخفاء، والقائمة */
  function footPage() { var p = pageInView(); $('rFPage').textContent = p ? arNum(p) + ' / ' + arNum(TOTAL_PAGES) : '—'; if (p) $('rEdgeP').textContent = arNum(p); }
  function goRel(dlt) {
    var p = pageInView(); if (!p) return; var q = p + dlt; if (q < 1 || q > TOTAL_PAGES) return;
    var r = dayRange(curDay);
    if (q < r.start || q > r.end) { openReader(dayOfPage(q), q); return; }
    scrollToPage(q, true); setTimeout(function () { saveLast(); footPage(); }, 350);
  }
  function scrollToPage(p, smooth) {
    var b = $('rBody'), el = b.querySelector('.qpage[data-p="' + p + '"]'); if (!el) return;
    if (b.classList.contains('slide')) { el.scrollTop = 0; var dx = el.getBoundingClientRect().left - b.getBoundingClientRect().left; b.scrollTo({ left: b.scrollLeft + dx, behavior: smooth ? 'smooth' : 'auto' }); return; }
    if (smooth) b.scrollTo({ top: el.offsetTop - 8, behavior: 'smooth' }); else b.scrollTop = el.offsetTop - 8;
  }
  /* v2.22.1 — الحركة التلقائية : ملء الشاشة أثناءها؛ اللمس العابر وكشف الكلمات لا يوقفانها؛
     الإيقاف بنقرتين سريعتين على النص أو بزر ⇊ (من لسان الحافة). سحب الصفحة بالإصبع في القراءة العادية يحرّكها ثم تستأنف الحركة. */
  var autoFs = false, holdScroll = false, holdT = null;
  function stopScroll() {
    if (scrollTimer) { cancelAnimationFrame(scrollTimer); scrollTimer = null; }
    $('rPlay').textContent = '⇊'; $('rPlay').classList.remove('on');
    var R = $('reader'); R.classList.remove('scrolling'); holdScroll = false; clearTimeout(holdT);
    if (autoFs) { autoFs = false; R.classList.remove('fs'); $('rEdge').classList.add('open'); $('rEdge').hidden = false; }
  }
  function startScroll() {
    var body = $('rBody'), lastT = null, R = $('reader');
    $('rPlay').textContent = '⇊'; $('rPlay').classList.add('on'); try { if (window.__RECITE) window.__RECITE.pauseForScroll(); } catch (e) { }
    R.classList.add('scrolling');
    if (!R.classList.contains('fs')) { autoFs = true; R.classList.add('fs'); }
    $('rEdge').hidden = false; $('rEdge').classList.remove('open');
    if (!LS.get('mk_scroll_hint')) { LS.set('mk_scroll_hint', '1'); toast('للإيقاف: انقر مرتين بسرعة على النص، أو المس لسان الحافة ثم زر الحركة ⇊'); }
    function step(t) {
      if (lastT != null && !holdScroll) { scrollAcc += (t - lastT) / 1000 * (6 + S.speed * 6); var px = Math.floor(scrollAcc); if (px) { body.scrollTop += px; scrollAcc -= px; } }
      lastT = t;
      if (body.scrollTop + body.clientHeight >= body.scrollHeight - 2) { stopScroll(); return; }
      scrollTimer = requestAnimationFrame(step);
    }
    scrollTimer = requestAnimationFrame(step);
  }
  function setSpeed(n) { S.speed = Math.max(1, Math.min(10, n)); LS.set('mk_speed', String(S.speed)); $('rSpeed').textContent = S.speed; }
  function askWake() { try { if (navigator.wakeLock && !wake) navigator.wakeLock.request('screen').then(function (w) { wake = w; w.addEventListener('release', function () { wake = null; }); }).catch(function () { }); } catch (e) { } }
  function releaseWake() { try { if (wake) wake.release(); } catch (e) { } wake = null; }
  var pendingAya = null;
  function markLabel(m) { return m.name || ((m.k ? 'آية ' + m.k.split(':')[1] + ' — ' : 'صفحة ' + m.page + ' — ') + suraOfPage(m.page)); }
  function saveMarks() { LS.set('mk_bookmarks', JSON.stringify(S.marks)); }
  function nameMark(m, done) {
    openModal('تسمية العلامة', '<input class="field" id="mkName" maxlength="60" placeholder="مثال: موضع المراجعة، آية الكرسي…" value="' + esc(m.name || '') + '"><div class="reader-nav"><button class="btn ghost" id="mkNo">تخطّ</button><button class="btn primary" id="mkOk">حفظ الاسم</button></div>');
    setTimeout(function () { try { $('mkName').focus(); } catch (e) { } }, 50);
    $('mkOk').onclick = function () { m.name = $('mkName').value.trim(); saveMarks(); closeModal(); toast('حُفظت العلامة'); if (done) done(); };
    $('mkNo').onclick = function () { closeModal(); if (done) done(); };
  }
  /* تعديل العلامة؛ الحذف مخفي هنا ويتطلب كتابة كلمة «حذف» للتأكيد */
  function editMark(i, done) {
    var m = S.marks[i]; if (!m) return;
    openModal('تعديل العلامة', '<label class="hd-lbl">اسم العلامة</label><input class="field" id="mkName" maxlength="60" value="' + esc(m.name || '') + '" placeholder="' + esc(markLabel(m)) + '">' +
      '<div class="reader-nav"><button class="btn ghost" id="mkGo">اذهب إليها</button><button class="btn primary" id="mkOk">حفظ الاسم</button></div>' +
      (m.prev ? '<p class="note">الموضع السابق: ' + (m.prev.k ? 'آية ' + m.prev.k.split(':')[1] + ' · ' : '') + 'صفحة ' + m.prev.page + ' <button class="link" id="mkBack">↩ أعدها إليه</button></p>' : '') +
      '<details class="mk-danger"><summary>حذف هذه العلامة…</summary><p class="note">للحذف اكتب كلمة <b>حذف</b> في الخانة ثم اضغط الزر. لا يمكن التراجع.</p><input class="field" id="mkDelTxt" autocomplete="off" placeholder="اكتب: حذف"><button class="btn mk-delbtn" id="mkDel" disabled>حذف العلامة نهائيا</button></details>');
    $('mkOk').onclick = function () { m.name = $('mkName').value.trim(); saveMarks(); closeModal(); toast('حُفظ الاسم'); if (done) done(); };
    $('mkGo').onclick = function () { closeModal(); goMark(m); };
    if ($('mkBack')) $('mkBack').onclick = function () { var pv = m.prev; delete m.prev; m.page = pv.page; m.day = dayOfPage(pv.page); m.t = pv.t || Date.now(); if (pv.k) m.k = pv.k; else delete m.k; saveMarks(); closeModal(); toast('أُعيدت العلامة إلى موضعها السابق'); if (done) done(); };
    $('mkDelTxt').oninput = function () { $('mkDel').disabled = this.value.trim() !== 'حذف'; };
    $('mkDel').onclick = function () { if ($('mkDelTxt').value.trim() !== 'حذف') return; guard(function () { S.marks.splice(i, 1); saveMarks(); closeModal(); toast('حُذفت العلامة'); if (done) done(); }); };
  }
  /* إضافة علامة : إمّا علامة جديدة مسمّاة، وإمّا نقل علامة موجودة (مثل «ختمة الحفظ») إلى هذا الموضع */
  function addMarkAt(p, k) {
    var here = k ? 'سورة ' + (S.meta ? S.meta.suras[+k.split(':')[0]] : k.split(':')[0]) + ' · آية ' + k.split(':')[1] + ' · صفحة ' + p : 'صفحة ' + p + ' — ' + suraOfPage(p);
    function create(name) {
      var m = { page: p, day: dayOfPage(p), t: Date.now() }; if (k) m.k = k; if (name) m.name = name;
      S.marks = [m].concat(S.marks).slice(0, 100); saveMarks(); closeModal(); toast('حُفظت علامة جديدة');
    }
    var list = S.marks.map(function (m, i) { return '<button class="mk-go mk-move" data-mvmark="' + i + '"><b>↪ ' + esc(markLabel(m)) + '</b><small>الآن: ' + (m.k ? 'آية ' + m.k.split(':')[1] + ' · ' : '') + 'صفحة ' + m.page + '</small></button>'; }).join('');
    openModal('حفظ الموضع', '<p class="note">الموضع: <b>' + esc(here) + '</b></p>' +
      (S.marks.length ? '<h4>تحديث علامة موجودة</h4><p class="note">اختر العلامة لتنتقل إلى هذا الموضع (يُحفظ موضعها السابق).</p><div class="mk-movelist">' + list + '</div>' : '') +
      '<h4>علامة جديدة</h4><input class="field" id="mkNew" maxlength="60" placeholder="اسم العلامة، مثل: ختمة الحفظ"><button class="btn primary" style="width:100%" id="mkNewOk">إنشاء علامة جديدة</button>');
    $('mkNewOk').onclick = function () { create($('mkNew').value.trim()); };
    document.querySelectorAll('[data-mvmark]').forEach(function (x) {
      x.onclick = function () {
        var m = S.marks[+x.getAttribute('data-mvmark')];
        m.prev = { page: m.page, k: m.k || null, t: m.t };
        m.page = p; m.day = dayOfPage(p); m.t = Date.now(); if (k) m.k = k; else delete m.k;
        S.marks.splice(S.marks.indexOf(m), 1); S.marks.unshift(m); saveMarks(); closeModal();
        toast('نُقلت «' + markLabel(m) + '» إلى ' + (k ? 'الآية ' + k.split(':')[1] : 'الصفحة ' + p));
      };
    });
  }
  function addMark() { var p = pageInView(); if (p) addMarkAt(p, null); }
  /* v2.16.0 — علامة الصلاة السريعة : لمسة واحدة تحفظ الآية التي عند سطر القراءة، ولمسة واحدة تعيدك إليها (في الركعة التالية) */
  var PIN = LS.json('mk_pin', null);
  function goMark(m) { if (m.k) pendingAya = m.k; openPage(m.page); }
  function dayOfPage(p) {
    if (DAYS === 30) return Math.min(DAYS, Math.floor((p - 1) / PAGES_PER_DAY) + 1);
    var d = Math.max(1, Math.min(DAYS, Math.floor((p - 1) * DAYS / TOTAL_PAGES) + 1));
    while (d > 1 && dayRange(d).start > p) d--; while (d < DAYS && dayRange(d).end < p) d++; return d;
  }
  function openPage(p) { p = Math.max(1, Math.min(TOTAL_PAGES, p)); closeModal(); openReader(dayOfPage(p), p); }
  function suraOfPage(p) {
    if (!S.meta || !S.meta.suraPage) return '';
    var k = 0; for (var i = 0; i < 114; i++) { if (S.meta.suraPage[i] <= p) k = i; }
    return S.meta.suras[k + 1];
  }
  /* v2.17.0 — البحث في النص القرآني (نص ورش، مع تجاهل الحركات وعلامات الضبط وصور الهمزة والألف) */
  var normRows = null;
  function qnorm(t) {
    /* هيكل حرفي للمطابقة : حذف الحركات وعلامات الضبط والأرقام والألفات والهمزات والمسافات، وتوحيد الياء والتاء المربوطة،
       فتتطابق «يا أيها الذين آمنوا» مع «يَٰٓأَيُّهَا اَ۬لذِينَ ءَامَنُوٓاْ» */
    return String(t).replace(/[\u0660-\u0669\u06F0-\u06F9\d]/g, '').replace(/[\u064B-\u065F\u06D6-\u06ED\u08D3-\u08FF\u0640]/g, '')
      .replace(/[\u0649\u06CC\u06D2\u0626]/g, 'ي').replace(/\u0629/g, 'ه').replace(/\u0624/g, 'و')
      .replace(/[\u0627\u0622\u0623\u0625\u0671\u0672\u0673\u0621\u0670]/g, '')
      .replace(/[\s\u00a0\u200c-\u200f]+/g, '');
  }
  function qsearch(q, cb) {
    loadAll().then(function (rows) {
      if (!normRows) normRows = rows.map(function (r) { return qnorm(r[3]); });
      var n = qnorm(q), out = [], total = 0; if (n.length < 2) return cb(null);
      /* الرسم العثماني : «الصلاة، الزكاة، الحياة» تُكتب «الصلوة، الزكوة، الحيوة» */
      var n2 = /اة/.test(q) ? qnorm(q.replace(/اة/g, 'وة')) : null;
      for (var i = 0; i < rows.length; i++) if (normRows[i].indexOf(n) > -1 || (n2 && normRows[i].indexOf(n2) > -1)) { total++; if (out.length < 100) out.push(rows[i]); }
      cb({ list: out, total: total });
    }).catch(function () { cb({ err: 1 }); });
  }
  function bindSearch(b) {
    var inp = b.querySelector('#qsIn'), outEl = b.querySelector('#qsOut'), t = null; if (!inp) return;
    inp.oninput = function () {
      clearTimeout(t); var v = inp.value;
      t = setTimeout(function () {
        if (qnorm(v).length < 2) { outEl.innerHTML = ''; return; }
        outEl.innerHTML = '<p class="note">جارٍ البحث…</p>';
        qsearch(v, function (r) {
          if (!r) { outEl.innerHTML = ''; return; }
          if (r.err) { outEl.innerHTML = '<p class="note">تعذّر تحميل نص المصحف؛ تحقق من الاتصال.</p>'; return; }
          if (!r.total) { outEl.innerHTML = '<p class="note">لا نتائج لـ «' + esc(v) + '».</p>'; return; }
          outEl.innerHTML = '<p class="note qs-n">' + r.total + ' آية' + (r.total > 100 ? ' — تُعرض أول 100' : '') + '</p>' + r.list.map(function (a) {
            var tx = String(a[3]).replace(/[\u0660-\u0669]+\s*$/, ''), sh = tx.length > 140 ? tx.slice(0, 140) + '…' : tx;
            return '<button class="qs-r" data-qk="' + a[1] + ':' + a[2] + '" data-qp="' + a[0] + '"><b>' + esc(S.meta ? S.meta.suras[a[1]] : a[1]) + ' ' + arNum(a[2]) + ' · ص ' + arNum(a[0]) + '</b><span class="qs-t">' + esc(sh) + '</span></button>';
          }).join('');
          outEl.querySelectorAll('[data-qk]').forEach(function (x) { x.onclick = function () { pendingAya = x.getAttribute('data-qk'); openPage(+x.getAttribute('data-qp')); }; });
        });
      }, 280);
    };
  }
  /* v2.19.0 — قائمة المصحف من داخل القارئ : إجراءات الصفحة الحالية ثم التنقل (البحث، الصفحة، العلامات، الأجزاء، الأحزاب، السور) */
  function showReaderMenu(focusPage) {
    var p = pageInView();
    showMushaf(null, { reader: p, focus: focusPage });
  }
  function hizbPages() {
    if (!S.pm) return null; var out = [];
    for (var i = 0; i < S.pm.length; i++) { var hz = S.pm[i][2]; if (!out[hz - 1]) out[hz - 1] = i + 1; }
    return out;
  }
  function showMushaf(target, opt) {
    opt = opt || {};
    var h = '';
    if (opt.reader) h += '<div class="rm-acts"><button class="btn primary" id="rmRecite">🎧 استمع من الآية الظاهرة مع تظليلها</button><button class="btn ghost" id="rmReader">🎙 اختيار القارئ</button><button class="btn ghost" id="rmOffl">⬇ الاستماع دون اتصال</button><button class="btn ghost" id="rmMark">🔖 حفظ علامة في الصفحة ' + opt.reader + '</button><button class="btn ghost" id="rmListen">🔁 اسمع وكرّر هذه الصفحة</button><button class="btn ghost" id="rmPray"><svg class="ico"><use href="#i-mosque"/></svg> وضع الصلاة: «آمين» تفتح الورد</button></div>';
    h += '<div class="qs-box"><input class="field" id="qsIn" type="search" enterkeyhint="search" autocomplete="off" placeholder="ابحث في نص القرآن: كلمة أو عبارة"><button class="btn ghost af-btn" data-recfind="1"><svg class="ico"><use href="#i-mic"/></svg> اتلُ آية ليُنتقل إليها</button><div id="qsOut"></div></div>';
    if (REC) h += '<button class="btn primary" style="width:100%;margin-bottom:8px" id="goLast">🔖 إلى موضعك: ' + esc(recLabel(REC)) + '</button>';
    h += '<div class="row"><label>الانتقال إلى صفحة</label><div class="stepper"><input class="field" style="width:90px;margin:0" type="number" inputmode="numeric" min="1" max="604" id="goNum" placeholder="1–604" dir="ltr"><button id="goBtn" class="btn primary sm" style="min-width:64px">اذهب</button></div></div>';
    if (S.marks.length) {
      h += '<h4>📑 علاماتي (' + S.marks.length + ')</h4>' + S.marks.map(function (m, i) { var d = new Date(m.t || 0); return '<div class="mk-item"><button class="mk-go" data-gomark="' + i + '"><b>🔖 ' + esc(markLabel(m)) + '</b><small>' + (m.k ? 'سورة ' + esc(S.meta ? S.meta.suras[+m.k.split(':')[0]] : m.k.split(':')[0]) + ' · آية ' + m.k.split(':')[1] + ' · ' : '') + 'صفحة ' + m.page + (m.t ? ' · ' + d.getDate() + '/' + (d.getMonth() + 1) : '') + '</small></button><button class="mk-btn" data-renmark="' + i + '" aria-label="تعديل العلامة">✎</button></div>'; }).join('');
    }
    var nk = Object.keys(NOTES).sort(function (x, y) { var a = x.split(':'), b = y.split(':'); return a[0] - b[0] || a[1] - b[1]; });
    if (nk.length) h += '<details class="nt-list"><summary><h4 style="display:inline">✍ ملاحظاتي (' + nk.length + ')</h4></summary>' + nk.map(function (k) { var n = NOTES[k], s = k.split(':'); return '<button class="mk-go nt-go" data-note="' + k + '"><b>سورة ' + esc(S.meta ? S.meta.suras[+s[0]] : s[0]) + ' · الآية ' + s[1] + (n.p ? ' · ص ' + n.p : '') + '</b><small>' + esc(n.x.length > 110 ? n.x.slice(0, 110) + '…' : n.x) + '</small></button>'; }).join('') + '</details>';
    var hzp = hizbPages();
    if (S.meta && S.meta.juzPage) {
      h += '<h4>الأجزاء</h4><div class="grid">' + S.meta.juzPage.map(function (p, i) { return '<button class="dcell" data-page="' + p + '">' + (i + 1) + '<small>' + p + '</small></button>'; }).join('') + '</div>';
    }
    if (hzp && hzp.length === 60) h += '<h4>الأحزاب</h4><div class="grid hz-grid">' + hzp.map(function (p, i) { return '<button class="dcell" data-page="' + p + '">' + (i + 1) + '<small>' + p + '</small></button>'; }).join('') + '</div>';
    if (S.meta && S.meta.suraPage) {
      h += '<h4>السور</h4><div class="suras">' + S.meta.suraPage.map(function (p, i) { return '<button class="sura-btn" data-page="' + p + '"><span>' + (i + 1) + '</span> ' + esc(S.meta.suras[i + 1]) + ' <small>ص ' + p + '</small></button>'; }).join('') + '</div>';
    }
    var b;
    if (target) { target.innerHTML = '<div class="card mushaf-card">' + h + '</div>'; b = target; }
    else { openModal('المصحف', h); b = $('mBody'); }
    var q = function (id) { return b.querySelector('#' + id); };
    if (q('goLast')) q('goLast').onclick = function () { closeModal(); openRec(); };
    if (q('rmMark')) q('rmMark').onclick = function () { closeModal(); addMark(); };
    if (q('rmPray')) q('rmPray').onclick = function () { closeModal(); setTimeout(prSheet, 60); };
    if (q('rmRecite')) q('rmRecite').onclick = function () { closeModal(); if (window.__RECITE) window.__RECITE.choose(); };
    if (q('rmOffl')) q('rmOffl').onclick = function () { closeModal(); if (window.__OFFL) setTimeout(window.__OFFL.choose, 60); };
    if (q('rmReader')) q('rmReader').onclick = function () { closeModal(); if (window.__RECITE) setTimeout(function () { window.__RECITE.chooseReader(); }, 60); };
    if (q('rmListen')) q('rmListen').onclick = function () {
      var els = $('rBody').querySelectorAll('.aya[data-p="' + opt.reader + '"]'); if (!els.length || !window.__HIFZ || !window.__HIFZ.openRange) return;
      var f = els[0].getAttribute('data-k').split(':'), l = els[els.length - 1].getAttribute('data-k').split(':');
      closeModal(); window.__HIFZ.openRange(+f[0], +f[1], +l[0], +l[1]);
    };
    if (opt.focus && q('goNum')) setTimeout(function () { q('goNum').focus(); }, 60);
    b.querySelectorAll('[data-note]').forEach(function (x) { x.onclick = function () { var k = x.getAttribute('data-note'), n = NOTES[k]; pendingAya = k; if (n && n.p) openPage(n.p); else loadAll().then(function (rows) { for (var i = 0; i < rows.length; i++) if (rows[i][1] + ':' + rows[i][2] === k) { openPage(rows[i][0]); break; } }); }; });
    q('goBtn').onclick = function () { var n = parseInt(q('goNum').value, 10); if (n >= 1 && n <= 604) openPage(n); else toast('أدخل رقم صفحة من 1 إلى 604', 'error'); };
    b.querySelectorAll('[data-page]').forEach(function (x) { x.onclick = function () { openPage(parseInt(x.getAttribute('data-page'), 10)); }; });
    b.querySelectorAll('[data-gomark]').forEach(function (x) { x.onclick = function () { goMark(S.marks[+x.getAttribute('data-gomark')]); }; });
    b.querySelectorAll('[data-renmark]').forEach(function (x) { x.onclick = function () { editMark(+x.getAttribute('data-renmark'), function () { showMushaf(target); }); }; });
    bindSearch(b);

  }
  /* v2.16.0 — التقويم الهجري : تعديل −2…+2 ومواعيد قادمة (بحث يوما بيوم في 400 يوم بالتقويم نفسه مع التعديل) */
  var OCC = [[9, 1, 'أول رمضان'], [10, 1, 'عيد الفطر'], [12, 9, 'يوم عرفة'], [12, 10, 'عيد الأضحى'], [1, 1, 'رأس السنة الهجرية'], [1, 10, 'يوم عاشوراء']];
  var occCache = null;
  function upcoming() {
    var ck = localISO() + '|' + S.offset; if (occCache && occCache.k === ck) return occCache.v;
    occCache = { k: ck, v: upcomingCalc() }; return occCache.v;
  }
  function renderNextOcc() {
    if (!$('qCal')) return;
    var o = upcoming()[0]; if (!o) return;
    $('qCalN').textContent = o.n;
    $('qCalIn').textContent = inDays(o.in);
    $('qCalD').textContent = o.h.day + ' ' + HMONTHS[o.h.month - 1] + ' ' + o.h.year + ' هـ · ' + o.d.getDate() + ' ' + GMONTHS[o.d.getMonth()];
  }
  function upcomingCalc() {
    var t0 = new Date(); t0 = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate()); var out = [], seen = {};
    for (var i = 0; i <= 400 && out.length < OCC.length; i++) {
      var d = new Date(t0); d.setDate(d.getDate() + i); var h = hijri(d);
      OCC.forEach(function (o, k) { if (!seen[k] && h.month === o[0] && h.day === o[1]) { seen[k] = 1; out.push({ n: o[2], h: h, d: d, in: i }); } });
    }
    return out.sort(function (a, b) { return a.in - b.in; });
  }
  function inDays(n) { return n === 0 ? 'اليوم' : n === 1 ? 'غدا' : n === 2 ? 'بعد يومين' : 'بعد ' + daysAr(n); }
  function showHijriAdjust() {
    var h = hijri(new Date());
    function occHTML() { return upcoming().map(function (o) { return '<div class="occ"><div><b>' + o.n + '</b><small>' + o.h.day + ' ' + HMONTHS[o.h.month - 1] + ' ' + o.h.year + ' هـ · ' + o.d.getDate() + '/' + (o.d.getMonth() + 1) + '/' + o.d.getFullYear() + '</small></div><span class="occ-in">' + inDays(o.in) + '</span></div>'; }).join(''); }
    openModal('التقويم الهجري',
      '<div class="hijri-preview" id="hjPrev">' + WEEKDAYS[new Date().getDay()] + ' ' + h.day + ' ' + HMONTHS[h.month - 1] + ' ' + h.year + ' هـ</div>' +
      '<h4>تعديل التاريخ الهجري</h4><div class="seg5" id="hjSeg">' + [2, 1, 0, -1, -2].map(function (n) { return '<button data-o="' + n + '"' + (S.offset === n ? ' class="on"' : '') + '>' + (n > 0 ? '+' : '') + n + '</button>'; }).join('') + '</div>' +
      '<p class="note">التاريخ هنا محسوب بتقويم أم القرى، أما دخول الشهر فيثبت برؤية الهلال؛ فإذا خالف ما أُعلن في بلدك فعدّله بيوم أو يومين.</p>' +
      '<h4>مواعيد قادمة</h4><div class="occ-list" id="hjOcc">' + occHTML() + '</div>' +
      '<button class="btn primary" style="width:100%" id="hjOk">تمّ</button>');
    function upd(n) { S.offset = Math.max(-3, Math.min(3, n)); LS.set('hijri_offset', String(S.offset)); var x = hijri(new Date()); $('hjPrev').textContent = WEEKDAYS[new Date().getDay()] + ' ' + x.day + ' ' + HMONTHS[x.month - 1] + ' ' + x.year + ' هـ'; $('hjSeg').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-o') === S.offset); }); $('hjOcc').innerHTML = occHTML(); renderDate(); renderNextOcc(); }
    $('hjSeg').onclick = function (e) { var b = e.target.closest('[data-o]'); if (b) upd(+b.getAttribute('data-o')); };
    $('hjOk').onclick = closeModal;
  }
  function setFont(n) { S.font = Math.max(18, Math.min(44, n)); LS.set('mk_font', String(S.font)); applyFont(); }

  /* v2.22.0 — جدولة الختمة : ثلاثة خيارات عند كل ختمة جديدة، وإعادة جدولة الختمة الحالية بالخيارات نفسها */
  function dayStart(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function hMonthInfo(ref) {
    var t = dayStart(ref || new Date()), h = hijri(t), st = new Date(t); st.setDate(st.getDate() - (h.day - 1));
    var n = 0, q = new Date(st), m0 = hijri(st).month; while (hijri(q).month === m0 && n < 31) { n++; q.setDate(q.getDate() + 1); }
    var left = n - h.day + 1;
    return { start: st, len: n, day: h.day, left: left, name: HMONTHS[h.month - 1], year: h.year };
  }
  function schedOptions() {
    var today = dayStart(new Date()), M = hMonthInfo(today);
    return [
      { id: 'today', t: 'من اليوم، مدة 30 يوما', d: 'يبدأ الورد الأول اليوم · نحو ' + Math.round(TOTAL_PAGES / 30 * 10) / 10 + ' صفحة في اليوم', start: localISO(today), days: 30 },
      { id: 'month', t: 'من أول شهر ' + M.name + ' (' + M.len + ' يوما)', d: M.day > 1 ? 'اليوم هو اليوم ' + arNum(M.day) + ' من الشهر، فيظهر تأخر ' + daysAr(M.day - 1) + ' تستدركه' : 'يبدأ اليوم مع أول الشهر', start: localISO(M.start), days: M.len },
      { id: 'end', t: 'الإتمام بنهاية شهر ' + M.name + ' (' + M.left + ' يوما باقية)', d: 'يُوزَّع المصحف على الأيام الباقية · نحو ' + Math.round(TOTAL_PAGES / Math.max(1, M.left) * 10) / 10 + ' صفحة في اليوم', start: localISO(today), days: Math.max(1, M.left) }
    ];
  }
  function hDateLabel(iso) { var g = isoDate(iso); if (!g) return iso || ''; var h = hijri(g); return h.day + ' ' + HMONTHS[h.month - 1] + ' ' + h.year + ' هـ (' + g.getDate() + ' ' + GMONTHS[g.getMonth()] + ' ' + g.getFullYear() + ')'; }
  function showSchedule(mode, onDone) {
    var O = schedOptions(), resched = mode === 'resched';
    openModal(resched ? '📅 إعادة جدولة الختمة' : '📿 ختمة جديدة',
      '<p class="note">' + (resched ? 'اختر جدولا جديدا للختمة الحالية. تبقى الصفحات التي قرأتها محفوظة، ويُعاد تقسيم المصحف على المدة الجديدة.' : 'كيف تريد أن تجري الختمة الجديدة؟') + '</p><div class="sch-opts">' +
      O.map(function (o, i) { return '<button class="sch-opt" data-sch="' + i + '"><b>' + esc(o.t) + '</b><small>' + esc(o.d) + '</small></button>'; }).join('') +
      '</div><details class="sch-more"><summary>مدة وتاريخ آخران…</summary><div class="row"><label>المدة (أيام)</label><input class="field" style="width:100px" type="number" min="1" max="365" inputmode="numeric" id="schD" value="30"></div><div class="row"><label>تاريخ البدء</label><input class="field" style="width:auto" type="date" id="schS" value="' + localISO(new Date()) + '"></div><button class="btn primary" style="width:100%" id="schGo">اعتماد</button></details>');
    function apply(start, days) {
      guard(function () {
        if (resched) { remapDays(days); S.cycleStart = start; LS.set('cycle_start', start); saveKH(); S.sel = null; render(); closeModal(); toast('أُعيدت جدولة الختمة: ' + days + ' يوما، من ' + hDateLabel(start)); }
        else { S.cycleStart = start; LS.set('cycle_start', start); if (clampDays(days) !== DAYS) { DAYS = clampDays(days); KH.days = DAYS; saveKH(); } S.sel = null; render(); closeModal(); if (onDone) setTimeout(onDone, 350); toast('بدأت الختمة الجديدة: ' + DAYS + ' يوما'); }
      });
    }
    document.querySelectorAll('[data-sch]').forEach(function (b) { b.onclick = function () { var o = O[+b.getAttribute('data-sch')]; apply(o.start, o.days); }; });
    $('schGo').onclick = function () { apply($('schS').value || localISO(new Date()), clampDays($('schD').value)); };
  }

  /* ---------- archive des khatmas ---------- */
  function monthLabel(m) { if (typeof m === 'number' || /^\d+$/.test(String(m))) return HMONTHS[(parseInt(m, 10) - 1 + 12) % 12]; return m || ''; }
  function archiveNow() {
    var t = totals(); var h = hijri(isoDate(S.cycleStart) || new Date()) || { month: 1, year: '' };
    function doIt() {
      S.archive = S.archive.concat([{ id: Date.now(), month: HMONTHS[h.month - 1], year: h.year, startDate: S.cycleStart, endDate: localISO(new Date()), completedPages: t.pages, totalPages: TOTAL_PAGES, dateArchived: new Date().toISOString(), notes: KHS.length || KH.name !== 'الختمة' ? KH.name + (DAYS !== 30 ? ' · ' + DAYS + ' يوما' : '') : '', manuallyAdded: false }]);
      saveArchive(); LS.set('mk_tip_bk', '0');
      S.completed = {}; saveCompleted(); clearRead(); REC = null; LS.set('mk_rec', 'null'); RECLOG = []; LS.set('mk_rec_log', '[]');
      S.cycleStart = localISO(); LS.set('cycle_start', S.cycleStart);
      S.sel = null; render();
      toast('تم حفظ ختمة ' + HMONTHS[h.month - 1] + ' ' + h.year + ' هـ');
      setTimeout(function () { showSchedule('new'); }, 400);
    }
    if (t.pages < TOTAL_PAGES) confirmBox('الختمة غير مكتملة (' + t.pages + '/' + TOTAL_PAGES + '). حفظها في السجل وبدء ختمة جديدة؟', doIt, 'حفظ وبدء ختمة');
    else doIt();
  }
  /* v2.22.0 — سجل الختمات : تاريخا البدء والنهاية والمدة، وتعديل كل ختمة، وعدد الصفحات 604، والتنبيه إلى ما قد يكون مكررا */
  function archNorm() {
    var ch = false;
    S.archive.forEach(function (k) {
      if ((k.totalPages || 600) === 600 && (k.completedPages || 0) >= 600) { k.totalPages = TOTAL_PAGES; k.completedPages = TOTAL_PAGES; ch = true; }
      else if (!k.totalPages) { k.totalPages = TOTAL_PAGES; ch = true; }
      if (!k.endDate && !k.manuallyAdded && k.dateArchived) { var e = new Date(k.dateArchived); if (!isNaN(e)) { k.endDate = localISO(e); ch = true; } }
    });
    if (ch) saveArchive();
  }
  function archTitle(k) { return k.name ? k.name : monthLabel(k.month) + ' ' + k.year + ' هـ'; }
  function archDays(k) { var a = isoDate(k.startDate), b = isoDate(k.endDate); if (!a || !b) return 0; return Math.round((dayStart(b) - dayStart(a)) / 864e5) + 1; }
  function showArchive() {
    archNorm();
    var list = S.archive.slice().sort(function (a, b) { return (b.startDate || '').localeCompare(a.startDate || '') || (b.id || 0) - (a.id || 0); });
    var seen = {}; S.archive.forEach(function (k) { var key = monthLabel(k.month) + '|' + k.year; seen[key] = (seen[key] || 0) + 1; });
    var h = list.length ? list.map(function (k) {
      var dup = seen[monthLabel(k.month) + '|' + k.year] > 1, nd = archDays(k);
      var dates = k.startDate || k.endDate
        ? 'من ' + (k.startDate ? esc(hDateLabel(k.startDate)) : '—') + '<br>إلى ' + (k.endDate ? esc(hDateLabel(k.endDate)) : '—') + (nd > 0 ? ' · ' + daysAr(nd) : '')
        : 'التاريخان غير مسجّلين — اضغط «تعديل» لإضافتهما';
      return '<div class="arch-item"><div><b>' + esc(archTitle(k)) + '</b><div class="note">' + esc(k.completedPages) + ' / ' + esc(k.totalPages) + ' صفحة' + (k.notes ? ' · ' + esc(k.notes) : '') + (k.manuallyAdded ? ' · مضافة يدويا' : '') + '</div>' +
        '<div class="ar-dates">' + dates + '</div>' + (dup ? '<div class="ar-warn">⚠ في السجل ختمة أخرى باسم الشهر نفسه؛ قد تكون مكررة. افتح «تعديل» للتأكد، واحذف المكررة إن شئت.</div>' : '') +
        '</div><div class="ar-acts"><button class="ar-edit" data-edit="' + esc(k.id) + '">تعديل</button><button class="link danger" data-del="' + esc(k.id) + '">حذف</button></div></div>';
    }).join('') : '<p class="note">لا توجد ختمات محفوظة بعد.</p>';
    h += '<button class="btn primary" style="width:100%;margin-top:10px" id="aNew">＋ إضافة ختمة سابقة يدويا</button>';
    openModal('سجل الختمات (' + list.length + ')', h);
    $('mBody').querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-del');
        guard(function () { confirmBox('حذف هذه الختمة من السجل؟', function () { S.archive = S.archive.filter(function (x) { return String(x.id) !== id; }); saveArchive(); render(); showArchive(); }, 'حذف'); });
      };
    });
    $('mBody').querySelectorAll('[data-edit]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-edit'), k = null; S.archive.forEach(function (x) { if (String(x.id) === id) k = x; }); if (k) archForm(k); }; });
    $('aNew').onclick = function () { archForm(null); };
  }
  function archForm(k) {
    var isNew = !k, hy = (hijri(new Date()) || {}).year || '';
    k = k || { month: '', year: hy, completedPages: TOTAL_PAGES, totalPages: TOTAL_PAGES, notes: '', manuallyAdded: true };
    var opts = HMONTHS.map(function (m) { return '<option' + (monthLabel(k.month) === m ? ' selected' : '') + '>' + m + '</option>'; }).join('');
    openModal(isNew ? 'إضافة ختمة سابقة' : 'تعديل الختمة',
      '<label class="hd-lbl">اسم الختمة (اختياري)</label><input class="field" id="afName" maxlength="60" placeholder="' + esc(monthLabel(k.month) ? monthLabel(k.month) + ' ' + k.year + ' هـ' : 'مثلا: ختمة رمضان') + '" value="' + esc(k.name || '') + '">' +
      '<div class="row"><label>الشهر الهجري</label><select class="field" style="width:auto" id="afMonth"><option value="">—</option>' + opts + '</select></div>' +
      '<div class="row"><label>السنة الهجرية</label><input class="field" style="width:110px" type="number" inputmode="numeric" id="afYear" value="' + esc(k.year || '') + '"></div>' +
      '<div class="row"><label>تاريخ البدء</label><input class="field" style="width:auto" type="date" id="afStart" value="' + esc(k.startDate || '') + '"></div>' +
      '<div class="row"><label>تاريخ النهاية</label><input class="field" style="width:auto" type="date" id="afEnd" value="' + esc(k.endDate || '') + '"></div>' +
      '<p class="note" id="afInfo"></p>' +
      '<div class="row"><label>الصفحات المقروءة</label><input class="field" style="width:110px" type="number" min="0" max="' + TOTAL_PAGES + '" inputmode="numeric" id="afPages" value="' + esc(k.completedPages) + '"> / ' + TOTAL_PAGES + '</div>' +
      '<input class="field" id="afNotes" placeholder="ملاحظة (اختياري)" value="' + esc(k.notes || '') + '">' +
      '<div class="reader-nav"><button class="btn ghost" id="afNo">رجوع</button><button class="btn primary" id="afOk">' + (isNew ? 'إضافة' : 'حفظ التعديل') + '</button></div>');
    function info() { var t = { startDate: $('afStart').value, endDate: $('afEnd').value }, n = archDays(t); $('afInfo').textContent = t.startDate && t.endDate ? (n > 0 ? 'المدة: ' + daysAr(n) + ' · من ' + hDateLabel(t.startDate) + ' إلى ' + hDateLabel(t.endDate) : 'تاريخ النهاية قبل تاريخ البدء') : ''; }
    info(); $('afStart').oninput = info; $('afEnd').oninput = info;
    $('afStart').onchange = function () { if (!$('afMonth').value && this.value) { var h = hijri(isoDate(this.value)); $('afMonth').value = HMONTHS[h.month - 1]; $('afYear').value = h.year; } info(); };
    $('afNo').onclick = showArchive;
    $('afOk').onclick = function () {
      var m = $('afMonth').value, y = parseInt($('afYear').value, 10), st = $('afStart').value, en = $('afEnd').value, pg = Math.max(0, Math.min(TOTAL_PAGES, parseInt($('afPages').value, 10) || 0));
      if (!m && st) { var hh = hijri(isoDate(st)); m = HMONTHS[hh.month - 1]; y = y || hh.year; }
      if (!m || !y) { toast('اختر الشهر والسنة، أو أدخل تاريخ البدء', 'error'); return; }
      if (st && en && en < st) { toast('تاريخ النهاية قبل تاريخ البدء', 'error'); return; }
      guard(function () {
        k.name = $('afName').value.trim(); if (!k.name) delete k.name;
        k.month = m; k.year = y; k.completedPages = pg; k.totalPages = TOTAL_PAGES; k.notes = $('afNotes').value.trim();
        if (st) k.startDate = st; else delete k.startDate; if (en) k.endDate = en; else delete k.endDate;
        if (isNew) { k.id = Date.now(); k.dateArchived = new Date().toISOString(); S.archive = S.archive.concat([k]); }
        saveArchive(); render(); showArchive(); toast(isNew ? 'أُضيفت الختمة' : 'حُفظ التعديل');
      });
    };
  }

  /* ---------- sauvegarde / restauration ---------- */
  var KEYS = ['completed_pages', 'cycle_start', 'archived_khatmas', 'hijri_offset', 'mk_log', 'mk_font', 'mk_bookmarks', 'mk_last', 'mk_night', 'mk_speed', 'mk_adhkar', 'mk_tasbih', 'mk_dua_fav', 'mk_dua_prog', 'mk_hifz', 'mk_read', 'mk_adk_custom', 'mk_qfont', 'mk_kh_active', 'mk_khatmas', 'mk_pt', 'mk_pin', 'mk_fajr', 'mk_cont', 'mk_crfs', 'mk_view', 'mk_turn', 'mk_ink', 'mk_theme', 'mk_tslog', 'mk_rec', 'mk_rec_log', 'mk_tsopt', 'mk_segnotes', 'mk_notes', 'mk_act',
    /* v2.33.0 — إعدادات كانت لا تُنقل مع النسخة */ 'mk_pr_how', 'mk_pr_font', 'mk_pr_speed', 'mk_pr_rk', 'mk_pr_fat', 'mk_recite', 'mk_rc_gap', 'mk_rc_range', 'mk_rc_rate', 'mk_rc_rep', 'mk_rc_smooth', 'mk_rc_stop', 'mk_rc_unit', 'mk_tafsir', 'mk_tf_fs', 'mk_tf_speed', 'mk_lt_mode', 'mk_crspd', 'mk_lt_eng'];
  /* المفاتيح التي قيمتها JSON : تُفحص قبل الاستعادة */
  var KJSON = { completed_pages: 'o', archived_khatmas: 'a', mk_log: 'o', mk_bookmarks: 'a', mk_adhkar: 'o', mk_tasbih: 'o', mk_hifz: 'o', mk_read: 'a', mk_adk_custom: 'a', mk_kh_active: 'o', mk_khatmas: 'a', mk_tslog: 'a', mk_rec: 'o', mk_rec_log: 'a', mk_notes: 'o', mk_act: 'o', mk_last: 'o' };
  /* v2.36.1 — مفاتيح الختمة تُستعاد معا : ما ينقص منها في الملف يُحذف من الهاتف، وإلا اختلطت ختمتان (الختمة الأصلية لا تكتب mk_kh_active) */
  var KHKEYS = ['completed_pages', 'cycle_start', 'mk_read', 'mk_rec', 'mk_rec_log', 'mk_last', 'mk_kh_active', 'mk_khatmas'];
  /* exact : لقطة ما قبل الاستعادة، تذكر المفاتيح الغائبة أيضا (null) ليعيد الرجوعُ الحالةَ كما كانت */
  function exportData(exact) {
    var data = {}; KEYS.forEach(function (k) { var v = LS.get(k); if (v != null || exact === true) data[k] = v; });
    var o = { app: 'MAMINA-Khatma', version: VERSION, exportedAt: new Date().toISOString(), data: data }; if (exact === true) o.exact = 1;
    return JSON.stringify(o);
  }
  /* v2.40.0 — نسخة وصلت من غيرك قد تحمل شيفرة مكان رقم أو اسم : تُنزع علامات الوسوم من كل النصوص، وعلامات التنصيص مما ليس نصا كتبه المستخدم */
  var FREE = /^(name|n|t|x|txt|text|title|note|label|lbl|ref|src|v|d)$/;
  function clean(v, k) {
    if (typeof v === 'string') { v = v.replace(/</g, '‹').replace(/>/g, '›'); return FREE.test(k || '') ? v : v.replace(/["'`]/g, ''); }
    if (Array.isArray(v)) return v.map(function (x) { return clean(x, k); });
    if (v && typeof v === 'object') { var o = {}; Object.keys(v).forEach(function (q) { if (q === '__proto__') return; o[q.replace(/[<>"'`]/g, '')] = clean(v[q], q); }); return o; }
    return v;
  }
  function cleanRaw(s) { var t = String(s), v; if (/^\s*[\[{]/.test(t)) { try { v = JSON.parse(t); return JSON.stringify(clean(v, '')); } catch (e) { } } return t.replace(/[<>"'`]/g, ''); }
  function importData(txt) {
    var raw = String(txt || ''), o = null;
    /* tolérance : BOM, espaces, texte autour (message WhatsApp, note), guillemets typographiques */
    var t = raw.replace(/^\uFEFF/, '').trim();
    var i = t.indexOf('{'), j = t.lastIndexOf('}');
    /* v2.36.1 — يُقرأ النص كما هو أولا؛ ولا تُبدَّل “ ” إلا إن تعذّر ذلك (كانت ملاحظة فيها “ ” تجعل نسخة سليمة غير مقروءة) */
    if (i >= 0 && j > i) { t = t.slice(i, j + 1); try { o = JSON.parse(t); } catch (e) { try { o = JSON.parse(t.replace(/[\u201C\u201D]/g, '"')); } catch (e2) { o = null; } } }
    if (!o) { toast('تعذّرت قراءة النسخة (' + raw.length + ' حرفا، تبدأ بـ «' + esc(raw.slice(0, 12)) + '»). استعمل «نسخ النسخة الاحتياطية كنص» ثم الصق هنا.', 'error'); return; }
    if (o && !o.data && (o.completed_pages != null || o.cycle_start != null || o.archived_khatmas != null)) o = { app: 'MAMINA-Khatma', data: o, exportedAt: '' };
    if (!o || o.app !== 'MAMINA-Khatma' || !o.data || typeof o.data !== 'object') { toast('هذه ليست نسخة احتياطية من MAMINA-Khatma', 'error'); return; }
    Object.keys(o.data).forEach(function (k) { if (o.data[k] != null && typeof o.data[k] !== 'string') o.data[k] = JSON.stringify(o.data[k]); });
    var d = o.data;
    try {
      Object.keys(KJSON).forEach(function (k) { if (d[k] == null) return; var v = JSON.parse(d[k]); if (v == null) return; if (typeof v !== 'object' || Array.isArray(v) !== (KJSON[k] === 'a')) throw 0; });
    } catch (e) { toast('بيانات النسخة تالفة', 'error'); return; }
    var mine = o.exact === 1 && txt === LS.get('mk_before_import'); /* لقطة صنعها التطبيق نفسه : تعود كما كانت حرفا حرفا */
    confirmBox('استبدال البيانات الحالية بالنسخة المؤرخة ' + String(o.exportedAt || '').slice(0, 10) + '؟ (تُحفظ نسخة من البيانات الحالية قبل الاستبدال)', function () {
      LS.set('mk_before_import', exportData(true));
      var kh = d.completed_pages != null || d.cycle_start != null;
      KEYS.forEach(function (k) {
        if (d[k] != null) LS.set(k, mine ? String(d[k]) : cleanRaw(d[k]));
        else if (o.exact === 1 || (kh && KHKEYS.indexOf(k) >= 0)) { try { localStorage.removeItem(k); } catch (e) { } }
      });
      toast('تمت الاستعادة'); setTimeout(function () { location.reload(); }, 600);
    }, 'استعادة');
  }
  function downloadBackup() {
    var mark = function () { LS.set('mk_last_backup', String(Date.now())); try { renderTips(); } catch (e) { } }; /* v2.33.0 — لا تُعدّ النسخة محفوظة إن أُلغيت المشاركة */
    var txt = exportData(); var name = 'MAMINA-Khatma-sauvegarde-' + localISO() + '.json';
    var file = null;
    try { file = new File([txt], name, { type: 'application/json' }); } catch (e) { }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: 'MAMINA-Khatma — نسخة احتياطية' }).then(mark, function () { });
      return;
    }
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    mark(); toast('تم تنزيل النسخة الاحتياطية');
  }

  /* ---------- réglages ---------- */
  /* ---------- قفل التطبيق ---------- */
  function lockSettings() {
    var L = window.__LOCK, box = $('lkSet'); if (!L || !box) return;
    var on = !!L.get();
    var idle = on && typeof L.get().idle === 'number' ? L.get().idle : 60000;
    box.innerHTML = '<p class="note">' + (on ? '🔒 التطبيق محمي برمز: يُطلب عند فتحه، وعند كل إجراء حساس (إلغاء ورد مكتمل، بدء ختمة جديدة، حفظ الختمة، حذف علامة أو ختمة، استعادة نسخة، تغيير تاريخ بدء الختمة).' : 'احمِ بياناتك من عبث الأطفال: رمز من 4 أحرف أو أرقام على الأقل يُطلب عند فتح التطبيق وعند كل إجراء حساس.') + '</p>' +
      (on ? '<div class="row"><label>القفل بعد الخروج</label><div class="chips" id="lkIdle">' + [[0, 'فورا'], [60000, 'دقيقة'], [300000, '5 دقائق']].map(function (x) { return '<button class="chip' + (idle === x[0] ? ' on' : '') + '" data-idle="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div></div>' : '') +
      (on ? '<div class="reader-nav"><button class="btn ghost" id="lkChg">تغيير الرمز</button><button class="btn ghost" id="lkOff">إلغاء القفل</button></div><button class="btn ghost" style="width:100%" id="lkNow">قفل الآن</button>'
        : '<button class="btn primary" style="width:100%" id="lkNew">🔒 إنشاء رمز الدخول</button>');
    if (on) $('lkIdle').onclick = function (e) { var c = e.target.closest('[data-idle]'); if (!c) return; var v = +c.getAttribute('data-idle'); guard(function () { L.setIdle(v); toast('حُفظ'); showSettings(); }, showSettings); };
    if (on) { $('lkChg').onclick = function () { askOld(function () { newCode('تغيير الرمز'); }); }; $('lkOff').onclick = function () { askOld(function () { L.set(null); toast('أُلغي القفل'); showSettings(); }); }; $('lkNow').onclick = function () { closeModal(); L.lock(); }; }
    else $('lkNew').onclick = function () { newCode('إنشاء رمز الدخول'); };
  }
  function askOld(next) {
    openModal('الرمز الحالي', '<input class="field" id="lkOld" type="password" autocomplete="off" placeholder="الرمز الحالي"><p class="note" id="lkOldMsg"></p><div class="reader-nav"><button class="btn ghost" id="lkOldNo">إلغاء</button><button class="btn primary" id="lkOldOk">متابعة</button></div>');
    $('lkOldNo').onclick = showSettings;
    $('lkOldOk').onclick = function () { window.__LOCK.check($('lkOld').value).then(function (ok) { if (ok) next(); else $('lkOldMsg').textContent = 'الرمز غير صحيح'; }); };
  }
  function newCode(title) {
    openModal(title, '<p class="note">4 أحرف أو أرقام على الأقل (مثل 1234 أو أحمد). الأرقام العربية والهندية سواء.</p>' +
      '<input class="field" id="lkA" type="password" autocomplete="off" placeholder="الرمز الجديد"><input class="field" id="lkB" type="password" autocomplete="off" placeholder="أعد كتابة الرمز">' +
      '<input class="field" id="lkH" maxlength="60" placeholder="تلميح يذكّرك بالرمز (اختياري)"><p class="note" id="lkErr"></p>' +
      '<p class="note">احفظ الرمز في مكان آمن: إن نسيته لا يمكن فتح التطبيق إلا بالتلميح.</p>' +
      '<div class="reader-nav"><button class="btn ghost" id="lkNo">إلغاء</button><button class="btn primary" id="lkOk">حفظ الرمز</button></div>');
    $('lkNo').onclick = showSettings;
    $('lkOk').onclick = function () {
      var a = $('lkA').value, b = $('lkB').value, L = window.__LOCK;
      if (!L.valid(a)) { $('lkErr').textContent = 'الرمز قصير: 4 أحرف أو أرقام على الأقل.'; return; }
      if (a.trim() !== b.trim()) { $('lkErr').textContent = 'الرمزان غير متطابقين.'; return; }
      L.setCode(a, $('lkH').value).then(function () { toast('حُفظ رمز الدخول'); showSettings(); });
    };
  }
  function showSettings() {
    var SIC = { '🌓': 'i-contrast', '🔖': 'i-quran', '🕌': 'i-mosque', '⏰': 'i-alarm', '📿': 'i-beads', '🌙': 'i-cal', '🎧': 'i-headphones', '🔒': 'i-lock', '💾': 'i-save' }; /* v2.30.0 — أيقونات خطية لعناوين الإعدادات */
    function sec(ic, t, body) { return '<section class="set-sec"><h4><span class="set-ic">' + (SIC[ic] ? '<svg class="ico"><use href="#' + SIC[ic] + '"/></svg>' : ic) + '</span>' + t + '</h4>' + body + '</section>'; }
    var hfs = window.__HIFZSET ? window.__HIFZSET.fs() : 32;
    var h = '' +
      sec('🌓', 'المظهر',
        '<div class="row"><label>مظهر التطبيق</label><div class="chips" id="thChips">' + [['auto', 'تلقائي'], ['day', 'نهاري'], ['night', 'ليلي']].map(function (t) { return '<button class="chip' + (S.theme === t[0] ? ' on' : '') + '" data-th="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div></div>' +
        '<p class="note">«تلقائي» يتبع إعداد الهاتف (فاتح أو داكن). المصحف يتبع المظهر، وزر 🌙 في القارئ يبدّل بين النهاري والليلي.</p>') +
      sec('🔖', 'عرض المصحف',
        '<div class="row"><label>طريقة العرض</label><div class="chips" id="vwChips">' + [['print', 'صفحات المطبوع'], ['big', 'خط كبير'], ['cont', 'متصلة']].map(function (t) { return '<button class="chip' + (S.view === t[0] ? ' on' : '') + '" data-vw="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div></div>' +
        '<p class="note">صفحات المطبوع: الصفحة بأسطرها الخمسة عشر كما في مصحف المدينة لورش؛ أول كلمة وآخر كلمة من كل آية في سطرهما، والانكسار داخل الآية تقديري. خط كبير: النص يتكيّف مع الشاشة. متصلة: بلا فواصل بملء الشاشة.</p>' +
        '<div class="row"><label>تقليب الصفحات</label><div class="chips" id="tnChips"><button class="chip' + (S.turn !== 'slide' ? ' on' : '') + '" data-tn="scroll">↕ تمرير</button><button class="chip' + (S.turn === 'slide' ? ' on' : '') + '" data-tn="slide">↔ انزلاق الصفحة</button></div></div>' +
        '<div class="row"><label>ألوان المصحف</label><div class="chips" id="ikChips"><button class="chip' + (S.ink !== 'mono' ? ' on' : '') + '" data-ik="color">ملوّنة</button><button class="chip' + (S.ink === 'mono' ? ' on' : '') + '" data-ik="mono">حبر واحد</button></div></div>' +
        '<p class="note">في القارئ: إصبعان على الصفحة يُظهران المجهر (حرّكه بإصبع، وأغلقه بـ ×)، ولمسة على الآية تفتح العلامة والتفسير، وزر 👁 أسفل الشاشة لاختبار حفظك.</p>' +
        '<div class="row qf-row"><label>خط المصحف</label><div class="chips" id="qfChips">' + ['s', 'a', 'k'].map(function (k) { return '<button class="chip' + (S.qf === k ? ' on' : '') + '" data-qf="' + k + '">' + QFONTS[k] + '</button>'; }).join('') + '</div></div>' +
        '<p class="note qf-sample" id="qfSample">بِسْمِ اِ۬للَّهِ اِ۬لرَّحْمَٰنِ اِ۬لرَّحِيمِ</p>' +
        '<div class="row"><label>حجم خط المصحف</label><div class="stepper"><button id="fM">−</button><output id="fV">' + S.font + '</output><button id="fP">+</button></div></div>' +
        '<div class="row"><label>حجم خط الحفظ</label><div class="stepper"><button id="hsM">−</button><output id="hsV">' + hfs + '</output><button id="hsP">+</button></div></div>' +
        '<div class="row"><label>سرعة التلاوة في الحفظ</label><div class="chips" id="rtChips">' + (window.__HIFZSET ? window.__HIFZSET.rates.map(function (r) { return '<button class="chip' + (window.__HIFZSET.rate() === r ? ' on' : '') + '" data-rt="' + r + '">' + r + '×</button>'; }).join('') : '') + '</div></div>' +
        '') +
      sec('🕌', 'أوقات الصلاة والأذان', '<div id="setPt"></div>') +
      sec('⏰', 'منبه الفجر الذكي', '<div id="setFajr"></div>') +
      sec('📿', 'المسبحة', '<div id="setTsb"></div>') +
      sec('🌙', 'التاريخ والختمة',
        '<div class="row"><label>تعديل التاريخ الهجري (يوم)</label><div class="stepper"><button id="oM">−</button><output id="oV">' + (S.offset > 0 ? '+' : '') + S.offset + '</output><button id="oP">+</button></div></div>' +
        '<button class="btn ghost" id="bHijri" style="width:100%">📅 التقويم الهجري والمواعيد القادمة</button>' +
        '<div class="kh-set"><div class="kh-cur"><b>' + esc(KH.name) + '</b><small>' + DAYS + ' يوما · نحو ' + Math.round(TOTAL_PAGES / DAYS * 10) / 10 + ' صفحة في اليوم</small><button class="link sm" id="khEdit">تعديل</button></div>' +
        KHS.map(function (k) { return '<div class="kh-row"><span>' + esc(k.name) + ' <small>' + k.days + ' يوما</small></span><span><button class="link sm" data-khgo="' + esc(k.id) + '">فتح</button> <button class="link sm" data-khdel="' + esc(k.id) + '">حذف</button></span></div>'; }).join('') +
        '<button class="btn ghost" id="khAdd">＋ إضافة ختمة أخرى (تدبر، مراجعة…)</button></div>' +
        '<button class="btn primary" style="width:100%;margin:8px 0" id="bResched">📅 إعادة جدولة الختمة الحالية</button>' +
        '<div class="row"><label>تاريخ بدء الختمة الحالية</label><input class="field" style="width:auto" type="date" id="cStart" value="' + esc(S.cycleStart) + '"></div>' +
        '<p class="note ks-info" id="cInfo"></p>' +
        '<div class="chips" id="cQuick"><button class="chip" data-cq="hm">أول الشهر الهجري الحالي</button><button class="chip" data-cq="hp">أول الشهر الهجري الماضي</button><button class="chip" data-cq="td">اليوم</button></div>' +
        '<p class="note">اليوم الأول للختمة هو تاريخ البدء، والختمة 30 يوما. إن تجاوزتَ المدة لا تبدأ ختمة جديدة تلقائيا: يبقى ما فاتك دَينا تستدركه، ويُبيَّن كم مضى على انتهاء المدة. تغيير التاريخ لا يمسح شيئا من تقدّمك.</p>' +
        '<button class="btn ghost" id="bReset">بدء ختمة جديدة دون حفظ في السجل</button>') +
      sec('🎧', 'الاستماع دون اتصال', '<p class="note">احفظ تلاوة سورة أو ورد أو جزء أو المصحف كاملا في هاتفك، لتسمعها دون إنترنت.</p><button class="btn ghost" id="bOffl" style="width:100%">🎧 التلاوات المحفوظة</button>') +
      sec('🔒', 'قفل التطبيق', '<div id="lkSet"></div>') +
      sec('💾', 'النسخ الاحتياطي',
        '<p class="note">بياناتك محفوظة في هذا الجهاز فقط. احفظ نسخة احتياطية بانتظام، خاصة قبل تغيير الهاتف أو مسح بيانات المتصفح.</p>' +
        '<button class="btn primary" style="width:100%;margin-bottom:8px" id="bExport">💾 حفظ / مشاركة نسخة احتياطية</button>' +
        '<button class="btn ghost" id="bCopy">نسخ النسخة الاحتياطية كنص</button>' +
        '<label class="btn ghost" style="display:flex;align-items:center;justify-content:center">📂 استعادة من ملف<input type="file" id="bFile" hidden></label>' +
        '<textarea class="field" id="bText" placeholder="أو الصق نص النسخة الاحتياطية هنا"></textarea>' +
        '<button class="btn ghost" id="bImport">استعادة من النص الملصق</button>' + (LS.get('mk_before_import') ? '<button class="btn ghost" id="bUndoImp">↩ الرجوع إلى بياناتي قبل آخر استعادة</button>' : '')) +
      '<p class="note">الإصدار ' + VERSION + ' · نص المصحف: مجمع الملك فهد لطباعة المصحف الشريف (رواية ورش، الإصدار 10). الأذكار والأدعية: حصن المسلم للدكتور سعيد بن علي بن وهف القحطاني، نسخة Abdellah SELLAM (رخصة MIT). الخطوط: خط مجمع الملك فهد لورش، وشهرزاد وأميري قرآن وأميري وتجوال (رخصة OFL). أوقات الصلاة: مكتبة adhan من Batoul Apps (رخصة MIT).</p>';
    openModal('الإعدادات', versionBox('verSet') + h); bindVersion($('mBody'));
    function setOff(n) { S.offset = Math.max(-3, Math.min(3, n)); LS.set('hijri_offset', String(S.offset)); $('oV').textContent = (S.offset > 0 ? '+' : '') + S.offset; renderDate(); }
    $('oM').onclick = function () { setOff(S.offset - 1); }; $('oP').onclick = function () { setOff(S.offset + 1); };
    $('fM').onclick = function () { setFont(S.font - 2); $('fV').textContent = S.font; }; $('fP').onclick = function () { setFont(S.font + 2); $('fV').textContent = S.font; };
    function cInfo() {
      var g = isoDate(S.cycleStart); if (!g || !$('cInfo')) return;
      var h = hijri(g), e = elapsedDays(), od = overdueDays();
      var w = WEEKDAYS[g.getDay()] + ' ' + h.day + ' ' + HMONTHS[h.month - 1] + ' ' + h.year + ' هـ';
      $('cInfo').textContent = 'البداية: ' + w + ' · ' + (e < 1 ? 'تبدأ بعد ' + daysGen(1 - e) : od ? 'مضت المدة كاملة، وانتهت منذ ' + daysGen(od) : 'اليوم هو اليوم ' + e + ' من ' + DAYS);
    }
    function setStart(v) { guard(function () { S.cycleStart = v; LS.set('cycle_start', S.cycleStart); S.sel = null; render(); $('cStart').value = v; cInfo(); toast('تم تحديث تاريخ بدء الختمة'); }, function () { showSettings(); }); }
    cInfo();
    $('khEdit').onclick = function () { khForm(true); };
    $('bResched').onclick = function () { showSchedule('resched'); };
    $('bHijri').onclick = showHijriAdjust;
    $('khAdd').onclick = function () { khForm(false); };
    $('mBody').querySelectorAll('[data-khgo]').forEach(function (b) { b.onclick = function () { switchKh(b.getAttribute('data-khgo')); showSettings(); }; });
    $('mBody').querySelectorAll('[data-khdel]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-khdel'), k = null; KHS.forEach(function (x) { if (String(x.id) === id) k = x; }); if (!k) return; guard(function () { confirmBox('حذف «' + k.name + '» وتقدّمها؟ لا يمكن التراجع (احفظ نسخة احتياطية أولا).', function () { KHS = KHS.filter(function (x) { return x !== k; }); saveKH(); render(); showSettings(); }, 'حذف'); }); }; });
    $('cStart').onchange = function (e) { var v = e.target.value; if (v) setStart(v); };
    $('cQuick').onclick = function (e) {
      var c = e.target.closest('[data-cq]'); if (!c) return; var k = c.getAttribute('data-cq');
      var t = new Date(); t = new Date(t.getFullYear(), t.getMonth(), t.getDate());
      if (k !== 'td') { t.setDate(t.getDate() - (hijri(t).day - 1)); if (k === 'hp') { t.setDate(t.getDate() - 1); t.setDate(t.getDate() - (hijri(t).day - 1)); } }
      setStart(localISO(t));
    };
    lockSettings();
    if (window.__TSBSET) window.__TSBSET.mount($('setTsb'));
    if (window.__PT && $('setPt')) window.__PT.mountSettings($('setPt'));
    if (window.__FAJR && $('setFajr')) window.__FAJR.mount($('setFajr'));
    $('hsM').onclick = function () { if (window.__HIFZSET) $('hsV').textContent = window.__HIFZSET.setFs(+$('hsV').textContent - 2); };
    $('hsP').onclick = function () { if (window.__HIFZSET) $('hsV').textContent = window.__HIFZSET.setFs(+$('hsV').textContent + 2); };
    $('rtChips').onclick = function (e) { var c = e.target.closest('[data-rt]'); if (!c || !window.__HIFZSET) return; window.__HIFZSET.setRate(+c.getAttribute('data-rt')); $('rtChips').querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === c); }); };
    var chipSet = function (id, attr, fn) { $(id).onclick = function (e) { var c = e.target.closest('[' + attr + ']'); if (!c) return; fn(c.getAttribute(attr)); $(id).querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === c); }); }; };
    chipSet('thChips', 'data-th', setTheme);
    chipSet('vwChips', 'data-vw', function (v) { if (v === 'cont' && S.view !== 'cont') LS.set('mk_view_prev', S.view); S.view = v; LS.set('mk_view', v); LS.set('mk_cont', v === 'cont' ? '1' : '0'); applyCont(); });
    chipSet('tnChips', 'data-tn', function (v) { S.turn = v; LS.set('mk_turn', v); applyCont(); });
    chipSet('ikChips', 'data-ik', setInk);
    $('qfChips').onclick = function (e) { var c = e.target.closest('[data-qf]'); if (!c) return; setQFont(c.getAttribute('data-qf')); $('qfChips').querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === c); }); };
    if ($('bOffl')) $('bOffl').onclick = function () { if (window.__OFFL) window.__OFFL.manage(); };
    $('bExport').onclick = downloadBackup;
    $('bCopy').onclick = function () { var t = exportData(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast('تم النسخ'); }, function () { $('bText').value = t; $('bText').select(); toast('انسخ النص الظاهر'); }); };
    $('bFile').onchange = function (e) { var f = e.target.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { var txt = r.result; guard(function () { importData(txt); }); }; r.readAsText(f); };
    $('bImport').onclick = function () { var txt = $('bText').value.trim(); guard(function () { importData(txt); }); };
    if ($('bUndoImp')) $('bUndoImp').onclick = function () { guard(function () { importData(LS.get('mk_before_import')); }); };
    $('bReset').onclick = function () { guard(function () { confirmBox('بدء ختمة جديدة؟ سيُمسح تقدم الختمة الحالية (يمكنك حفظ نسخة احتياطية أولا).', function () { S.completed = {}; saveCompleted(); clearRead(); REC = null; LS.set('mk_rec', 'null'); RECLOG = []; LS.set('mk_rec_log', '[]'); S.cycleStart = localISO(); LS.set('cycle_start', S.cycleStart); S.sel = null; render(); setTimeout(function () { showSchedule('new'); }, 400); toast('بدأت ختمة جديدة'); }, 'بدء'); }); };
  }

  /* ---------- événements ---------- */
  function selectDay(d) { S.sel = d === currentDay() ? null : d; render(); $('wardCard').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  if ($('wSeg')) { $('wSeg').addEventListener('click', function (e) { var b = e.target.closest('[data-wseg]'); if (b) setSeg(b.getAttribute('data-wseg')); }); setSeg(LS.get('mk_wseg') || 'days'); }
  if ($('juzGrid')) $('juzGrid').addEventListener('click', function (e) { var b = e.target.closest('[data-page]'); if (b) openPage(parseInt(b.getAttribute('data-page'), 10)); });
  $('dayGrid').addEventListener('click', function (e) { var b = e.target.closest('[data-d]'); if (b) selectDay(parseInt(b.getAttribute('data-d'), 10)); });
  if ($('wLagLine')) $('wLagLine').onclick = lagSheet;
  $('missedBanner').addEventListener('click', function (e) { var b = e.target.closest('[data-d]'); if (b) selectDay(parseInt(b.getAttribute('data-d'), 10)); });
  $('btnDone').onclick = function () { toggleDay(S.sel || currentDay()); };
  $('btnRead').onclick = openRec;
  $('btnBackToday').onclick = function () { S.sel = null; render(); };
  $('btnResume').onclick = showRecLog;
  if ($('btnPray')) $('btnPray').onclick = function () { if (window.__PRAY) window.__PRAY.sheet(); };
  /* v2.22.0 — أُلغيت العلامة السريعة للصلاة : علامة الورد 🔖 هي علامة الصلاة نفسها. تُنقل علامة الصلاة القديمة إلى «علاماتي» */
  if (PIN && PIN.p) { var pm = { page: PIN.p, day: dayOfPage(PIN.p), t: PIN.t || Date.now(), name: 'علامة الصلاة السابقة' }; if (PIN.k) pm.k = PIN.k; S.marks = [pm].concat(S.marks).slice(0, 100); saveMarks(); PIN = null; LS.set('mk_pin', 'null'); }
  $('btnMarks').onclick = showMyMarks;
  $('btnArchive').onclick = showArchive;
  $('btnArchiveNow').onclick = function () { guard(archiveNow); };
  $('btnKhatm').onclick = showKhatm;
  $('hKhatm').onclick = showKhatm; $('hNewKh').onclick = function () { guard(archiveNow); };
  if ($('khBar')) $('khBar').addEventListener('click', function (e) { var c = e.target.closest('[data-kh]'); if (c) switchKh(c.getAttribute('data-kh')); });
  $('btnSettings').onclick = showSettings;
  $('btnShare').onclick = function () { window.open('https://wa.me/?text=' + encodeURIComponent('🔖 MAMINA-Khatma — ختمة القرآن الكريم في 30 يوما برواية ورش\n' + APP_URL), '_blank'); };
  $('mClose').onclick = closeModal;
  $('modal').addEventListener('click', function (e) { if (e.target.id === 'modal') closeModal(); });
  $('rClose').onclick = closeReader;
  $('rCont').onclick = function () { if (!S.cont) LS.set('mk_view_prev', S.view); setCont(!S.cont); };
  $('rView').onclick = function (e) { e.stopPropagation(); var pp = $('rViewPop'); pp.hidden = !pp.hidden; };
  document.addEventListener('click', function (e) { var pp = $('rViewPop'); if (pp && !pp.hidden && !e.target.closest('#rViewPop,#rView')) pp.hidden = true; });
  $('rTurnS').onclick = function () { $('rViewPop').hidden = true; setTurn('scroll'); };
  $('rTurnL').onclick = function () { $('rViewPop').hidden = true; setTurn('slide'); };
  $('rInkC').onclick = function () { $('rViewPop').hidden = true; setInk('color'); };
  $('rInkM').onclick = function () { $('rViewPop').hidden = true; setInk('mono'); };
  $('rViewP').onclick = function () { setView('print'); };
  $('rViewB').onclick = function () { setView('big'); };
  $('rFPrev').onclick = function () { goRel(-1); };
  $('rFNext').onclick = function () { goRel(1); };
  $('rSPrev').onclick = function () { goRel(-1); };
  $('rSNext').onclick = function () { goRel(1); };
  $('rFPage').onclick = function () { showReaderMenu(true); };
  $('rMenu').onclick = function () { showReaderMenu(false); };
  /* v2.19.0 — المجهر : إصبعان على الصفحة يُظهران عدسة مكبِّرة (×2.2)، تُحرَّك بإصبع وتُغلق بعلامة × */
  var LP = null;
  function closeLoupe() { if (LP) { LP.el.remove(); LP = null; } }
  function drawLoupe() {
    if (!LP) return;
    var x = LP.x, y = LP.y, W = LP.el.offsetWidth, Hh = LP.el.offsetHeight, Z = 2.2;
    LP.el.style.left = (x - W / 2) + 'px'; LP.el.style.top = (y - Hh / 2) + 'px';
    LP.el.style.visibility = 'hidden'; var under = document.elementFromPoint(x, y); LP.el.style.visibility = '';
    var sec = under && under.closest('#rBody .qpage'); if (!sec) return;
    if (sec !== LP.sec) { LP.sec = sec; LP.inner.innerHTML = sec.outerHTML.replace(/\sid="[^"]*"/g, ''); }
    var r = sec.getBoundingClientRect(), c = LP.inner.firstChild; if (!c) return;
    c.style.width = r.width + 'px';
    LP.inner.style.transform = 'translate(' + (W / 2 - (x - r.left) * Z) + 'px,' + (Hh / 2 - (y - r.top) * Z) + 'px) scale(' + Z + ')';
  }
  function openLoupe(x, y) {
    closeLoupe();
    var el = document.createElement('div'); el.className = 'loupe'; el.innerHTML = '<div class="lp-in"></div><button class="lp-x" aria-label="إغلاق المجهر">×</button>';
    $('reader').appendChild(el); LP = { el: el, inner: el.querySelector('.lp-in'), x: x, y: y, sec: null };
    if (window.__PL) window.__PL.fit(LP.inner);
    el.querySelector('.lp-x').onclick = function (e) { e.stopPropagation(); closeLoupe(); };
    el.addEventListener('touchmove', function (e) { if (!LP || e.touches.length !== 1) return; e.preventDefault(); LP.x = e.touches[0].clientX; LP.y = e.touches[0].clientY - (LP.dy || 0); drawLoupe(); }, { passive: false });
    el.addEventListener('touchstart', function (e) { if (!LP || e.touches.length !== 1 || e.target.closest('.lp-x')) return; LP.dy = e.touches[0].clientY - LP.y; }, { passive: true });
    el.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.target.closest('.lp-x')) return; var sx = e.clientX - LP.x, sy = e.clientY - LP.y; var mv = function (ev) { LP.x = ev.clientX - sx; LP.y = ev.clientY - sy; drawLoupe(); }; var up = function () { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); }; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); });
    drawLoupe();
    setTimeout(function () { if (LP && LP.inner.firstChild && window.__PL) { window.__PL.fit(LP.inner); drawLoupe(); } }, 30);
  }
  $('rBody').addEventListener('touchstart', function (e) { if (e.touches.length === 2) { var t = e.touches; openLoupe((t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2); } }, { passive: true });
  $('rBody').addEventListener('scroll', function () { if (LP) { LP.sec = null; drawLoupe(); } }, { passive: true });
  window.__LOUPE = { open: openLoupe, close: closeLoupe };
  /* اختبار في المصحف : الآيات مستورة، وتظهر بتمرير الإصبع */
  function setRHide(on) { MW = null; revTo = -1; if (on) wordify(); $('rBody').classList.toggle('masked', on); $('rHide').classList.toggle('on', on); $('rReHide').hidden = !on; $('rBody').querySelectorAll('.rev').forEach(function (x) { x.classList.remove('rev'); }); }
  /* ===== v2.30.0 — التسميع المباشر في المصحف (الورد والمصحف العادي، بكل أوضاع العرض) =====
     الآيات مستورة، ويبدأ التسميع من أول كلمة مستورة ظاهرة على الشاشة (أو بعد آخر كلمة أظهرتها بالإصبع)،
     وتظهر الكلمات مع القراءة ويتحرك النص معها حتى نهاية ما هو معروض. والإصبع يبقى يعمل معه. */
  function liveWords() {
    var b = $('rBody'), print = !!b.querySelector('.aya.pa .w');
    var els = print ? [].filter.call(b.querySelectorAll('.aya.pa'), function (e) { return !!e.querySelector('.w'); }) : [].slice.call(b.querySelectorAll('.mw:not(.ano)'));
    return els.map(function (e) { var a = e.getAttribute('data-k') ? e : e.closest('[data-k]'); return { el: e, w: (e.querySelector('.w') || e).textContent, k: a ? a.getAttribute('data-k') : '' }; });
  }
  var LIVE_MUSHAF = {
    id: 'mushaf',
    body: function () { return $('rBody'); },
    /* v2.35.0 — من بدأ التلاوة من موضع آخر يُنتقل إليه، ويُكمل التسميع من الكلمة التي وصل إليها */
    jump: function (x) {
      var L = window.__LIVETS; L.stop(true); this._to = x; toast('🎙 ' + window.__FIND.label(x));
      pendingAya = x.endK; openPage(x.endP); var me = this, n = 0;
      var t = setInterval(function () { if ($('reader').hidden || ++n > 60) { clearInterval(t); me._to = null; return; } if (!$('rBody').querySelector('.aya[data-k="' + x.endK + '"] .mw') || n < 4) return; clearInterval(t); setTimeout(function () { if (!$('reader').hidden) L.start(me); }, 250); }, 100);
    },
    setup: function () {
      if (!$('rBody').classList.contains('masked')) setRHide(true);
      var list = liveWords(), b = $('rBody'), top = b.getBoundingClientRect().top, fromEl = null;
      for (var i = 0; i < list.length; i++) { var e = list[i].el; if (e.classList.contains('rev')) continue; if (e.getBoundingClientRect().bottom > top + 4) { fromEl = e; break; } }
      if (!fromEl) for (var j = 0; j < list.length; j++) if (!list[j].el.classList.contains('rev')) { fromEl = list[j].el; break; }
      if (this._to) { var to = this._to, c = -1; this._to = null; for (var z = 0; z < list.length; z++) if (list[z].k === to.endK && ++c === Math.min(to.endI + 1, 999)) { fromEl = list[z].el; break; } else if (c >= 0 && list[z].k !== to.endK) { fromEl = list[z].el; break; }
        for (var y = list.findIndex(function (v) { return v.k === to.k; }); y >= 0 && list[y].el !== fromEl; y++) list[y].el.classList.add('rev'); /* ما قرأه قبل الانتقال يظهر */ }
      b.classList.add('live'); $('reader').classList.add('fs'); $('rEdge').classList.remove('open'); rAH.cancel();
      return { list: list, fromEl: fromEl };
    },
    teardown: function () { $('rBody').classList.remove('live'); },
    onPaint: function (e) { var nx = e.nextElementSibling; if (nx && nx.classList.contains('ano')) nx.classList.add('rev'); },
    follow: function (e) { if (!$('reader').classList.contains('slidev')) return false; try { e.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } catch (x) { } return true; },
    status: function (act, q, n) {
      $('rLive').classList.toggle('on', act); $('rLive').setAttribute('aria-label', act ? 'إيقاف التسميع المباشر (' + q + ' من ' + n + ')' : 'التسميع المباشر: اقرأ من حفظك فتظهر الكلمات');
      $('rEdge').classList.toggle('lt-on', act);
    },
    summary: function (html) {
      openModal('🎙 نتيجة التسميع المباشر', html + '<div class="lt-opts" id="rLtO">' + window.__LIVETS.optsHTML() + '</div>' +
        '<div class="hd-row" style="margin-top:10px"><button class="btn primary sm" id="rLtAgain">🎙 أكمل التسميع من حيث وقفت</button><button class="btn sm" id="rLtShow">إظهار الآيات</button></div>');
      window.__LIVETS.bindOpts($('rLtO'));
      $('rLtAgain').onclick = function () { closeModal(); window.__LIVETS.start(LIVE_MUSHAF); };
      $('rLtShow').onclick = function () { closeModal(); setRHide(false); };
    }
  };
  function liveSheet() {
    var L = window.__LIVETS; if (!L) return;
    if (L.isOn()) { L.stop(); return; }
    if (!L.supported()) { L.notAvail('svc'); return; }
    openModal('🎙 التسميع المباشر في المصحف',
      '<p>تُستر الآيات، ثم اقرأ من حفظك دون لمس الهاتف: تظهر كل كلمة حين تقرؤها، ويتحرك النص معك. وإن بدأت من آية في موضع آخر عرفها وانتقل إليها. يبدأ من أول كلمة مستورة ظاهرة على الشاشة، ويستمر حتى نهاية ما هو معروض.</p>' +
      '<ul class="ab-list"><li>عند الخطأ: نغمتا تنبيه، ووميض أحمر للشاشة، واهتزاز حيث يسمح الهاتف. والكلمة المطلوبة تظهر بالأحمر (متروكة) أو بالبرتقالي (لا تطابق)، والرمادي لكلمة واحدة لم تُسمع.</li><li>لمس كلمة بإصبعك يُظهرها وما قبلها، ويُكمل التسميع من بعدها.</li><li>للإيقاف: المس اللسان الصغير، ثم 🎙.</li></ul>' +
      '<div class="lt-opts" id="rLtO0">' + L.optsHTML() + '</div>' +
      (L.consented() ? '' : '<p class="note"><b>الخصوصية (مع خدمة الهاتف وحدها):</b> تحتاج إلى الإنترنت، ويُرسَل صوتك أثناء التسميع إلى Apple أو Google لتحويله إلى نص. لا يحفظ التطبيق الصوت. أما المحرّك القرآني فلا يُرسل شيئا.</p>') +
      '<button class="btn primary" id="rLtGo" style="width:100%;margin-top:10px">▶ ابدأ' + (L.consented() ? '' : ' (موافق)') + '</button>');
    L.bindOpts($('rLtO0'));
    $('rLtGo').onclick = function () { if (!L.wantQ()) L.setConsent(); closeModal(); L.start(LIVE_MUSHAF); };
  }
  $('rLive').onclick = liveSheet;
  /* ===== «وضع الصلاة» — v2.31.0 (طلب Pr Ahmed، 25/12/2026)، وأعيدت كتابته في v2.32.0 (N24 وN25، 26/12/2026) =====
     طريقتان للبدء، تُختاران في نافذة البدء :
     ١) «آمين» : «آمين» بعد الفاتحة تُظهر الورد من الموضع المحفوظ.
     ٢) «التكبير» (للصلاة السرّية) : تكبيرة الإحرام تُظهر الورد؛ وتكبيرة الركوع تحفظ الموضع وتُظلم الشاشة؛
        ثم تُعدّ تكبيرات السجود، والرابعة بعد الركوع (القيام) تُظهر الورد من جديد.
     وفي الطريقتين : «السلام عليكم» تعيد إلى الاستعداد لصلاة أخرى، و«انتهيت» بعد السلام (أو الزرّ) تنهي الوضع.
     لا صوت ولا اهتزاز ولا تلوين. والقاعدة عند الشك : التكرار لا التجاوز. */
  var PRC = { lit: 12000, ghost: 30000, sus: 25000 }; /* الإضاءة بالوقت؛ أقلّ زمن ليُعدّ التكبير ركوعا والنص ثابت؛ مهلة تأكيد هذا الركوع */
  var PR = { st: 'off', phase: 'idle', how: 'amen', rk: 0, c: 0, lastK: 0, litT: 0, openQ: 0, pend: null, seen: {}, low: {}, mOff: 0, rak: 0, pn: 0, need: false, wake: null, t0: 0, startLbl: '', lis: 'starting', err: '', heard: '', tapT: 0, ending: false, tick: 0 }, PCMD = null;
  function prLev(a, b) { var m = a.length, k = b.length, p = [], c, i, j; for (j = 0; j <= k; j++) p[j] = j; for (i = 1; i <= m; i++) { c = [i]; for (j = 1; j <= k; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[k]; }
  function prCmd() {
    if (PCMD) return PCMD; var nz = window.__LIVETS._dbg.nz, fat = {};
    'بسم الله الرحمن الرحيم الحمد لله رب العالمين مالك ملك يوم الدين إياك نعبد وإياك نستعين اهدنا الصراط المستقيم صراط الذين أنعمت عليهم غير المغضوب ولا الضالين آمين أعوذ بالله من الشيطان الرجيم'.split(' ').forEach(function (w) { fat[nz(w)] = 1; });
    PCMD = { amen: nz('آمين'), dal: nz('الضالين'), allah: nz('الله'), wallah: nz('والله'), rahma: nz('ورحمة'), akbar: nz('أكبر'), salam: nz('السلام'), alaykum: nz('عليكم'), liman: nz('لمن'), hamidah: nz('حمده'), rabbana: nz('ربنا'), walak: nz('ولك'), lak: nz('لك'), hamd: nz('الحمد'), done: [nz('انتهيت'), nz('انتهينا')], fat: fat };
    return PCMD;
  }
  function prIsAmen(t, p) { var C = prCmd(); return t === C.amen || (/ضلين|دلين/.test(p || '') && t.length >= 3 && t.length <= 5 && prLev(t, C.amen) <= 1) || (t.length > C.dal.length && t.length <= C.dal.length + 4 && t.slice(-C.amen.length) === C.amen && /لين/.test(t)); }
  function prIsAllah(t) { var C = prCmd(); return t === C.allah || t === 'له' || (t.length >= 2 && t.length <= 4 && prLev(t, C.allah) <= 1 && /له/.test(t)); }
  /* الأوامر في نص واحد : A آمين، K تكبير، S «سمع الله لمن حمده» أو «ربنا ولك الحمد»، T «السلام عليكم»، X «انتهيت».
     exact للقراءات البديلة : صيغ تامة فقط.
     v2.32.0 (N27) — K كل «أكبر» (للعدّ والشاشة مظلمة)، وP «الله أكبر» كلمتين تامتين (وحدها تُقبل أثناء قراءة الورد) : ففي القرآن مئات الكلمات
     على بعد حرف واحد من «أكبر» و«آمين» (كفر، كبير، خبر، مبين، مهين…)، وW التسليم بـ«ورحمة» (وحده يُقبل أثناء القراءة) */
  function prFind(tk, exact) {
    var C = prCmd(), o = { A: [], K: [], P: [], S: [], H: [], T: [], W: [], X: [] }, i;
    for (i = 0; i < tk.length; i++) {
      var t = tk[i], p = i ? tk[i - 1] : '';
      if (exact ? t === C.amen : prIsAmen(t, p)) o.A.push(i);
      if (t === C.akbar) { o.K.push(i); if (p && (exact ? p === C.allah || p === C.wallah : prIsAllah(p))) o.P.push(i); }
      if (t === C.hamidah && p === C.liman) o.S.push(i);
      if (t === C.hamd && (p === C.walak || p === C.lak) && i > 1 && tk[i - 2] === C.rabbana) o.H.push(i);
      if (t === C.alaykum && p === C.salam) o.T.push(i);
      if (t === C.rahma && p === C.alaykum && i > 1 && tk[i - 2] === C.salam) o.W.push(i);
      if (C.done.indexOf(t) >= 0) o.X.push(i);
    }
    return o;
  }
  var prCache = {}, prCacheN = 0;
  function prAltCount(s) { if (!prCache[s]) { if (++prCacheN > 400) { prCache = {}; prCacheN = 0; } var f = prFind(window.__LIVETS.tokens(s), true), r = {}; Object.keys(f).forEach(function (k) { r[k] = f[k].length; }); prCache[s] = r; } return prCache[s]; }
  /* v2.32.0 (N24) — العدّ بدل الموضع : الأمر الجديد هو زيادة عدد مرات وروده في كل ما سُمع، ولو أعادت الخدمة كتابة ما قبله.
     وإن نقص العدد (كلمة محاها التصحيح) واستقرّ ثانية، صار الأقلّ هو الأساس فلا تضيع المرة التالية */
  function prEvents(toks, groups) {
    var f = prFind(toks, false), now = Date.now(), ev = [];
    ['K', 'P', 'A', 'S', 'H', 'T', 'W', 'X'].forEach(function (k) {
      var n = f[k].length, s = 0, i, x;
      (groups || []).forEach(function (g) { var m = 0; for (i = 0; i < g.length; i++) m = Math.max(m, prAltCount(g[i])[k]); s += m; });
      var cnt = Math.max(n, s), lo = PR.low[k];
      if (lo && now - lo.t > 1000) { PR.seen[k] = Math.min(PR.seen[k] || 0, lo.n); PR.low[k] = null; }
      var seen = PR.seen[k] || 0;
      if (cnt > seen) { for (x = 0; x < cnt - seen; x++) { var at = n - (cnt - seen) + x; ev.push({ k: k, i: at >= 0 && n > 0 && cnt === n ? f[k][at] : Infinity }); } PR.seen[k] = cnt; PR.low[k] = null; }
      else if (cnt < seen) { if (!PR.low[k] || PR.low[k].n !== cnt) PR.low[k] = { n: cnt, t: now }; }
      else PR.low[k] = null;
    });
    return ev.sort(function (a, b) { return a.i === b.i ? 0 : a.i - b.i; });
  }
  /* كلمات متتالية من الورد فيما سُمع أخيرا : تعيد الموضع الذي بعدها، أو -1. الفاتحة والبسملة وحدهما لا تكفيان */
  function prMatch(toks, lo, hi, near) {
    var L = window.__LIVETS, C = prCmd(), n = L.count(), a = Math.max(PR.mOff, toks.length - 10), best = -1, bl = 0;
    if (PR.mOff > toks.length) PR.mOff = a = toks.length;
    for (var i = Math.max(0, lo); i <= Math.min(n - 1, hi); i++) for (var h = a; h < toks.length; h++) {
      var k = 0, len = 0, own = 0;
      while (h + k < toks.length && i + k < n) { var w = toks[h + k], r = L.ref(i + k).s; if (w !== r && 1 - prLev(w, r) / Math.max(w.length, r.length) < 0.7) break; len += r.length; if (!C.fat[r]) own++; k++; }
      var need = near != null && i >= near && i <= near + 2 ? 2 : 3;
      if (k >= need && len >= 7 && (own || near != null) && k > bl) { bl = k; best = i + k; }
    }
    return best;
  }
  /* الفاتحة لا تُقرأ إلا قائما : ثلاث كلمات متتالية منها تكفي دليلا على القيام إن فاتت تكبيرته */
  function prFatiha(toks) {
    var C = prCmd(), t = ' ' + toks.slice(Math.max(PR.mOff, toks.length - 12)).join(' ') + ' ';
    if (!C.fq) { var nz = window.__LIVETS._dbg.nz; C.fq = ['الحمد لله رب', 'لله رب العالمين', 'ملك يوم الدين', 'مالك يوم الدين', 'إياك نعبد وإياك', 'اهدنا الصراط المستقيم', 'صراط الذين أنعمت', 'غير المغضوب عليهم'].map(function (x) { return ' ' + x.split(' ').map(nz).join(' ') + ' '; }); }
    return C.fq.some(function (x) { return t.indexOf(x) >= 0; });
  }
  function prAyaOf(i) {
    var L = window.__LIVETS, r = L.ref(Math.max(0, Math.min(L.count() - 1, i))); if (!r) return null;
    var a = r.el.matches('.aya[data-k][data-p]') ? r.el : r.el.closest('.aya[data-k][data-p]'); if (!a) return null;
    return { page: parseInt(a.getAttribute('data-p'), 10), k: a.getAttribute('data-k') };
  }
  function prAyStart(i) { var L = window.__LIVETS, k = L.ref(i).k; while (i > 0 && L.ref(i - 1).k === k) i--; return i; }
  function prLbl(R) { if (!R || !R.k) return ''; var p = R.k.split(':'); return 'سورة ' + (S.meta ? S.meta.suras[+p[0]] : p[0]) + '، آية ' + arNum(+p[1]); }
  function prInt(k, d, lo, hi) { var v = parseInt(LS.get(k), 10); return Math.max(lo, Math.min(hi, isNaN(v) ? d : v)); }
  function prFont() { return prInt('mk_pr_font', 38, 18, 44); }
  function prSpeed() { return prInt('mk_pr_speed', 7, 1, 15); }
  function prRk() { return prInt('mk_pr_rk', 2, 1, 4); }
  function prFat() { return prInt('mk_pr_fat', 20, 0, 120); }
  function prHow() { return LS.get('mk_pr_how') === 'takbir' ? 'takbir' : 'amen'; }
  function prOv() {
    var o = $('prayOv'); if (o) return o;
    o = document.createElement('div'); o.id = 'prayOv'; o.className = 'pray-ov'; o.hidden = true;
    o.innerHTML = '<div class="pr-in"><div class="pr-rak" id="prRak"></div><p class="pr-msg" id="prMsg"></p><p class="pr-where" id="prWhere"></p><p class="pr-ear" id="prEar"></p><p class="pr-heard" id="prHeard"></p><p class="pr-alt" id="prAlt">إن لم يُفهم صوتك: المس الشاشة مرتين متتاليتين فيظهر الورد.</p></div><button class="pr-end" id="prEnd">إنهاء وضع الصلاة</button>';
    document.body.appendChild(o);
    o.addEventListener('click', function (e) {
      if (e.target.closest('#prEnd')) { prEnd(false); return; }
      if (PR.need) { PR.need = false; PR.lis = 'starting'; window.__LIVETS.restartRec(); prPaint(); return; }
      /* بديل اختياري باللمس */
      var now = Date.now(); if (now - PR.tapT < 450 && PR.st === 'wait' && PR.lis !== 'err') { PR.tapT = 0; prOpen('voice'); return; } PR.tapT = now;
    });
    var kb = document.createElement('button'); kb.id = 'prKbr'; kb.className = 'pr-kbr'; kb.hidden = true; kb.textContent = 'ركعت — احفظ موضعي'; document.body.appendChild(kb);
    var md = document.createElement('div'); md.id = 'prMode'; md.className = 'pr-mode'; md.hidden = true; document.body.appendChild(md);
    kb.onclick = function () { if (PR.st === 'read') prStop(null, false); };
    return o;
  }
  function prPaint() {
    var o = prOv(), tk = PR.how === 'takbir', p = PR.phase, t, m; o.hidden = PR.st !== 'wait';
    if (p === 'idle') {
      t = PR.pn ? 'انتهت الصلاة — مستعدّ لصلاة أخرى' : 'وضع الصلاة';
      m = (tk ? 'كبّر للإحرام: يظهر الورد من موضعك.' : 'كبّر، واقرأ الفاتحة، ثم قل <b>«آمين»</b>: يظهر الورد من موضعك.') + (PR.pn ? '<br>وإن فرغت من الصلوات فقل <b>«انتهيت»</b>.' : '');
    } else {
      t = 'انتهت قراءة الركعة ' + arNum(PR.rk);
      m = !tk ? 'في الركعة التالية: اقرأ الفاتحة ثم قل <b>«آمين»</b>.<br>وبعد التشهّد: <b>«السلام عليكم»</b>.' : p === 'post' ? 'حُفظ موضعك. وبعد التشهّد: <b>«السلام عليكم»</b>.' : 'حُفظ موضعك. يظهر الورد عند قيامك إلى الركعة التالية.';
    }
    $('prRak').textContent = t; $('prMsg').innerHTML = m;
    $('prWhere').textContent = REC && REC.k ? 'موضعك: ' + prLbl(REC) : '';
    $('prEar').innerHTML = PR.lis === 'err' ? '<span class="pr-tap">' + esc(PR.err) + '</span>' : PR.need ? '<span class="pr-tap">انقطع الاستماع — المس أي مكان من الشاشة ليعود</span>' : PR.lis === 'on' ? '<span class="pr-dot"></span> يسمعك الآن' : PR.lis === 'silent' ? '<span class="pr-tap">' + esc(PR.sil) + '</span>' : PR.lis === 'lost' ? '<span class="pr-dot wait"></span> انقطع الميكروفون… يعيد الاستماع' : '<span class="pr-dot wait"></span> جارٍ تشغيل الميكروفون…';
    $('prHeard').textContent = PR.heard && PR.lis !== 'err' ? 'سمعتُ: «' + PR.heard + '»' : '';
    $('prAlt').hidden = PR.lis === 'err';
    var kb = $('prKbr'); if (kb) kb.hidden = PR.st !== 'read';
    prModePaint();
  }
  function prWake() { try { if (navigator.wakeLock && !PR.wake) navigator.wakeLock.request('screen').then(function (w) { PR.wake = w; w.addEventListener && w.addEventListener('release', function () { PR.wake = null; }); }, function () { }); } catch (e) { } }
  document.addEventListener('visibilitychange', function () { if (PR.st !== 'off' && document.visibilityState === 'visible') prWake(); });
  /* ===== حركة النص =====
     fat : مهلة الفاتحة، النص ثابت؛ still : أُضيئت الشاشة بالوقت، والنص ثابت حتى إشارة مؤكّدة؛
     voice : متابعة تنبّؤية للصوت؛ auto : سرّية، سرعة ثابتة مختارة، وvp الكلمة التي عند سطر القراءة. */
  var PRM = { raf: 0, mode: 'voice', lastQ: 0, tLast: 0, rate: 2, hold: 0, touched: false, saved: null, vp: 0, lag: 0, sync: 0, fatEnd: 0 };
  function prApplySettings() { if (!PRM.saved) PRM.saved = { font: S.font, speed: S.speed }; S.font = prFont(); applyFont(); S.speed = prSpeed(); }
  function prRestore() { if (PRM.saved) { S.font = PRM.saved.font; S.speed = PRM.saved.speed; applyFont(); PRM.saved = null; } }
  function prElY(e, b) { return e.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop; }
  function prIdxAtLine(b, from, line) {
    var L = window.__LIVETS, n = L.count(), lineY = b.scrollTop + b.clientHeight * line, i = Math.max(0, Math.min(n - 1, from));
    while (i < n - 1 && prElY(L.ref(i).el, b) < lineY - 4) i++;
    while (i > 0 && prElY(L.ref(i - 1).el, b) >= lineY - 4) i--;
    return i;
  }
  function prModePaint() {
    var m = $('prMode'); if (!m) return; m.hidden = PR.st !== 'read'; if (m.hidden) return;
    var x = PR.need ? 'انقطع الاستماع — المس الشاشة' : PR.lis === 'silent' ? 'لا يصل صوت من الميكروفون' : PR.lis === 'lost' ? 'انقطع الميكروفون… يعيد الاستماع' : PRM.mode === 'fat' ? 'الفاتحة — يتحرك النص بعد ' + arNum(Math.max(0, Math.ceil((PRM.fatEnd - Date.now()) / 1000))) + ' ث' : PRM.mode === 'still' ? 'النص ثابت حتى تقوم أو تقرأ' : PRM.mode === 'auto' ? 'حركة تلقائية (' + arNum(S.speed) + ')' : 'يتبع صوتك';
    m.innerHTML = '<b>' + x + '</b>' + (PR.heard ? '<small>سمعتُ: «' + esc(PR.heard) + '»</small>' : ''); m.classList.toggle('auto', PRM.mode !== 'voice');
  }
  function prSlide() { return $('reader').classList.contains('slidev'); }
  /* v2.36.3 — صوت يُسمع ولم يُعرف موضعه بعد : لا يتحرك النص وحده (التكرار لا التجاوز). محدود المدة، فلا يقف مع همس أو ضجيج متصل */
  function prAloud() { var L = window.__LIVETS; return L.wantQ() && window.__QE && Date.now() - window.__QE.spoke() < 2500; }
  function prSetMode(m) { PRM.mode = m; prModePaint(); }
  function prVoice() { var L = window.__LIVETS; PRM.lastQ = L.pos(); PRM.tLast = performance.now(); prSetMode('voice'); }
  /* v2.32.0 (N26، 26/12 16:55) — السرّية : سرعة ثابتة يختارها المستخدم (7 = 48 بكسلا في الثانية)، وتبدأ فورا.
     كانت بسرعة الجهر المقيسة وتنتظر بلوغ وسط الشاشة، فبدت واقفة أو بطيئة */
  function prAuto() { var fresh = PRM.mode === 'fat'; PRM.vp = window.__LIVETS.pos(); PRM.lag = fresh ? 2 : 0; PRM.sync = 0; PR.mOff = PR.len || 0; prSetMode('auto'); }
  function prFatOver() { window.__LIVETS.resync(); if (prSlide()) prVoice(); else prAuto(); }
  function prLoopStop() { if (PRM.raf) cancelAnimationFrame(PRM.raf); PRM.raf = 0; }
  function prLoopStart() {
    prLoopStop(); if (prSlide()) return; /* انزلاق الصفحات : تبقى متابعة المحرّك */
    var L = window.__LIVETS, b = $('rBody'), last = 0;
    var step = function (t) {
      if (PR.st !== 'read' || !L.isOn()) { PRM.raf = 0; return; }
      PRM.raf = requestAnimationFrame(step);
      var dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
      var q = L.pos(), n = L.count(), h = b.clientHeight, d;
      if (PRM.mode === 'voice' && q > PRM.lastQ) {
        var gap = Math.max(0.15, (t - PRM.tLast) / 1000), dq = q - PRM.lastQ;
        PRM.rate = Math.max(0.8, Math.min(4, PRM.rate * 0.65 + dq / gap * 0.35));
        PRM.lastQ = q; PRM.tLast = t;
      }
      if (t < PRM.hold) return;
      if (PRM.touched) { PRM.touched = false; if (PRM.mode === 'auto') PRM.vp = prIdxAtLine(b, PRM.vp, 0.35); }
      if (PRM.mode === 'fat' || PRM.mode === 'still') { d = Math.max(0, prElY(L.ref(Math.min(n - 1, q)).el, b) - h * 0.12) - b.scrollTop; }
      else if (PRM.mode === 'voice') {
        var silent = (t - PRM.tLast) / 1000; if (silent > 3 && !(window.__LIVETS.wantQ() && (t - (PRM.tHeard || 0) < 3000 || (silent < 12 && prAloud())))) /* من يعيد آيات يُسمع ولا يتقدّم : يبقى النص عنده */ { prAuto(); return; }
        var lead = Math.min(PRM.rate * Math.min(silent, 1.4), 6), r = L.ref(Math.max(0, Math.min(n - 1, Math.floor(q + lead)))); if (!r) return;
        d = Math.max(0, prElY(r.el, b) - h * 0.25) - b.scrollTop; if (d <= 0 && d >= -60) return;
      } else {
        if (prAloud()) { if (!PRM.lz) PRM.lz = t; if (t - PRM.lz < 12000) return; } else PRM.lz = 0;
        if ((PRM.lag -= dt) > 0) return;
        d = dt * (6 + S.speed * 6);
        if ((PRM.sync += dt) > 0.5) { PRM.sync = 0; PRM.vp = Math.max(PRM.vp, prIdxAtLine(b, PRM.vp, 0.35)); }
      }
      var mv = PRM.mode === 'auto' ? d : d * Math.min(1, dt * 3.2); if (PRM.mode !== 'auto' && Math.abs(mv) < 0.5) mv = Math.abs(d) > 1 ? (d > 0 ? 0.5 : -0.5) : 0;
      PRM.fr = (PRM.fr || 0) + mv; var px = PRM.fr > 0 ? Math.floor(PRM.fr) : Math.ceil(PRM.fr); if (px) { PRM.fr -= px; b.scrollTop += px; }
    };
    PRM.raf = requestAnimationFrame(step);
  }
  function prTouch() { if (PR.st === 'read') { PRM.hold = performance.now() + 3000; PRM.touched = true; } }
  $('rBody').addEventListener('touchstart', prTouch, { passive: true });
  $('rBody').addEventListener('wheel', prTouch, { passive: true });
  $('rBody').addEventListener('click', function () { if (PR.st === 'read' && PR.need) { PR.need = false; window.__LIVETS.restartRec(); prModePaint(); } });
  /* إظهار الورد : sure = تكبيرة إحرام أو قيام (ثم مهلة الفاتحة)؛ timer = بالوقت، والنص ثابت؛ voice = «آمين»، أو كلمات من الورد، أو لمستان */
  function prOpen(why, at) {
    var L = window.__LIVETS;
    if (PR.phase === 'idle' || PR.phase === 'post') PR.rk = 1; else if (PR.phase === 'down') { if (why === 'voice' && PR.how === 'takbir' && PR.c <= 1) PR.rak = Math.max(0, PR.rak - 1); else PR.rk++; } /* v2.36.1 — تكبيرة واحدة ثم عودة إلى القراءة : سجدة تلاوة لا ركعة */
    PR.phase = 'read'; PR.st = 'read'; PR.pend = PR.tent = null; PR.litT = Date.now(); PR.mOff = PR.len || 0; PRM.hold = 0; PRM.touched = false;
    if (at != null) L.setPos(at); else L.resync();
    PR.openQ = L.pos();
    if (why === 'sure') { PRM.fatEnd = Date.now() + prFat() * 1000; PRM.mode = 'fat'; } else if (why === 'timer') PRM.mode = 'still'; else prVoice();
    prPaint(); prLoopStart();
  }
  /* الموضع الذي يُحفظ عند الركوع. بالصوت : الكلمة المسموعة. سرّا : أول الآية السابقة لسطر القراءة. والنص ثابت : أول آخر آية ظاهرة كاملة */
  function prStopAt() {
    var L = window.__LIVETS, b = $('rBody'), q = L.pos(), n = L.count(), i, s;
    /* v2.36.1 — من كان يجهر ثم سكت قليلا قبل الركوع : يُحفظ آخر ما سُمع، لا موضع الشاشة التي تقدّمت وحدها (التكرار لا التجاوز) */
    if (PRM.mode === 'auto' && q > PR.openQ && performance.now() - Math.max(PRM.tLast, PRM.tHeard || 0) < 25000) return q;
    if (PRM.mode === 'auto') { s = prAyStart(Math.min(n - 1, Math.floor(PRM.vp))); if (s > PR.openQ) s = prAyStart(s - 1); return Math.max(s, PR.openQ, q < n ? prAyStart(q) : 0); }
    if (PRM.mode === 'still') {
      var bot = b.getBoundingClientRect().bottom; i = q; while (i < n && L.ref(i).el.getBoundingClientRect().bottom <= bot) i++;
      if (i <= q) return q; if (i >= n) return prAyStart(n - 1);
      s = prAyStart(i); return Math.max(PR.openQ, s === 0 ? 0 : prAyStart(s - 1));
    }
    return q;
  }
  function prSave(q) { var L = window.__LIVETS, R = prAyaOf(q >= L.count() ? L.count() - 1 : q); PR.rak++; if (R && R.page && (!REC || recCmp(R, REC) !== 0)) applyRec(R, 'pray', recNone() || prFar()); }
  /* v2.36.2 — صلّى من صفحة بعيدة عن موضعه (أكثر من ورد) : لا يُعدّ مقروءا إلا ما قرأه في الصلاة، لا ما بين الموضعين */
  function prFar() { var o = prAyaOf(PR.openQ); return o && o.page - REC.page > wirdPages() ? o.page : false; }
  function prDown() { PR.stopT = Date.now(); PR.phase = PR.how === 'takbir' && PR.rk >= prRk() ? 'post' : 'down'; PR.c = 0; PR.lastK = Date.now(); }
  function prStop(cap, doubt) {
    var L = window.__LIVETS; if (PRM.mode === 'voice') L.alignTo(cap == null || cap === Infinity ? (PR.len || 0) : cap);
    prLoopStop(); var q = prStopAt();
    if (doubt) { PR.pend = q; PR.phase = 'susp'; PR.lastK = Date.now(); } /* تكبيرة قد تكون للقيام : لا يُحفظ شيء حتى يتأكّد الركوع */
    else { if (q !== L.pos()) L.setPos(q); prSave(q); prDown(); }
    PR.st = 'wait'; PR.mOff = PR.len || 0; L.resync(); prPaint();
    if (!doubt && q >= L.count()) prEnd(true);
  }
  function prCommit() { var L = window.__LIVETS; L.setPos(PR.pend); prSave(PR.pend); PR.pend = null; prDown(); }
  function prSalam() { PR.salT = Date.now(); prLoopStop(); PR.pend = PR.tent = null; PR.pn++; PR.phase = 'idle'; PR.rk = 0; PR.c = 0; PR.st = 'wait'; PR.mOff = PR.len || 0; window.__LIVETS.resync(); prPaint(); }
  function prEnd(reachedEnd) {
    var L = window.__LIVETS; PR.ending = true; prLoopStop(); clearInterval(PR.tick); if (L && L.isOn() && L.adapter() === PRAY) L.stop(true); PR.ending = false; prRestore();
    PR.st = 'off'; PR.need = false; ['prayOv', 'prKbr', 'prMode'].forEach(function (x) { if ($(x)) $(x).hidden = true; });
    if (PR.wake) { try { PR.wake.release(); } catch (e) { } PR.wake = null; }
    var mins = Math.max(1, Math.round((Date.now() - PR.t0) / 60000));
    openModal('🕌 انتهى وضع الصلاة',
      '<p>' + (PR.rak ? 'قرأت في ' + (PR.rak === 1 ? 'ركعة واحدة' : PR.rak === 2 ? 'ركعتين' : arNum(PR.rak) + (PR.rak <= 10 ? ' ركعات' : ' ركعة')) + ' — نحو ' + arNum(mins) + ' دقيقة.' : 'لم تُسجَّل قراءة في هذه المرة.') + '</p>' +
      (PR.startLbl ? '<p class="note">بدأت من: ' + esc(PR.startLbl) + '</p>' : '') +
      (REC && REC.k ? '<p><b>موضعك المحفوظ الآن: ' + esc(prLbl(REC)) + '</b></p>' : '') +
      (reachedEnd ? '<p class="note">بلغت آخر ما هو معروض من الورد.</p>' : '') +
      '<p class="note">إن لم يكن الموضع دقيقا: حرّك المصحف إلى موضعك الصحيح والمس 🔖 في الشريط العلوي.</p>' +
      '<div class="hd-row" style="margin-top:10px"><button class="btn primary sm" id="prOk">حسنا</button><button class="btn sm" id="prAgain">وضع الصلاة مرة أخرى</button></div><p class="note" style="margin-top:12px">إن لم يستجب للتكبير أو لـ«آمين» فانسخ التقرير الآن.</p>' + window.__LIVETS.reportBtn());
    $('prOk').onclick = closeModal; $('prAgain').onclick = function () { closeModal(); setTimeout(prSheet, 60); };
  }
  /* v2.39.0 — مصدران للأمر : المحرّك القرآني، وصوت المستخدم الذي تعلّمه التطبيق. اللفظ الواحد يسمعه الاثنان، فلا يُنفَّذ إلا مرة */
  function prGot(e, src) {
    var rd = PR.phase === 'read', kd = e.k === 'P' || e.k === 'K' ? 'K' : e.k, now = Date.now(), l = PR.got; if (e.k === 'K' ? rd : e.k === 'P' && !rd) return; /* صيغة لا تُقبل في هذه الحال */
    if (kd === 'K' || kd === 'A') { if (l && l.k === kd && l.s !== src && now - l.t < 2600) return; PR.got = { k: kd, s: src, t: now }; }
    prOn(e);
  }
  function prEar(k) {
    if (PR.st === 'off') return; var st = PR.st; PR.lis = 'on'; PR.heard = k === 'K' ? 'الله أكبر' : 'آمين'; prGot({ k: k === 'A' ? 'A' : PR.phase === 'read' ? 'P' : 'K', i: Infinity }, 'v');
    if (PR.st !== 'off' && PR.st !== st && window.__QE) window.__QE.renew(); if (PR.st === 'wait') prPaint();
  }
  function prEarOn(on) { var Q = window.__QE, sp = on && Q && window.__LIVETS.wantQ() && window.__PV ? window.__PV.spot(prEar, function () { return PR.phase === 'read'; }) : null; if (Q && Q.setEar) Q.setEar(sp ? function (x) { sp.push(x); } : null); }
  /* أمر سُمع */
  function prOn(e) {
    var tk = PR.how === 'takbir', p = PR.phase, k = e.k, now = Date.now();
    if (k === 'X') { if (p === 'idle' && PR.salT && now - PR.salT < 180000) prEnd(false); return; } /* N27 : لا تُنهي الوضع إلا بعد تسليم مسموع في الدقائق الثلاث الأخيرة، فـ«أأنذرتهم» قد تُسمع «انتهيت» */
    var flow = p === 'read' && (PRM.mode === 'voice' || PRM.mode === 'auto'); /* في أثناء قراءة الورد لا تُقبل إلا الصيغ التامة */
    if (k === 'W') { if (flow) prSalam(); return; }
    if (k === 'T') { if (flow) return; if (tk ? p !== 'idle' : p === 'down') prSalam(); return; }
    if (PR.tent && (k === 'P' || k === 'S' || k === 'H')) { prTentGo(); p = PR.phase; if (k !== 'P') return; k = 'K'; }
    if (k === 'S' || k === 'H') { if (p === 'read') prStop(e.i === Infinity ? null : e.i - 3, false); else if (p === 'susp') { prCommit(); prPaint(); } return; }
    if (k === 'A') {
      if (p === 'read') { if (PRM.mode === 'fat') { window.__LIVETS.resync(); prVoice(); } } /* والنص ثابت بالوقت : قد تكون «آمين» في دعاء السجود، فلا يتحرك */
      else if (tk) { if (p === 'down' && PR.c >= 2) prOpen('timer'); }
      else if (p === 'idle' || p === 'down') prOpen('voice');
      return;
    }
    /* التكبير */
    if (k === 'K' && p === 'read') return;
    if (k === 'P' && p !== 'read') return;
    if (p === 'read') {
      if (prTextAkbar()) return; /* «ولذكر الله أكبر» في نص الورد نفسه */
      if (tk && PRM.mode === 'fat') { PRM.fatEnd = now + prFat() * 1000; return; } /* قبل القراءة : قيام لا ركوع */
      if (PRM.mode === 'still') { if (now - PR.litT < PRC.ghost) { PR.litT = now; PRM.fatEnd = now + prFat() * 1000; prSetMode('fat'); } else prStop(null, true); return; }
      PR.tent = { t: now, cap: e.i === Infinity ? null : e.i - 1 }; PR.mOff = PR.len || 0; return; /* تأكيد : لا تُظلم الشاشة إلا إن لم تتبعه كلمات من الورد */
    }
    if (!tk) return;
    PR.lastK = now;
    if (p === 'idle') { prOpen('sure'); return; }
    if (p === 'susp') { prCommit(); PR.c = 1; prPaint(); return; }
    PR.c++;
    if (p === 'post') { if (PR.c >= 5) { PR.pn++; prOpen('sure'); } return; } /* فات التسليم : الخامسة إحرام جديد */
    if (PR.c >= prNeed()) prOpen('sure');
  }
  function prTentGo() { var c = PR.tent.cap; PR.tent = null; prStop(c, false); }
  function prNeed() { return PR.rk === 2 && prRk() > 2 ? 5 : 4; } /* بعد الثانية في الثلاثية والرباعية : جلوس للتشهّد ثم قيام */
  function prTextAkbar() { var L = window.__LIVETS, C = prCmd(), au = PRM.mode === 'auto', q = au ? Math.floor(PRM.vp) : L.pos(), a = au ? 30 : 3; if (!au && PRM.mode !== 'voice') return false; for (var j = Math.max(1, q - a); j < q + 15; j++) { var r = L.ref(j); if (r && r.s === C.akbar && prIsAllah(L.ref(j - 1).s)) return true; } return false; }
  function prTick() {
    if (PR.st === 'off') return; var now = Date.now();
    if (PR.tent && now - PR.tent.t > 1200) { prTentGo(); return; }
    if (PR.st === 'read' && PRM.mode === 'fat' && now >= PRM.fatEnd) { if (prAloud() && now - PR.litT < prFat() * 1000 + 40000) { PRM.fatEnd = now + 2000; return; } prFatOver(); return; }
    if (PR.st === 'read' && PRM.mode === 'fat') prModePaint(); /* العدّ التنازلي */
    if (PR.how !== 'takbir') return;
    if (PR.phase === 'susp' && now - PR.lastK > PRC.sus) { prOpen('timer'); return; } /* لم يتبعه سجود : كان قياما، فيعود الورد كما كان */
    if (PR.phase === 'down' && PR.c >= 2 && now - PR.lastK > PRC.lit) prOpen('timer');
  }
  var PRAY = {
    id: 'pray', slow: 1.5, /* v2.36.3 — تكبيرة سريعة لا يلتقطها المحرّك إلا بإبطاء الصوت */ unit: 'الورد', silent: true, noJudge: true, keepAlive: true, startToast: null,
    body: function () { return $('rBody'); }, reading: function () { return PR.st === 'read'; },
    hold: function () { return PR.st !== 'read' || !!PR.tent || PRM.mode !== 'voice'; },
    follow: function () { return !prSlide(); }, /* الحلقة هي التي تحرّك النص */
    setup: function () {
      setRHide(true); setRHide(false); /* تقسيم الآيات إلى كلمات، والنص ظاهر */
      var list = liveWords(), b = $('rBody'), fromEl = null, i;
      if (REC && REC.k) for (i = 0; i < list.length; i++) if (list[i].k === REC.k) { fromEl = list[i].el; break; }
      if (!fromEl) { var top = b.getBoundingClientRect().top; for (i = 0; i < list.length; i++) if (list[i].el.getBoundingClientRect().bottom > top + 4) { fromEl = list[i].el; break; } }
      b.classList.add('live', 'praying'); $('reader').classList.add('fs'); $('rEdge').classList.remove('open'); rAH.cancel();
      return { list: list, fromEl: fromEl };
    },
    teardown: function () {
      prEarOn(false); $('rBody').classList.remove('live', 'praying'); $('rBody').querySelectorAll('.rev').forEach(function (x) { x.classList.remove('rev'); });
      if (!PR.ending && PR.st !== 'off') { prLoopStop(); clearInterval(PR.tick); prRestore(); PR.st = 'off'; ['prayOv', 'prKbr', 'prMode'].forEach(function (x) { if ($(x)) $(x).hidden = true; }); toast('توقّف وضع الصلاة'); }
    },
    onListen: function () { if (PR.lis !== 'on' || PR.need) { PR.lis = 'on'; PR.need = false; prPaint(); } },
    onError: function (c, restarts) {
      if (c === 'network') PR.err = 'لا اتصال بالإنترنت: وضع الصلاة يحتاج إلى الإنترنت. أنهِ الوضع وأعد المحاولة بعد الاتصال.';
      else if (c === 'language-not-supported') PR.err = 'التعرّف على العربية غير متاح على هذا الجهاز.';
      else if (restarts > 0 && (c === 'not-allowed' || c === 'service-not-allowed')) { PR.need = true; prPaint(); return true; }
      else if (c === 'audio-capture' && PR.heard) { PR.need = true; prPaint(); return true; } /* كان يسمع ثم انقطع : لمسة تعيده */
      else if (c === 'audio-capture') PR.err = 'الميكروفون مشغول بتطبيق آخر (مكالمة أو تسجيل). أغلقه، ثم أنهِ الوضع وأعد المحاولة.';
      else if (/Android/i.test(navigator.userAgent) || (window.__LIVETS && window.__LIVETS.wantQ())) PR.err = 'لم يُسمح بالميكروفون. اسمح به لهذا الموقع (في Chrome: الرمز الذي يسبق العنوان ← الأذونات) وفي إعدادات الهاتف، ثم أنهِ الوضع وأعد المحاولة.';
      else PR.err = (function () { var sa = false; try { sa = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { } return sa ? 'خدمة التعرّف على الكلام لا تعمل داخل التطبيق المثبّت على هذا الهاتف. أنهِ الوضع، وافتح التطبيق في Safari نفسه (لا من الأيقونة)، ثم أعد المحاولة.' : 'لم يُسمح بالميكروفون أو بالتعرّف على الكلام. اسمح بهما في إعدادات Safari (الميكروفون، والإملاء في لوحة المفاتيح)، ثم أعد المحاولة.'; })();
      PR.lis = 'err'; prPaint(); return true;
    },
    onReset: function () { PR.seen = {}; PR.low = {}; PR.mOff = 0; PR.len = 0; },
    onNeedTap: function () { PR.need = true; prPaint(); },
    onLost: function () { PR.lis = 'lost'; prPaint(); },
    onSilent: function (end) { PR.lis = 'silent'; PR.sil = end ? window.__MIC.help().split('</p>')[0] : 'لا يصل صوت بعد… يجرّب طريقة أخرى'; prPaint(); },
    onRaw: function (toks, fin, raw, groups) {
      if (PR.st === 'off') return;
      PR.lis = 'on'; PR.need = false; PR.len = toks.length;
      PR.heard = String(raw || '').trim().split(/\s+/).slice(-6).join(' ');
      var L = window.__LIVETS, C = prCmd(), ev = prEvents(toks, groups), i, m;
      for (i = 0; i < ev.length; i++) { prGot(ev[i], 'q'); if (PR.st === 'off') return; }
      if (!ev.length) {
        PRM.tHeard = performance.now();
        var q = L.pos();
        if (PR.tent) { var tp = prFind(toks, false).P, mo = PR.mOff; if (tp.length) PR.mOff = 0; var tm = prMatch(tp.length ? toks.slice(tp[tp.length - 1] + 1) : toks, q - 3, q + 12, q); if (tp.length) PR.mOff = mo; if (tm >= 0) { PR.tent = null; PRM.tLast = performance.now(); prModePaint(); } } /* أكمل القراءة : لم يكن تكبيرا */
        else if (PR.st === 'read' && PRM.mode !== 'voice') {
          var au = PRM.mode === 'auto'; m = prMatch(toks, q, au ? Math.floor(PRM.vp) + 15 : q + 15, au ? Math.floor(PRM.vp) - 2 : null);
          if (m >= 0) { L.setPos(m); prVoice(); }
          else if (PRM.mode === 'still' && prFatiha(toks)) { PRM.fatEnd = Date.now() + prFat() * 1000; PR.mOff = toks.length; prSetMode('fat'); }
          else if (PRM.mode === 'fat') { /* ما زال يجهر بالفاتحة : لا تنتهي المهلة قبل 8 ثوانٍ من آخر كلمة منها */
            var tail = toks.slice(Math.max(PR.mOff, toks.length - 4)), f = tail.filter(function (w) { return C.fat[w]; }).length;
            if (tail.length >= 3 && f >= 3) PRM.fatEnd = Math.max(PRM.fatEnd, Date.now() + 8000);
          }
        } else if (PR.st === 'wait') {
          /* العودة وحده : كلمات متتالية من الورد والشاشة مظلمة تعيده، في الطريقتين. فإن أُظلمت خطأ قبل قليل عُدّت الركعة نفسها */
          var undo = (PR.phase === 'down' || PR.phase === 'post') && !PR.c && Date.now() - PR.stopT < 25000;
          if (undo || PR.phase === 'down' || PR.phase === 'idle') {
            m = prMatch(toks, undo ? q - 6 : q, q + 15, null);
            if (m >= 0) { if (undo) { PR.phase = 'undo'; PR.rak--; } prOpen('voice', m); }
            else if (PR.how === 'takbir' && PR.phase === 'down' && PR.c >= 2 && prFatiha(toks)) prOpen('sure');
          }
        }
      }
      if (PR.st === 'wait') prPaint(); else prModePaint();
    },
    status: function () { },
    summary: function (html, done) { if (PR.st !== 'off') { if (done) prSave(window.__LIVETS.count()); prEnd(!!done); } }
  };
  function prSheet(here) {
    var L = window.__LIVETS; if (!L) return;
    if (!L.supported()) { L.notAvail('svc'); return; }
    if ($('reader').hidden) { openRec(); var tries = 0; var w = setInterval(function () { if ($('rBody').querySelector('.aya[data-k]') || ++tries > 40) { clearInterval(w); prSheet(); } }, 150); return; }
    /* v2.36.2 — المصحف مفتوح في غير موضع الورد : يُسأل من أين يبدأ (كانت الصلاة تبدأ من الصفحة المفتوحة، والنافذة تقول «من موضعك») */
    var cp = null; if (here !== true && REC && REC.k && REC.page <= TOTAL_PAGES && totals().days < DAYS && !$('rBody').querySelector('.aya[data-k="' + REC.k + '"]')) { cp = curPos(); }
    if (cp && cp.k) {
      openModal('🕌 وضع الصلاة', '<p>المصحف مفتوح في غير موضع وردك. من أين تقرأ في صلاتك؟</p><button class="btn primary" id="prFromRec" style="width:100%">من موضع وردي 🔖<br><small>' + esc(prLbl(REC)) + '</small></button><button class="btn ghost" id="prFromHere" style="width:100%;margin-top:8px">من الصفحة المفتوحة<br><small>' + esc(prLbl(cp)) + '</small></button><p class="note">إن اخترت الصفحة المفتوحة انتقل موضعك 🔖 إليها عند الركوع، ولا يُعدّ ما بينهما مقروءا إن كان بعيدا.</p>');
      $('prFromHere').onclick = function () { closeModal(); setTimeout(function () { prSheet(true); }, 60); };
      $('prFromRec').onclick = function () { closeModal(); openRec(); var c = 0, w2 = setInterval(function () { if ((REC && $('rBody').querySelector('.aya[data-k="' + REC.k + '"]')) || ++c > 40) { clearInterval(w2); prSheet(true); } }, 150); };
      return;
    }
    var P0 = REC && REC.k && $('rBody').querySelector('.aya[data-k="' + REC.k + '"]') ? REC : curPos(), at = P0 && P0.k ? ' (' + esc(prLbl(P0)) + ')' : '', row = function (l, id, v) { return '<div class="d-row"><span>' + l + '</span><span class="d-step"><button class="btn sm" id="' + id + '0">−</button><b id="' + id + '">' + v + '</b><button class="btn sm" id="' + id + '1">+</button></span></div>'; };
    openModal('🕌 وضع الصلاة',
      '<p>اقرأ وردك في الصلاة دون لمس الهاتف. ضعه أمامك واختر ما يُظهر الورد:</p>' +
      '<div class="d-seg pr-how" id="prHow"><button data-h="amen">«آمين» (جهرية)</button><button data-h="takbir">التكبير (سرّية)</button></div>' +
      '<button class="btn ghost pr-voice" id="prVoiceB"></button>' +
      '<ol class="pr-steps" id="prStA"><li><b>المس «ابدأ» الآن</b>، قبل تكبيرة الإحرام. تُظلم الشاشة.</li>' +
      '<li>كبّر واقرأ الفاتحة، ثم قل <b>«آمين»</b>: يظهر الورد من موضعك' + at + '.</li>' +
      '<li><b>«الله أكبر»</b> للركوع: يُحفظ موضعك 🔖 وتُظلم الشاشة. و«آمين» في الركعة التالية تفتح من حيث توقفت.</li></ol>' +
      '<div id="prStT"><ol class="pr-steps"><li><b>المس «ابدأ» الآن</b>، قبل تكبيرة الإحرام. تُظلم الشاشة.</li>' +
      '<li><b>تكبيرة الإحرام</b>: يظهر الورد من موضعك' + at + '، ويبقى ثابتا حتى تفرغ من الفاتحة.</li>' +
      '<li><b>تكبيرة الركوع</b>: يُحفظ موضعك 🔖 وتُظلم الشاشة.</li>' +
      '<li>تكبيرات السجود تُعدّ ولا تفتح شيئا، و<b>تكبيرة القيام</b> تُظهر الورد من حيث توقفت.</li></ol>' +
      row('عدد الركعات', 'prR', prRk()) + row('مهلة الفاتحة (ثانية)', 'prW', prFat()) + '</div>' +
      '<p class="note">«السلام عليكم» تعيد التطبيق إلى الاستعداد لصلاة أخرى، و<b>«انتهيت»</b> بعد السلام تنهي الوضع (أو الزرّ أسفل الشاشة).</p>' +
      row('خط المصحف في الصلاة', 'prF', prFont()) + row('سرعة الحركة حين تُسرّ القراءة', 'prV', prSpeed()) +
      '<ul class="ab-list"><li>بصوت مسموع يتبعك النص. وإن أسررت تحرّك وحده بالسرعة المختارة: زدها إن كان بطيئا، وأنقصها إن كان يسبقك.</li><li>إن ركعت من قراءة سرّية حُفظ موضعك متأخرا آية احتياطا، فقد تكرّر قليلا ولا يفوتك شيء.</li><li>لا صوت ولا اهتزاز ولا تلوين للأخطاء. ويُفضَّل وصل الهاتف بالشاحن في الصلاة الطويلة.</li></ul>' +
      L.engHTML() + (L.consented() ? '' : '<p class="note"><b>الخصوصية (مع خدمة الهاتف):</b> يحتاج إلى الإنترنت، ويُرسَل الصوت طوال الوضع إلى خدمة التعرّف على الكلام (Apple أو Google). لا يحفظ التطبيق الصوت.</p>') +
      '<p class="note">تجريبي: قد يقلّ التعرّف مع الصوت الخافت، فاجهر بالتكبير قدر ما يُسمع. جرّبه أولا في نافلة.</p>' +
      (!L.wantQ() && (function () { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } })() ? '<p class="note"><b>تنبيه:</b> أنت في التطبيق المثبّت. على الآيفون قد لا تعمل خدمة التعرّف على الكلام هنا؛ إن ظهر ذلك على الشاشة المظلمة فافتح التطبيق في Safari نفسه.</p>' : '') +
      '<button class="btn primary" id="prGo" style="width:100%;margin-top:10px">▶ ابدأ' + (L.consented() ? '' : ' (موافق)') + '</button>');
    var step = function (id, k, get, d, lo, hi) { [[0, -d], [1, d]].forEach(function (x) { $(id + x[0]).onclick = function () { LS.set(k, String(Math.max(lo, Math.min(hi, get() + x[1])))); $(id).textContent = get(); }; }); };
    step('prF', 'mk_pr_font', prFont, 2, 18, 44); step('prV', 'mk_pr_speed', prSpeed, 1, 1, 15); step('prR', 'mk_pr_rk', prRk, 1, 1, 4); step('prW', 'mk_pr_fat', prFat, 5, 0, 120);
    var how = function () { var h = prHow(); $('prHow').querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-h') === h); }); $('prStA').hidden = h !== 'amen'; $('prStT').hidden = h !== 'takbir'; };
    $('prHow').onclick = function (e) { var x = e.target.closest('[data-h]'); if (x) { LS.set('mk_pr_how', x.getAttribute('data-h')); how(); } }; how();
    var vb = function () { var h = window.__PV.has(), ok = h.K && h.A, b = $('prVoiceB'); if (!b) return; b.innerHTML = ok ? '✓ تعلّم «الله أكبر» و«آمين» بصوتك<small>المس لتجربته أو لإعادته</small>' : '🎙 علّمه «الله أكبر» و«آمين» بصوتك<small>دقيقة واحدة، فيستجيب لك أدقّ</small>'; }; vb();
    $('prVoiceB').onclick = function () { var h = window.__PV.has(), back = function () { prSheet(here); }; closeModal(); setTimeout(function () { (h.K && h.A ? window.__PV.tryIt : window.__PV.teach)(back); }, 60); };
    $('prGo').onclick = function () { if (!L.wantQ()) L.setConsent(); closeModal(); L.ensure(prGo); };
    var prGo = function () {
      closeModal();
      if (L.isOn()) L.stop(true);
      PR.how = prHow(); PR.st = 'wait'; PR.phase = 'idle'; PR.rk = PR.c = PR.rak = PR.pn = PR.mOff = PR.len = 0; PR.seen = {}; PR.low = {}; PR.pend = PR.tent = null; PR.salT = 0; PR.need = false; PR.lis = 'starting'; PR.err = ''; PR.heard = ''; PR.t0 = Date.now(); PR.startLbl = P0 && P0.k ? prLbl(P0) : '';
      PRM.rate = 2; clearInterval(PR.tick); PR.tick = setInterval(prTick, 400);
      PR.got = null; prApplySettings(); prWake(); prPaint(); prEarOn(true); L.start(PRAY);
    };
  }
  window.__PRAY = { sheet: prSheet, on: function () { return PR.st !== 'off'; }, state: function () { return { st: PR.st, phase: PR.phase, how: PR.how, rk: PR.rk, c: PR.c, pn: PR.pn, rak: PR.rak, need: PR.need, mode: PRM.mode, vp: PRM.vp }; }, end: prEnd, _cfg: PRC };
  $('rHide').onclick = function () { if (window.__LIVETS && window.__LIVETS.isOn() && window.__LIVETS.adapter() === LIVE_MUSHAF) window.__LIVETS.stop(true); var on = !$('rBody').classList.contains('masked'); setRHide(on); toast(on ? 'اقرأ من حفظك، ثم المس الكلمة التي وصلت إليها فيظهر كل ما قبلها' : 'النص ظاهر'); };
  $('rReHide').onclick = function () { setRHide(true); };
  /* v2.20.0 — الكشف كلمةً كلمة : في صفحات المطبوع كل كلمة عنصر مستقل ؛ وفي الخط الكبير والمتصل تُقسَّم الآيات إلى كلمات عند بدء الاختبار */
  function wordify() {
    $('rBody').querySelectorAll('.aya:not(.pa):not(.wz)').forEach(function (a) {
      a.classList.add('wz');
      [].slice.call(a.childNodes).forEach(function (n) {
        if (n.nodeType === 3) { var f = document.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach(function (t) { if (!t) return; if (/^\s+$/.test(t)) f.appendChild(document.createTextNode(t)); else { var sp = document.createElement('span'); sp.className = 'mw'; sp.textContent = t; f.appendChild(sp); } }); a.replaceChild(f, n); }
        else if (n.nodeType === 1 && n.classList.contains('ano')) n.classList.add('mw');
      });
    });
  }
  /* v2.22.1 — لمس كلمة يُظهرها ويُظهر كل ما قبلها في ترتيب القراءة؛ فلا حاجة إلى تمرير الإصبع على كل الكلمات */
  var MW = null, revTo = -1;
  function mwList() { if (!MW) { MW = [].slice.call($('rBody').querySelectorAll('.mw,.aya.pa')); MW.forEach(function (w, i) { w._mi = i; }); } return MW; }
  function rReveal(x, y) {
    if (!$('rBody').classList.contains('masked')) return;
    var el = document.elementFromPoint(x, y), a = el && el.closest('.mw,.aya.pa'); if (!a || !$('rBody').contains(a)) return;
    var L = mwList(), i = a._mi; if (i == null) { MW = null; L = mwList(); i = a._mi; } if (i == null) { a.classList.add('rev'); return; }
    if (i <= revTo) return;
    for (var j = Math.max(0, revTo + 1); j <= i; j++) L[j].classList.add('rev');
    revTo = i;
    if (window.__LIVETS && window.__LIVETS.isOn()) window.__LIVETS.jumpEl(a.classList.contains('ano') ? (a.previousElementSibling || a) : a);
  }
  $('rBody').addEventListener('touchmove', function (e) { if (e.touches.length === 1) rReveal(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  $('rBody').addEventListener('touchstart', function (e) { if (e.touches.length === 1) rReveal(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  $('rBody').addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && e.buttons) rReveal(e.clientX, e.clientY); });
  $('rEdge').onclick = function () { var open = $('reader').classList.toggle('fs'); $('rEdge').classList.toggle('open', !open); if (!open) rAH.arm(); else rAH.cancel(); };
  $('rSmaller').onclick = function () { setFont(S.font - 2); };
  $('rBigger').onclick = function () { setFont(S.font + 2); };
  $('rPlay').onclick = function () { if (!scrollTimer && window.__RECITE && window.__RECITE.playing && window.__RECITE.playing()) { window.__RECITE.toggleSmooth(); return; } if (scrollTimer) stopScroll(); else startScroll(); };
  $('rSlower').onclick = function () { setSpeed(S.speed - 1); };
  $('rFaster').onclick = function () { setSpeed(S.speed + 1); };
  if ($('rQFont')) $('rQFont').onclick = function () { var ks = ['s', 'a', 'k'], i = (ks.indexOf(S.qf) + 1) % ks.length; setQFont(ks[i]); toast('خط المصحف: ' + QFONTS[S.qf]); };
  $('rNight').onclick = function () { setTheme(isDark() ? 'day' : 'night'); };

  $('rBody').addEventListener('click', function (e) {
    if ($('rBody').classList.contains('masked')) { rReveal(e.clientX, e.clientY); return; }
    var a = e.target.closest('.aya[data-k]'); if (!a || !window.__AYAH) return;
    var k = a.getAttribute('data-k').split(':'); window.__AYAH.open(+k[0], +k[1], +a.getAttribute('data-p'));
  });
  $('rBody').addEventListener('scroll', function () { clearTimeout(saveT); saveT = setTimeout(function () { saveLast(); footPage(); }, 300); }, { passive: true });
  function readerProg() {
    if (!curDay || !$('rProgBar')) return;
    var d = curDay, tot = dayPages(d), n = isDone(d) ? tot : Math.min(tot, pagesRead(d));
    $('rProgBar').style.width = Math.round(n / tot * 100) + '%';
    $('rProgT').textContent = isDone(d) ? '✓ اكتمل ورد اليوم ' + d : 'قرأت ' + n + ' من ' + tot + ' صفحة';
  }
  /* أثناء الحركة : لا يوقفها اللمس العابر. في القراءة العادية يتوقف التقدّم ما دام الإصبع يسحب الصفحة ثم يُستأنف؛ وفي الإخفاء يبقى مستمرا مع الكشف */
  var tapX = 0, tapY = 0, lastTapT = 0, lastTapX = 0, lastTapY = 0;
  $('rBody').addEventListener('touchstart', function (e) {
    if (!scrollTimer || e.touches.length !== 1) return;
    tapX = e.touches[0].clientX; tapY = e.touches[0].clientY;
    if (!$('rBody').classList.contains('masked')) { holdScroll = true; clearTimeout(holdT); }
  }, { passive: true });
  $('rBody').addEventListener('touchend', function () { if (holdScroll) { clearTimeout(holdT); holdT = setTimeout(function () { holdScroll = false; }, 700); } }, { passive: true });
  $('rBody').addEventListener('touchcancel', function () { holdScroll = false; }, { passive: true });
  /* النقر أثناء الحركة لا يفتح نافذة الآية؛ ونقرتان سريعتان متقاربتان توقفان الحركة */
  $('rBody').addEventListener('click', function (e) {
    if (!scrollTimer) return;
    e.stopImmediatePropagation(); e.preventDefault();
    var now = Date.now(), near = Math.abs(e.clientX - lastTapX) < 60 && Math.abs(e.clientY - lastTapY) < 60;
    if (now - lastTapT < 380 && near) { lastTapT = 0; stopScroll(); toast('توقفت الحركة'); return; }
    lastTapT = now; lastTapX = e.clientX; lastTapY = e.clientY;
    if ($('rBody').classList.contains('masked')) rReveal(e.clientX, e.clientY);
  }, true);
  $('btnMushaf').onclick = showMushaf;
  /* v2.18.0 — بطاقة التاريخ لا تفتح شيئا ؛ مدخل التقويم والمواعيد هو بطاقة «التقويم الهجري» وزر الإعدادات */
  if ($('qCal')) $('qCal').onclick = showHijriAdjust;
  try { renderNextOcc(); } catch (e) { }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (!$('modal').hidden) closeModal(); else if (!$('reader').hidden) closeReader(); } });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { renderDate(); render(); if (!$('reader').hidden) askWake(); } else { saveLast(); } });

  /* ---------- démarrage ---------- */
  renderDate(); render();
  setTimeout(function () {
    var L = window.__LOCK; if (!L || L.get() || FIRST_RUN) return;
    var ask = LS.get('mk_lock_ask'); if (ask === 'never') return; var last = +(ask || 0); if (Date.now() - last < 7 * 864e5) return;
    if (!$('modal').hidden || !$('reader').hidden) return;
    openModal('🔒 احمِ ختمتك', '<p>لحماية وردك وعلاماتك وأرشيفك من عبث الأطفال، أنشئ رمز دخول بسيطا: 4 أحرف أو أرقام على الأقل.</p><p class="note">الرمز اختياري. يُطلب عند فتح التطبيق وعند الإجراءات الحساسة فقط، ويمكنك تغييره أو إلغاؤه من الإعدادات.</p>' +
      '<button class="btn primary" style="width:100%;margin-bottom:8px" id="lkInvNew">🔒 إنشاء الرمز الآن</button><div class="reader-nav"><button class="btn ghost" id="lkInvLater">ذكّرني لاحقا</button><button class="btn ghost" id="lkInvNever">لا أريد رمزا</button></div>');
    $('lkInvNew').onclick = function () { LS.set('mk_lock_ask', String(Date.now())); newCode('إنشاء رمز الدخول'); };
    $('lkInvLater').onclick = function () { LS.set('mk_lock_ask', String(Date.now())); closeModal(); };
    $('lkInvNever').onclick = function () { LS.set('mk_lock_ask', 'never'); closeModal(); toast('يمكنك إنشاء الرمز متى شئت من الإعدادات'); };
  }, 1200);
  fetch('/data/pagemeta.json').then(function (r) { return r.json(); }).then(function (j) { if (Array.isArray(j) && j.length === TOTAL_PAGES) S.pm = j; }).catch(function () { });
  Promise.all([fetch('/data/meta.json').then(function (r) { return r.json(); }), fetch('/data/nav.json').then(function (r) { return r.json(); }).catch(function () { return {}; })])
    .then(function (a) { var m = a[0]; m.suraPage = a[1].suraPage; m.juzPage = a[1].juzPage; S.meta = m; render(); }).catch(function () { });
  if ('serviceWorker' in navigator) { window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () { }); setTimeout(function () { navigator.serviceWorker.ready.then(function (r) { if (r.active) r.active.postMessage('warm'); }).catch(function () { }); }, 9000); }); }
  /* v2.24.0 — تنبيه عند صدور إصدار جديد : يُفحص عند العودة إلى التطبيق، ويظهر شريط «تحديث جديد متاح» */
  (function () {
    if (!('serviceWorker' in navigator)) return;
    var had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (had) showUpdateBar(); had = true; });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) try { navigator.serviceWorker.getRegistration().then(function (r) { if (r) r.update(); }); } catch (e) { } });
  })();
  function showUpdateBar() {
    if ($('updBar')) return;
    var b = document.createElement('div'); b.id = 'updBar'; b.className = 'upd-bar';
    b.innerHTML = '<span>✨ تحديث جديد للتطبيق متاح</span><button id="updGo">حدّث الآن</button><button id="updX" aria-label="لاحقا">✕</button>';
    document.body.appendChild(b);
    $('updGo').onclick = function () { try { saveLast(); } catch (e) { } location.reload(); };
    $('updX').onclick = function () { b.remove(); };
  }
  /* v2.24.0 — حماية البيانات : طلب تخزين دائم حيث يدعمه المتصفح */
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(function (p) { if (!p) navigator.storage.persist(); }); } catch (e) { }
  function isStandalone() { try { return !!(window.navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)); } catch (e) { return false; } }
  function isIOS() { var u = navigator.userAgent || ''; return /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1); }
  var installEvt = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; try { renderTips(); } catch (x) { } });
  window.addEventListener('appinstalled', function () { installEvt = null; LS.set('mk_installed', '1'); try { renderTips(); } catch (x) { } });
  function installHTML() {
    if (isStandalone()) return '<p>✓ التطبيق مضاف إلى شاشتك الرئيسية، وبياناتك محفوظة فيه.</p>';
    if (isIOS()) return '<ol class="wl-steps"><li>اضغط زر المشاركة <b>⬆︎</b> في شريط Safari (وفي iOS 26: زر <b>•••</b> بجانب العنوان ثم «مشاركة»).</li><li>اختر <b>«إضافة إلى الشاشة الرئيسية»</b> ثم «إضافة».</li><li>افتح التطبيق بعد ذلك من أيقونته دائما، لا من Safari.</li></ol>' +
      '<p class="note">مهم: إذا بقي التطبيق في Safari ولم تفتحه سبعة أيام من استعمالك Safari، قد يمحو Safari تقدّمك وعلاماتك. أما المضاف إلى الشاشة الرئيسية فلا يتأثر بذلك.</p>';
    if (installEvt) return '<p>أضف التطبيق إلى شاشتك الرئيسية ليفتح مثل أي تطبيق، ويعمل دون اتصال، وتبقى بياناتك محفوظة.</p><button class="btn primary" id="wlInst" style="width:100%">📲 أضف التطبيق إلى الشاشة الرئيسية</button>';
    return '<ol class="wl-steps"><li>افتح قائمة المتصفح <b>⋮</b>.</li><li>اختر <b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b>.</li><li>افتح التطبيق بعد ذلك من أيقونته.</li></ol>';
  }
  function bindInstall(after) { if ($('wlInst')) $('wlInst').onclick = function () { var e = installEvt; if (!e) return; e.prompt(); (e.userChoice || Promise.resolve()).then(function () { installEvt = null; if (after) after(); }); }; }
  /* v2.26.0 — الدليل المصوّر (install.js)؛ ويبقى زر التثبيت المباشر حيث يتيحه المتصفح (أندرويد) */
  function showInstall() {
    if (window.__INSTALL && !(installEvt && !isIOS())) return window.__INSTALL.open();
    openModal('📲 إضافة التطبيق إلى الشاشة الرئيسية', installHTML() + (window.__INSTALL ? '<button class="link" data-install style="width:100%;margin-top:8px">🖼 الدليل المصوّر خطوة خطوة</button>' : '') + '<button class="btn ghost" id="wlOk" style="width:100%;margin-top:10px">حسنا</button>'); bindInstall(closeModal); $('wlOk').onclick = closeModal;
  }
  /* شاشة الترحيب : أربع خطوات قصيرة، ويمكن إغلاقها في أي وقت */
  function showWelcome(step) {
    step = step || 0; LS.set('mk_welcomed', '1');
    function dots(i) { return '<div class="wl-dots">' + [0, 1, 2, 3].map(function (j) { return '<i class="' + (j === i ? 'on' : '') + '"></i>'; }).join('') + '</div>'; }
    if (step === 0) {
      openModal('أهلا بك في ختمة مامين',
        '<div class="wl">' + dots(0) + '<p class="wl-lead">رفيقك في ختم القرآن الكريم برواية ورش عن نافع.</p>' +
        '<ul class="wl-list"><li>🔖 وِرد يومي محسوب، تقرؤه من المصحف بصفحاته</li><li>📍 تسجّل موضعك بلمسة، فتعود إليه متى شئت</li><li>🧠 تراجع حفظك بإخفاء الآيات وكشفها، أو بالتسميع المباشر: تقرأ فتظهر الكلمات</li><li>🕌 تقرأ وردك في الصلاة بالصوت: «آمين» تفتحه، و«الله أكبر» تحفظ موضعك</li><li>📿 أذكار وأدعية ومسبحة، ومواقيت الصلاة والأذان</li></ul>' +
        '<p class="note">تقدّمك وعلاماتك تبقى على جهازك وحده، دون حساب. ويُحصى عدد المستخدمين إحصاء مجهولا لا يُعرف به أحد.</p>' +
        '<button class="btn primary" id="wlNext" style="width:100%">ابدأ ←</button></div>');
      $('wlNext').onclick = function () { showWelcome(1); };
    } else if (step === 1) {
      showSchedule('new', function () { showWelcome(2); });
      var n = $('mBody'); if (n) n.insertAdjacentHTML('afterbegin', dots(1) + '<p class="wl-lead">متى تبدأ ختمتك؟ اختر ما يناسبك، ويمكنك تغييره لاحقا من الإعدادات.</p>');
    } else if (step === 2) {
      openModal('🕌 مواقيت الصلاة',
        '<div class="wl">' + dots(2) + '<p class="wl-lead">تُحسب مواقيت الصلاة واتجاه القبلة حسب مدينتك.</p>' +
        '<button class="btn primary" id="wlGeo" style="width:100%;margin-bottom:8px">📍 حدّد موقعي تلقائيا (مستحسن)</button>' +
        '<button class="btn ghost" id="wlNkc" style="width:100%;margin-bottom:8px">أنا في نواكشوط</button>' +
        '<button class="link" id="wlSkip" style="width:100%">لاحقا</button>' +
        '<p class="note">يُستعمل الموقع لحساب المواقيت على جهازك، ولا يُرسل إلا إن فتحت «المساجد القريبة» (مقرّبا إلى نحو 100 م).</p></div>');
      $('wlGeo').onclick = function () { if (window.__PT && window.__PT.geo) window.__PT.geo(function () { showWelcome(3); }); else showWelcome(3); };
      $('wlNkc').onclick = function () { if (window.__PT && window.__PT.setPlace) window.__PT.setPlace(18.0880, -15.9861, 'نواكشوط'); showWelcome(3); };
      $('wlSkip').onclick = function () { showWelcome(3); };
    } else {
      openModal('📲 خطوة أخيرة', '<div class="wl">' + dots(3) + installHTML() +
        (isStandalone() ? '' : '<button class="btn ghost" data-install style="width:100%;margin-top:10px">🖼 أرني الطريقة بالصور</button>') +
        '<button class="btn primary" id="wlDone" style="width:100%;margin-top:12px">ابدأ القراءة</button>' +
        '<p class="note" style="text-align:center">تجد الدليل الكامل في «عن التطبيق وطريقة استعماله» أسفل الصفحة الرئيسية.</p></div>');
      bindInstall(function () { showWelcome(3); });
      $('wlDone').onclick = function () { closeModal(); render(); };
    }
  }
  /* نصيحة واحدة في الرئيسية عند الحاجة : الإضافة إلى الشاشة الرئيسية، ثم حفظ نسخة احتياطية */
  function renderTips() {
    var box = $('homeTip'); if (!box) return;
    var now = Date.now(), tip = null;
    if (!isStandalone() && now > +(LS.get('mk_tip_inst') || 0)) tip = { k: 'mk_tip_inst', t: '📲 أضف التطبيق إلى شاشتك الرئيسية حتى تبقى بياناتك محفوظة', b: 'كيف؟', go: showInstall };
    else {
      var used = now - +(LS.get('mk_first_use') || now), lb = +(LS.get('mk_last_backup') || 0), has = !!(REC || (S.archive && S.archive.length) || Object.keys(READ).length);
      if (has && used > 7 * 864e5 && now - lb > 30 * 864e5 && now > +(LS.get('mk_tip_bk') || 0)) tip = { k: 'mk_tip_bk', t: '💾 ' + (lb ? 'مضى شهر على آخر نسخة احتياطية' : 'لم تحفظ نسخة احتياطية بعد') + '. احفظها لتستعيد تقدّمك إن تغيّر الهاتف.', b: 'احفظ الآن', go: downloadBackup };
    }
    box.hidden = !tip; if (!tip) return;
    box.innerHTML = '<span>' + esc(tip.t) + '</span><button class="tip-go">' + esc(tip.b) + '</button><button class="tip-x" aria-label="لاحقا">✕</button>';
    box.querySelector('.tip-go').onclick = function () { tip.go(); };
    box.querySelector('.tip-x').onclick = function () { LS.set(tip.k, String(Date.now() + 14 * 864e5)); renderTips(); };
  }
  setTimeout(function () { try { renderTips(); } catch (e) { } if (FIRST_RUN) showWelcome(0); }, 700);
  /* v2.20.0 — الملاحظات الشخصية على الآيات : { 's:a': { x: النص، p: الصفحة، t: الوقت } } */
  var NOTES = (function () { try { return JSON.parse(LS.get('mk_notes') || '{}') || {}; } catch (e) { return {}; } })();
  var notesApi = {
    all: function () { return NOTES; },
    set: function (k, x, p) { if (String(x).trim()) NOTES[k] = { x: String(x), p: p || (NOTES[k] && NOTES[k].p) || null, t: Date.now() }; else delete NOTES[k]; LS.set('mk_notes', JSON.stringify(NOTES)); paintNotes(); },
    count: function () { return Object.keys(NOTES).length; }
  };
  function paintNotes() { var b = $('rBody'); if (!b) return; b.querySelectorAll('.aya.has-note').forEach(function (x) { x.classList.remove('has-note'); }); Object.keys(NOTES).forEach(function (k) { var els = b.querySelectorAll('.aya[data-k="' + k + '"]'); if (els.length) els[els.length - 1].classList.add('has-note'); }); }
  /* «نشاطي» : آخر 14 يوما، يوما بيوم */
  function actDays(n) {
    var T = {}, tsb = {}, tsl = [];
    try { T = JSON.parse(LS.get('mk_tasbih') || '{}') || {}; } catch (e) { }
    Object.keys(T.hist || {}).forEach(function (id) { var h = T.hist[id]; Object.keys(h).forEach(function (d) { tsb[d] = (tsb[d] || 0) + h[d]; }); });
    try { tsl = JSON.parse(LS.get('mk_tslog') || '[]') || []; } catch (e) { }
    var tsd = {}; tsl.forEach(function (x) { var d = new Date(x.t), k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); tsd[k] = (tsd[k] || 0) + 1; });
    var out = [], now = new Date();
    for (var i = 0; i < n; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i), k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), a = ACT[k] || {};
      out.push({ d: d, k: k, p: a.p || 0, a: a.a || 0, t: tsb[k] || 0, s: tsd[k] || 0, w: S.log[k] ? 1 : 0 });
    }
    return out;
  }
  function renderActivity() {
    var box = $('actBox'); if (!box) return;
    var D = actDays(14), mx = Math.max.apply(null, D.map(function (x) { return x.p; }).concat([1])), sum = function (f) { return D.reduce(function (z, x) { return z + x[f]; }, 0); };
    var DN = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    box.innerHTML = '<h3 class="act-h">📊 نشاطي — آخر 14 يوما</h3>' +
      '<div class="act-sum"><div><b>' + sum('p') + '</b><span>صفحة</span></div><div><b>' + sum('t').toLocaleString('en-US') + '</b><span>تسبيحة</span></div><div><b>' + sum('a') + '</b><span>ذكرا مكتملا</span></div><div><b>' + sum('s') + '</b><span>جلسة تسميع</span></div></div>' +
      '<div class="act-tbl"><div class="act-r act-hd"><span>اليوم</span><span>الصفحات</span><span>تسبيح</span><span>أذكار</span><span>تسميع</span></div>' +
      D.map(function (x, i) { return '<div class="act-r' + (i === 0 ? ' today' : '') + '"><span>' + (i === 0 ? 'اليوم' : i === 1 ? 'أمس' : DN[x.d.getDay()]) + ' <small>' + x.d.getDate() + '/' + (x.d.getMonth() + 1) + '</small></span><span class="act-p"><i style="width:' + Math.round(x.p / mx * 100) + '%"></i><b>' + (x.p || '·') + (x.w ? ' ✓' : '') + '</b></span><span>' + (x.t ? x.t.toLocaleString('en-US') : '·') + '</span><span>' + (x.a || '·') + '</span><span>' + (x.s || '·') + '</span></div>'; }).join('') + '</div>' +
      '<p class="note">الصفحات والأذكار تُسجَّل يوما بيوم ابتداء من هذا الإصدار؛ التسبيح والتسميع من سجلّيهما. ✓ = اكتمل ورد ذلك اليوم.</p>';
  }
  /* v2.20.0 — «عند ختم القرآن» : ما ثبت فقط، بمصادره (تحقق 14/12/2026 من الموسوعة الحديثية dorar.net)
     ثم أدعية من القرآن نفسه، تُعرض بنص المصحف (ترقيم ورش) */
  var KHATM_DUA = ['2:199', '2:285', '3:8', '7:22', '14:43', '25:74'];
  function showKhatm() {
    var h = '<div class="kd">' +
      '<p class="kd-lead">لم يثبت عن النبي ﷺ دعاء مخصوص يُقال عند ختم القرآن.</p>' +
      '<blockquote class="kd-q">كان أنسُ بنُ مالكٍ رضي الله عنه إذا ختمَ القرآنَ جمعَ ولدَه وأهلَ بيتِه فدعا لهم.</blockquote>' +
      '<p class="note">رواه الدارمي في سننه (كتاب فضائل القرآن، باب في ختم القرآن) وابن أبي شيبة وغيرهما. قال النووي في «التبيان» و«الأذكار»: إسناده صحيح، وقال ابن حجر في «نتائج الأفكار»: موقوف صحيح. أما نسبة ذلك إلى النبي ﷺ فقال فيها البيهقي في «شعب الإيمان»: ليس بشيء، وفي إسناده مجاهيل.</p>' +
      '<p>فيُستحب أن تجمع أهلك عند الختم وتدعو بما شئت من خيري الدنيا والآخرة. ومن أجمع الدعاء ما جاء في القرآن نفسه:</p>' +
      '<div id="kdAyat"><div class="loading">…</div></div>' +
      '<div class="reader-nav"><button class="btn ghost" id="kdJami"><svg class="ico"><use href="#i-hands"/></svg> الدعاء الجامع من السنة</button></div></div>';
    openModal('عند ختم القرآن', h);
    $('kdJami').onclick = function () { closeModal(); var t = document.querySelector('[data-tab="adhkar"]'); if (t) t.click(); setTimeout(function () { var j = document.querySelector('[data-adk="j"]'); if (j) j.click(); }, 150); };
    loadAll().then(function (rows) {
      var by = {}; rows.forEach(function (a) { by[a[1] + ':' + a[2]] = a; });
      $('kdAyat').innerHTML = KHATM_DUA.map(function (k) { var a = by[k]; if (!a) return ''; return '<div class="kd-a"><div class="qtext">' + ayaHTML(a[3]) + '</div><small>سورة ' + esc(S.meta ? S.meta.suras[a[1]] : a[1]) + ' · الآية ' + arNum(a[2]) + '</small></div>'; }).join('');
    }).catch(function () { $('kdAyat').innerHTML = '<p class="note">تعذّر تحميل نص المصحف.</p>'; });
  }
  var readerApi = {
    open: function () { return !$('reader').hidden; },
    top: function () { var p = pageInView(); return p ? topAya(p) : null; },
    has: function (k) { return !!$('rBody').querySelector('.aya[data-k="' + k + '"]'); },
    go: function (k, p) { pendingAya = null; openReader(dayOfPage(p), p); },
    closeHook: null
  };
  (function () {
    var b = $('rRec'), lt = null, longd = false;
    function start() { longd = false; clearTimeout(lt); lt = setTimeout(function () { longd = true; try { if (window.__HAP) window.__HAP(15); } catch (e) { } openMarkMenu(); }, 550); }
    function cancel() { clearTimeout(lt); }
    b.addEventListener('touchstart', start, { passive: true }); b.addEventListener('mousedown', start);
    ['touchend', 'touchcancel', 'touchmove', 'mouseup', 'mouseleave'].forEach(function (ev) { b.addEventListener(ev, cancel); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    b.onclick = function () { if (longd) { longd = false; return; } recordAt(curPos(), 'btn'); };
  })();
  /* v2.24.0 — «أبلغ عن خطأ» : يفتح رسالة بريد جاهزة (الإصدار والموضع والجهاز) إلى بريد التطبيق.
     يبقى الزر مخفيا ما دام REPORT_EMAIL فارغا. */
  var REPORT_EMAIL = '';
  function reportError(where) {
    if (!REPORT_EMAIL) return;
    var body = 'اكتب هنا ما لاحظته:\n\n\n\n— معلومات تساعد على إصلاحه —\nالموضع: ' + (where || '—') + '\nالإصدار: ' + VERSION + '\nالجهاز: ' + (navigator.userAgent || '') + '\nالتاريخ: ' + new Date().toISOString().slice(0, 16).replace('T', ' ');
    location.href = 'mailto:' + REPORT_EMAIL + '?subject=' + encodeURIComponent('ختمة مامين — ملاحظة أو خطأ') + '&body=' + encodeURIComponent(body);
  }
  window.__MK = { VERSION: VERSION, goAya: function (k, p) { pendingAya = k; openPage(p); }, setTheme: setTheme, isScrolling: function () { return !!scrollTimer; }, autoHide: autoHide, report: reportError, canReport: function () { return !!REPORT_EMAIL; }, recordAt: function (k, p) { recordAt({ page: p, k: k }, 'ayah'); }, reader: readerApi, act: actAdd, notes: notesApi, basmala: BASMALA, addMarkAt: addMarkAt, loadAll: loadAll, ayaHTML: ayaHTML, applyFontVar: function () { document.documentElement.style.setProperty('--qfs', S.font + 'px'); }, showMushaf: showMushaf, openPage: openPage, S: S, totals: totals, currentDay: currentDay, version: VERSION, LS: LS, esc: esc, toast: toast, guard: guard, openModal: openModal, closeModal: closeModal, confirmBox: confirmBox, localISO: localISO, render: render, showSettings: showSettings, versionDate: VERSION_DATE, versionBox: versionBox, bindVersion: bindVersion, checkUpdate: checkUpdate, applyUpdate: applyUpdate, dayRange: dayRange, stopScroll: function () { stopScroll(); }, wirdEnd: function () { return curDay ? dayRange(curDay).end : null; } };
})();
