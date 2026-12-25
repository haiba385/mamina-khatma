/* MAMINA-Khatma v2.7.0 — الحفظ : مقاطع يومية، قراءة، إخفاء للاختبار، تسجيل الصوت وتكراره، مراجعة.
   Texte : KFGQPC Warsh v10 (même source que le lecteur). Enregistrements : IndexedDB, sur l'appareil seulement. */
'use strict';
(function () {
  var MK = window.__MK; if (!MK) return;
  var LS = MK.LS, esc = MK.esc, toast = MK.toast;
  var $ = function (id) { return document.getElementById(id); };
  var WD = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var MO = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  /* ---------- état ---------- */
  var H = LS.json('mk_hifz', null);
  if (!H || !Array.isArray(H.items)) H = { plan: null, items: [], fs: 30, reps: {} };
  if (!H.reps) H.reps = {};
  /* compteur cumulatif par segment : t = total de mes répétitions, d = {date: n}, l = écoutes complètes du récitateur */
  if (!H.st) H.st = {};
  function st(id) { var o = H.st[id]; if (!o) { o = H.st[id] = { t: H.reps[id] || 0, d: {}, l: 0 }; } return o; }
  function addRep(id, n) { var o = st(id), t = today(); o.t = Math.max(0, o.t + n); o.d[t] = Math.max(0, (o.d[t] || 0) + n); if (!o.d[t]) delete o.d[t]; if (!o.f && n > 0) o.f = t; H.reps[id] = o.t; save(); }
  function sessions(o) { return Object.keys(o.d).length; }
  function repWarn(o, done) {
    if (done || o.t < 100) return '';
    var n = sessions(o), js = n === 1 ? 'جلسة واحدة' : n === 2 ? 'جلستين' : n <= 10 ? n + ' جلسات' : n + ' جلسة';
    return '<p class="hd-warn">⚠ كررت هذا المقطع ' + o.t + ' مرة في ' + js + ' ولم تعلّمه محفوظا بعد. قد يعينك: تقسيمه إلى مقطع أصغر، أو الحفظ في وقت أصفى ذهنا (بعد الفجر مثلا)، أو الاستماع إليه ثم تسميعه، أو ربطه بالمعنى بقراءة تفسيره.</p>';
  }
  function save() { LS.set('mk_hifz', JSON.stringify(H)); }
  function today() { return MK.localISO(); }
  function addDays(iso, n) { var d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return MK.localISO(d); }
  function dLabel(iso) { var d = new Date(iso + 'T12:00:00'); return WD[d.getDay()] + ' ' + d.getDate() + ' ' + MO[d.getMonth()]; }

  /* ---------- texte ---------- */
  var rows = null, bySura = {}, count = {}, idx = {};
  var byPage = {};
  function ready() {
    if (rows) return Promise.resolve();
    return MK.loadAll().then(function (r) {
      rows = r; bySura = {}; count = {};
      r.forEach(function (a, i) { (bySura[a[1]] = bySura[a[1]] || []).push(a); count[a[1]] = Math.max(count[a[1]] || 0, a[2]); idx[a[1] + ':' + a[2]] = i; (byPage[a[0]] = byPage[a[0]] || []).push(a); });
    });
  }
  function suraName(s) { return MK.S.meta ? MK.S.meta.suras[s] : 'سورة ' + s; }
  function rangeRows(it) {
    var i1 = idx[it.s1 + ':' + it.a1], i2 = idx[it.s2 + ':' + it.a2];
    if (i1 == null || i2 == null) return [];
    var out = rows.slice(i1, i2 + 1), seen = {};
    return out.filter(function (a) { var k = a[1] + ':' + a[2]; if (seen[k]) return false; seen[k] = 1; return true; });
  }
  function rangeText(it) {
    if (it.s1 === it.s2) return 'سورة ' + suraName(it.s1) + ' · الآيات ' + it.a1 + '-' + it.a2;
    return 'من ' + suraName(it.s1) + ' (' + it.a1 + ') إلى ' + suraName(it.s2) + ' (' + it.a2 + ')';
  }
  function nAyat(it) { return rows ? rangeRows(it).length : 0; }

  /* ---------- plan ---------- */
  function nextPos(s, a) { if (a < count[s]) return [s, a + 1]; if (s < 114) return [s + 1, 1]; return null; }
  function buildPlan(p) {
    var items = [], pos = [p.s, p.a], d = p.start;
    for (var k = 0; k < p.days && pos; k++) {
      var s1 = pos[0], a1 = pos[1], s2 = s1, a2 = a1, i = idx[s1 + ':' + a1];
      if (p.mode === 'page') {
        var pg = rows[i][0], lastPage = pg + p.n - 1, j = i;
        while (j + 1 < rows.length && rows[j + 1][0] <= lastPage) j++;
        s2 = rows[j][1]; a2 = rows[j][2];
      } else {
        for (var c = 1; c < p.n; c++) { var nx = nextPos(s2, a2); if (!nx || (p.sameSura && nx[0] !== s1)) break; s2 = nx[0]; a2 = nx[1]; }
      }
      items.push({ id: 'h' + Date.now().toString(36) + k, d: d, s1: s1, a1: a1, s2: s2, a2: a2, done: false });
      pos = nextPos(s2, a2); d = addDays(d, 1);
    }
    return items;
  }
  function todayItem() {
    var t = today(), list = H.items.slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; });
    for (var i = 0; i < list.length; i++) if (list[i].d === t) return list[i];
    for (i = 0; i < list.length; i++) if (!list[i].done && list[i].d < t) return list[i];
    for (i = 0; i < list.length; i++) if (!list[i].done) return list[i];
    return null;
  }
  function byId(id) { for (var i = 0; i < H.items.length; i++) if (H.items[i].id === id) return H.items[i]; return null; }

  /* ---------- rendu ---------- */
  function render() {
    var box = $('hifzBox');
    ready().then(function () {
      var t = todayItem(), h = '';
      if (t) {
        var late = !t.done && t.d < today();
        h += '<section class="card hz-today' + (t.done ? ' done' : '') + '"><div class="hz-lbl">' + (t.d === today() ? 'مقطع اليوم' : late ? 'مقطع متأخر' : 'المقطع القادم') + ' · ' + esc(dLabel(t.d)) + '</div>' +
          '<div class="hz-range">' + esc(rangeText(t)) + '</div><div class="hz-meta">' + nAyat(t) + ' آيات' + (H.reps[t.id] ? ' · كرّرته ' + H.reps[t.id] + ' مرة' : '') + '</div>' +
          '<div class="ward-actions"><button class="btn primary" data-open="' + t.id + '"><svg class="ico"><use href="#i-hifz"/></svg> ابدأ الحفظ</button>' +
          '<button class="btn done' + (t.done ? ' on' : '') + '" data-done="' + t.id + '">' + (t.done ? '✓ محفوظ' : '✓ حفظته') + '</button></div></section>';
      } else {
        h += '<section class="card hz-empty"><b>ابدأ خطة الحفظ</b><p class="note">حدّد السورة والآية التي تبدأ منها، وكمية الحفظ اليومية (عدد آيات أو صفحات)، فيوزّع التطبيق المقاطع على الأيام. ويمكنك أيضا اقتطاع أي مقطع وتخصيصه ليوم معيّن.</p></section>';
      }
      h += '<div class="hz-acts"><button class="btn primary sm" id="hzPlan"><svg class="ico"><use href="#i-flag"/></svg> خطة حفظ</button><button class="btn ghost sm" id="hzAdd">＋ مقطع ليوم معيّن</button></div>';
      var done = H.items.filter(function (x) { return x.done; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
      if (done.length) {
        var y = done[0], w = done.filter(function (x) { return x.d <= addDays(today(), -6); })[0];
        h += '<section class="card"><h2>المراجعة</h2><div class="hz-rev">' +
          '<button class="qcard" data-open="' + y.id + '"><svg class="ico"><use href="#i-repeat"/></svg><b>آخر ما حفظت</b><small>' + esc(rangeText(y)) + '</small></button>' +
          (w ? '<button class="qcard" data-open="' + w.id + '"><svg class="ico"><use href="#i-repeat"/></svg><b>قبل أسبوع</b><small>' + esc(rangeText(w)) + '</small></button>' : '') +
          '</div><p class="note">المحفوظ: ' + done.length + ' مقطعا · ' + done.reduce(function (s, x) { return s + nAyat(x); }, 0) + ' آية.</p></section>';
      }
      var up = H.items.filter(function (x) { return !x.done; }).sort(function (a, b) { return a.d < b.d ? -1 : 1; });
      if (up.length) h += '<section class="card"><h2>المقاطع القادمة <small class="h2s">' + up.length + '</small></h2>' + up.slice(0, 40).map(rowHTML).join('') + (up.length > 40 ? '<p class="note">… و' + (up.length - 40) + ' مقطعا آخر</p>' : '') + '</section>';
      if (done.length) h += '<details class="card hz-donelist"><summary><h2>المحفوظ <small class="h2s">' + done.length + '</small></h2></summary>' + done.map(rowHTML).join('') + '</details>';
      box.innerHTML = h;
    }).catch(function () { box.innerHTML = '<div class="loading">تعذّر تحميل نص المصحف. تحقق من الاتصال؛ بعد أول تحميل يعمل دون اتصال.</div>'; });
  }
  function rowHTML(x) {
    var late = !x.done && x.d < today();
    return '<div class="hz-row' + (x.done ? ' done' : '') + (late ? ' late' : '') + (x.d === today() ? ' today' : '') + '"><button class="hz-rowm" data-open="' + x.id + '"><span class="hz-d">' + esc(dLabel(x.d)) + '</span><span class="hz-r">' + esc(rangeText(x)) + '</span></button>' +
      '<span class="hz-st">' + (x.done ? '✓' : late ? '!' : '') + '</span>' + ((H.st[x.id] && H.st[x.id].t) || H.reps[x.id] ? '<span class="hz-cnt" title="مجموع التكرار"><svg class="ico"><use href="#i-repeat"/></svg> ' + ((H.st[x.id] && H.st[x.id].t) || H.reps[x.id]) + '</span>' : '') + '<button class="hz-del" data-del="' + x.id + '" aria-label="حذف">×</button></div>';
  }
  $('hifzBox').addEventListener('click', function (e) {
    var o = e.target.closest('[data-open]'); if (o) { openReader(o.getAttribute('data-open')); return; }
    var d = e.target.closest('[data-done]'); if (d) { toggleDone(d.getAttribute('data-done')); return; }
    var x = e.target.closest('[data-del]'); if (x) { var id = x.getAttribute('data-del'); MK.confirmBox('حذف هذا المقطع؟', function () { H.items = H.items.filter(function (i) { return i.id !== id; }); save(); render(); }, 'حذف'); return; }
    if (e.target.closest('#hzPlan')) { planModal(); return; }
    if (e.target.closest('#hzAdd')) { addModal(); return; }
  });
  function toggleDone(id) {
    var it = byId(id); if (!it) return;
    it.done = !it.done; it.at = it.done ? new Date().toISOString() : null; save(); render();
    if (it.done) toast('بارك الله في حفظك');
  }

  /* ---------- fenêtres : plan et ajout ---------- */
  function suraOptions(sel) { var h = ''; for (var s = 1; s <= 114; s++) h += '<option value="' + s + '"' + (s === sel ? ' selected' : '') + '>' + s + ' · ' + esc(suraName(s)) + '</option>'; return h; }
  function planModal() {
    ready().then(function () {
      var p = H.plan || { s: 1, a: 1, n: 5, mode: 'ayat', days: 30 };
      var last = H.items.filter(function (x) { return x.done; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; })[0];
      if (last) { var nx = nextPos(last.s2, last.a2); if (nx) { p.s = nx[0]; p.a = nx[1]; } }
      MK.openModal('خطة الحفظ', '<div class="hz-form">' +
        '<label>أبدأ من سورة</label><select class="field" id="pS">' + suraOptions(p.s) + '</select>' +
        '<label>من الآية</label><input class="field" id="pA" type="number" inputmode="numeric" min="1" value="' + p.a + '">' +
        '<label>الكمية اليومية</label><div class="hz-two"><input class="field" id="pN" type="number" inputmode="numeric" min="1" value="' + p.n + '"><select class="field" id="pM"><option value="ayat"' + (p.mode === 'ayat' ? ' selected' : '') + '>آيات</option><option value="page"' + (p.mode === 'page' ? ' selected' : '') + '>صفحات</option></select></div>' +
        '<label class="chk"><input type="checkbox" id="pSame"' + (p.sameSura ? ' checked' : '') + '> لا يتجاوز المقطع نهاية السورة</label>' +
        '<label>عدد الأيام</label><input class="field" id="pD" type="number" inputmode="numeric" min="1" max="400" value="' + (p.days || 30) + '">' +
        '<label>تاريخ البداية</label><input class="field" id="pT" type="date" value="' + today() + '">' +
        '<p class="note">تُستبدل مقاطع الخطة السابقة غير المحفوظة بالخطة الجديدة، ويبقى المحفوظ والمقاطع التي أضفتها بنفسك.</p>' +
        '<button class="btn primary" style="width:100%" id="pOk">إنشاء الخطة</button></div>');
      $('pOk').onclick = function () {
        var np = { s: +$('pS').value, a: +$('pA').value || 1, n: Math.max(1, +$('pN').value || 1), mode: $('pM').value, days: Math.max(1, Math.min(400, +$('pD').value || 30)), start: $('pT').value || today(), sameSura: $('pSame').checked };
        if (np.a > count[np.s]) { toast('سورة ' + suraName(np.s) + ' فيها ' + count[np.s] + ' آية', 'error'); return; }
        H.plan = np; H.items = H.items.filter(function (x) { return x.done || x.m; }).concat(buildPlan(np)); save(); MK.closeModal(); render();
        toast('أُنشئت خطة من ' + np.days + ' يوما');
      };
    });
  }
  function addModal() {
    ready().then(function () {
      MK.openModal('مقطع ليوم معيّن', '<div class="hz-form">' +
        '<label>اليوم</label><input class="field" id="mD" type="date" value="' + today() + '">' +
        '<label>من سورة</label><select class="field" id="mS1">' + suraOptions(1) + '</select>' +
        '<label>من الآية</label><input class="field" id="mA1" type="number" inputmode="numeric" min="1" value="1">' +
        '<label>إلى سورة</label><select class="field" id="mS2">' + suraOptions(1) + '</select>' +
        '<label>إلى الآية</label><input class="field" id="mA2" type="number" inputmode="numeric" min="1" value="7">' +
        '<button class="btn primary" style="width:100%" id="mOk">إضافة</button></div>');
      $('mS1').onchange = function () { $('mS2').value = $('mS1').value; };
      $('mOk').onclick = function () {
        var it = { id: 'h' + Date.now().toString(36), d: $('mD').value || today(), s1: +$('mS1').value, a1: +$('mA1').value || 1, s2: +$('mS2').value, a2: +$('mA2').value || 1, done: false, m: true };
        if (it.a1 > count[it.s1] || it.a2 > count[it.s2]) { toast('رقم الآية أكبر من عدد آيات السورة', 'error'); return; }
        if (idx[it.s1 + ':' + it.a1] > idx[it.s2 + ':' + it.a2]) { toast('بداية المقطع بعد نهايته', 'error'); return; }
        H.items.push(it); save(); MK.closeModal(); render(); toast('أضيف المقطع ليوم ' + dLabel(it.d));
      };
    });
  }

  /* ---------- lecteur de mémorisation ---------- */
  var curIt = null, hidden = false;
  /* mots de l'aya : [mots avec lettres], numéro */
  function ayaWords(a) {
    var t = String(a[3]).replace(/\u00a0/g, ' ').trim(), m = t.match(/^([\s\S]*?)\s*([\u0660-\u0669]+)$/);
    var toks = (m ? m[1] : t).split(/\s+/).filter(Boolean);
    return { toks: toks, words: toks.filter(function (w) { return /[\u0621-\u064a\u06d2]/.test(w); }), num: m ? m[2] : '' };
  }
  function wordsHTML(a) {
    var aw = ayaWords(a), wi = 0;
    return aw.toks.map(function (w) { return /[\u0621-\u064a\u06d2]/.test(w) ? '<span class="w" data-i="' + (wi++) + '">' + esc(w) + '</span>' : esc(w); }).join(' ') + (aw.num ? '\u00a0' + aw.num : '');
  }
  function rowOf(k) { var p = k.split(':'), j = idx[k]; return j === undefined ? null : rows[j]; }
  function tajSheet(k, i) {
    if (!window.__TAJ) return;
    var a = rowOf(k); if (!a) return;
    var ws = ayaWords(a).words, p = k.split(':'), nx = rowOf(p[0] + ':' + (+p[1] + 1));
    var nextW = nx ? ayaWords(nx).words[0] : null;
    var R = window.__TAJ.analyze(ws, i, nextW);
    var h = '<div class="tj-word">' + esc(ws[i]) + '</div>' +
      (R.length ? '<ul class="tj-list">' + R.map(function (r) { return '<li><b>' + esc(r.n) + '</b><span>' + esc(r.d) + '</span></li>'; }).join('') + '</ul>'
        : '<p class="note">لم يظهر في هذه الكلمة حكم من الأحكام التي يتتبعها التطبيق (لا يُذكر المد الطبيعي ولا التفخيم والترقيق العامّان).</p>') +
      '<div class="reader-nav"><button class="btn ghost sm" id="tjTafsir">📖 تفسير الآية</button></div>' +
      '<p class="note tj-src">تجريبي. يُستخرج الحكم آليا من علامات الضبط في مصحف المدينة برواية ورش (مجمع الملك فهد)، ومن أصول ورش من طريق الأزرق. ما أشكل فاعرضه على شيخك.</p>';
    MK.openModal('التجويد · ' + suraName(+p[0]) + ' ' + p[1], h);
    $('tjTafsir').onclick = function () { if (window.__AYAH) window.__AYAH.open(+p[0], +p[1], a[0]); };
  }
  /* ===== v2.18.0 — عرض المقطع في صفحته من المصحف، بأسطرها الخمسة عشر (المحرّك في pagelayout.js منذ 2.19.0) ===== */
  function pageHTML(p, lay, seg) {
    var pm = MK.S.pm && MK.S.pm[p - 1], first = (byPage[p] || [])[0];
    return '<section class="pl-page' + (p <= 2 ? ' pl-open' : '') + '" data-p="' + p + '"><div class="pl-head"><span>' + (first ? 'سورة ' + esc(suraName(first[1])) : '') + '</span>' + (pm ? '<span>الجزء ' + pm[1] + ' · ' + ['الحزب ', 'ربع الحزب ', 'نصف الحزب ', 'ثلاثة أرباع الحزب '][(pm[3] - 1) % 4] + pm[2] + '</span>' : '') + '</div>' +
      window.__PL.linesHTML(p, lay, { span: function (it) { return ['pa ' + (seg[it.k] ? 'pin' : 'pout')]; } }) + '<div class="pl-no">' + p + '</div></section>';
  }
  /* v2.28.0 — بملء الشاشة : تبقى صفحة المصحف المطبوعة بأسطرها ومواضع كلماتها، وتُكبَّر كلها بنسبة واحدة حتى تملأ الشاشة.
     الخط يُحسب من العرض، فإن زاد ارتفاع الصفحة على الشاشة صُغّر الخط وضاق عرض الصفحة بالنسبة نفسها؛ ثم تتوزّع الأسطر على الارتفاع. */
  function fitPages() {
    if (!window.__PL) return; var b = $('hrBody');
    b.querySelectorAll('.pl-page').forEach(function (pg) { pg.style.width = ''; });
    window.__PL.fit(b);
    var on = $('hReader').classList.contains('fs') && b.classList.contains('pv') && !$('hReader').hidden;
    var cs = getComputedStyle(b), avail = b.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 8;
    b.querySelectorAll('.pl-lines').forEach(function (L) {
      L.style.removeProperty('--pllh');
      var pg = L.closest('.pl-page'); if (!on || !pg || avail < 200) return;
      var n = L.children.length || 15, other = pg.offsetHeight - L.offsetHeight, room = avail - other; if (room <= 0) return;
      var f0 = parseFloat(L.style.getPropertyValue('--plfs')) || 24, fMax = room / (n * 2.05);
      if (f0 > fMax) {
        var w0 = L.clientWidth, extra = pg.offsetWidth - w0;
        L.style.setProperty('--plfs', fMax.toFixed(2) + 'px'); pg.style.width = Math.floor(w0 * fMax / f0 + extra) + 'px';
      }
      L.style.setProperty('--pllh', (room / n).toFixed(2) + 'px');
    });
  }
  window.addEventListener('resize', function () { if (!$('hReader').hidden) setTimeout(fitPages, 60); });
  function renderPageView(it) {
    var rr = rangeRows(it), seg = {}, pages = [];
    rr.forEach(function (a) { seg[a[1] + ':' + a[2]] = 1; if (pages.indexOf(a[0]) < 0) pages.push(a[0]); });
    if (!window.__PL) return Promise.resolve(false);
    if (!window.__PL.hasRows()) window.__PL.setRows(rows);
    return window.__PL.prepare(pages, $('hrBody')).then(function (L) {
      if (!L) return false;
      $('hrBody').innerHTML = pages.map(function (p) { return pageHTML(p, L[p], seg); }).join(''); $('hrBody').classList.add('pv'); fitPages();
      var f = $('hrBody').querySelector('.pa.pin'); if (f) setTimeout(function () { f.scrollIntoView({ block: 'center' }); }, 30);
      return true;
    });
  }
  window.__PLCHECK = function () { return ready().then(function () { if (!window.__PL.hasRows()) window.__PL.setRows(rows); return window.__PL.check(); }); };
  function renderListView(it) {
    var h = '', last = null;
    rangeRows(it).forEach(function (a) {
      if (a[2] === 1 && a[1] !== last) h += '<div class="surah-h">سورة ' + esc(suraName(a[1])) + '</div>';
      last = a[1];
      h += '<div class="hz-aya" data-k="' + a[1] + ':' + a[2] + '"><button class="hz-ap" data-ap="' + a[1] + ':' + a[2] + '" aria-label="استمع للآية"><svg class="ico"><use href="#i-play"/></svg></button><span class="qtext">' + wordsHTML(a) + '</span></div>';
    });
    $('hrBody').innerHTML = h; $('hrBody').classList.remove('pv');
  }
  /* v2.29.0 — المطبوع للحفظ فقط : في التسميع (المباشر وغير المباشر) تُعرض الآيات بالعرض العادي، كلمات واضحة كبيرة */
  var tsList = false;
  function paintView() {
    var it = curIt; if (!it) return;
    var pv = H.view !== 'list' && !tsList;
    $('hrView').innerHTML = '<svg class="ico"><use href="#' + (pv ? 'i-list' : 'i-quran') + '"/></svg>'; $('hrView').setAttribute('aria-label', pv ? 'عرض الآيات متفرقة' : 'عرض الصفحة كاملة');
    if (!pv) { renderListView(it); applyTest(); return Promise.resolve(); }
    return renderPageView(it).then(function (ok) { if (!ok) { renderListView(it); toast('تعذّر ترتيب الصفحة، عُرضت الآيات'); } applyTest(); });
  }
  /* اختبار الحفظ : الآيات مستورة في مواضعها، وتظهر بتمرير الإصبع عليها */
  function applyTest() {
    var b = $('hrBody'); b.classList.toggle('masked', hidden); $('hrHide').classList.toggle('on', hidden); $('hrReHide').hidden = !hidden;
    b.querySelectorAll('.rev,.shown').forEach(function (x) { x.classList.remove('rev', 'shown'); });
  }
  /* v2.20.0 — الكشف كلمةً كلمة : يظهر ما تحت الإصبع فقط، بسرعة قراءتك */
  function revealAt(x, y) {
    if (!hidden) return;
    var el = document.elementFromPoint(x, y); if (!el) return;
    var a = el.closest('.pa.pin,.hz-aya .w'); if (!a || !$('hrBody').contains(a)) return;
    a.classList.add('rev');
  }
  $('hrBody').addEventListener('touchmove', function (e) { if (hidden && e.touches[0]) revealAt(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  $('hrBody').addEventListener('touchstart', function (e) { if (hidden && e.touches[0]) revealAt(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  $('hrBody').addEventListener('pointermove', function (e) { if (hidden && e.pointerType === 'mouse' && e.buttons) revealAt(e.clientX, e.clientY); });
  /* ملء الشاشة وزر الحافة */
  var hWake = null;
  var hAH = MK.autoHide ? MK.autoHide({
    el: $('hReader'),
    shown: function () { return !$('hReader').hidden && !$('hReader').classList.contains('fs'); },
    hide: function () { setFs(true); },
    busy: function () { var a = document.activeElement; return !!rec || !!(a && $('hReader').contains(a) && /^(SELECT|INPUT|TEXTAREA)$/.test(a.tagName)); },
    ignore: function (t) { return !!(t.closest && t.closest('#hrBody')); }
  }) : { arm: function () { }, cancel: function () { } };
  function edgeDot() { var e = $('hrEdge'); if (e) e.classList.toggle('rc-on', !!((Q && Q.on) || playing)); }
  function setFs(on) {
    $('hReader').classList.toggle('fs', on); $('hrEdge').hidden = false; $('hrEdge').classList.toggle('open', !on);
    if (on) hAH.cancel(); else hAH.arm();
    if (on) { try { if (navigator.wakeLock && !hWake) navigator.wakeLock.request('screen').then(function (w) { hWake = w; w.addEventListener('release', function () { hWake = null; }); }, function () { }); } catch (e) { } }
    else if (hWake) { try { hWake.release(); } catch (e) { } hWake = null; }
    setTimeout(fitPages, 30);
  }
  /* لمس مطوّل على كلمة في عرض الصفحة : حكم التجويد */
  var lpT = null, lpXY = null;
  $('hrBody').addEventListener('pointerdown', function (e) {
    if (hidden || H.view === 'list' || tsList) return; var w = e.target.closest('.pa .w'); if (!w) return;
    lpXY = [e.clientX, e.clientY]; clearTimeout(lpT);
    lpT = setTimeout(function () { lpT = 'fired'; var a = w.closest('.pa'); tajSheet(a.getAttribute('data-k'), +w.getAttribute('data-i')); }, 550);
  });
  ['pointerup', 'pointercancel'].forEach(function (ev) { $('hrBody').addEventListener(ev, function () { if (lpT !== 'fired') clearTimeout(lpT); }); });
  $('hrBody').addEventListener('pointermove', function (e) { if (lpXY && typeof lpT === 'number' && Math.abs(e.clientX - lpXY[0]) + Math.abs(e.clientY - lpXY[1]) > 10) { clearTimeout(lpT); lpT = null; } });
  /* v2.19.0 — «اسمع وكرّر» من المصحف : مقطع مؤقت لا يُحفظ في الخطة */
  function openRange(s1, a1, s2, a2) { openReader({ id: '__tmp', s1: s1, a1: a1, s2: s2, a2: a2, d: MK.localISO ? MK.localISO() : '', tmp: 1 }); }
  function openReader(id) {
    var it = typeof id === 'object' ? id : byId(id); if (!it) return; curIt = it; hidden = false;
    ready().then(function () {
      $('hrTitle').textContent = rangeText(it); $('hrSub').textContent = dLabel(it.d) + ' · ' + nAyat(it) + ' آيات';
      document.documentElement.style.setProperty('--hfs', (H.fs || 32) + 'px');
      $('hrBody').innerHTML = '<div class="loading">جارٍ ترتيب الصفحة…</div>';
      /* v2.28.0 — الإخفاء هو الأصل : الصفحة وحدها، ولسان الحافة يُظهر الأدوات */
      $('hReader').hidden = false; document.body.style.overflow = 'hidden'; setFs(true);
      renderDock();
      paintView();
    });
  }
  function closeReader() { tsList = false; if (window.__LIVETS) window.__LIVETS.stop(true); hAH.cancel(); setFs(false); hAH.cancel(); if (window.__TASMEE) window.__TASMEE.cancel(); stopQari(); stopPlay(); stopRec(true); $('hReader').hidden = true; document.body.style.overflow = ''; render(); }
  $('hrClose').onclick = closeReader;
  $('hrHide').onclick = function () { hidden = !hidden; if (hidden) { stopQari(); stopPlay(); } applyTest(); toast(hidden ? 'اختبار الحفظ: اقرأ من حفظك، ومرّر إصبعك بسرعة قراءتك فتظهر الكلمة التي تحته' : 'انتهى الاختبار — النص ظاهر'); };
  $('hrReHide').onclick = function () { applyTest(); toast('أُخفيت الآيات من جديد'); };
  $('hrView').onclick = function () { if (tsList) { tsList = false; if (H.view === 'list') { H.view = 'page'; save(); } paintView(); return; } H.view = H.view === 'list' ? 'page' : 'list'; save(); paintView(); };
  $('hrFs').onclick = function () { setFs(true); };
  $('hrEdge').onclick = function () { setFs(!$('hReader').classList.contains('fs')); };
  $('hrBody').addEventListener('click', function (e) {
    if (lpT === 'fired') { lpT = null; return; }
    if (e.target.closest('.pl-page')) { if (!hidden && !$('hReader').classList.contains('fs')) setFs(true); return; }
    var b = e.target.closest('[data-ap]'); if (b) { var k = b.getAttribute('data-ap').split(':'); playReciter([[+k[0], +k[1]]], b.closest('.hz-aya')); return; }
    var a = e.target.closest('.hz-aya'); if (a && hidden && !a.classList.contains('shown')) { a.classList.add('shown'); return; }
    var w = e.target.closest('.w'); if (w && a) tajSheet(a.getAttribute('data-k'), +w.getAttribute('data-i'));
  });

  function renderCnt() {
    var o = st(curIt.id), td = o.d[today()] || 0, box = $('hdCnt'); if (!box) return;
    var recOn = !!(playing && playLeft), isOn = (Q && Q.on && Q.all) || recOn, prog = (Q && Q.on && Q.all) ? (Q.loops === Infinity ? '▶ جارٍ الاستماع بلا توقف' : '▶ جارٍ الاستماع · اكتملت ' + (Q.n - Q.loops) + ' من ' + Q.n) : recOn ? (playLeft === Infinity ? '▶ يُعاد التسجيل بلا توقف' : '▶ يُعاد التسجيل · اكتملت ' + (playN - playLeft) + ' من ' + playN) : '';
    box.innerHTML = '<div class="hd-rep hd-auto"><span class="hd-rep-n">' + td + '</span><span class="hd-rep-l">تكرار اليوم<br><small>' + (isOn ? prog : 'يُحسب تلقائيا: كل استماع كامل للمقطع (القارئ أو التسجيل) = تكرار') + '</small></span></div>' +
      '<div class="hd-tot"><div><b>' + o.t + '</b><span>مجموع التكرار</span></div><div><b>' + sessions(o) + '</b><span>جلسات</span></div><div><b>' + (o.m || 0) + '</b><span>منها قراءتي</span></div></div>' +
      '<div class="hd-cnt-act"><button class="link sm" id="hdRep">＋ قرأته بنفسي مرة</button><button class="link sm" id="hdRepU">↶ تراجع</button>' + (o.f ? '<span class="note">منذ ' + esc(dLabel(o.f)) + '</span>' : '') + '</div>' + repWarn(o, curIt.done);
    $('hdRep').onclick = function () { var so = st(curIt.id); so.m = (so.m || 0) + 1; so.lastM = Date.now(); addRep(curIt.id, 1); renderCnt(); try { if (window.__HAP) window.__HAP(12); } catch (e) { } };
    $('hdRepU').onclick = function () { var so = st(curIt.id); if ((so.d[today()] || 0) > 0) { if (so.m > 0 && so.lastM && Date.now() - so.lastM < 6e5) so.m--; addRep(curIt.id, -1); renderCnt(); } };
  }
  function renderDock() {
    $('hrDock').innerHTML =
      '<div class="hd-cnt" id="hdCnt"></div>' +
      '<div class="hd-sec">تلاوة القارئ (ورش)</div>' +
      '<div class="hd-row hd-qari"><button class="btn primary sm" id="hdQari"><svg class="ico"><use href="#i-play"/></svg> استمع للمقطع</button><select class="field hd-sel" id="hdQ">' + Object.keys(QARI).map(function (k) { return '<option value="' + k + '"' + (k === (H.qr || 'jz') ? ' selected' : '') + '>' + QARI[k].n + '</option>'; }).join('') + '</select><button class="btn ghost sm" id="hdOffl" title="حفظ المقطع للاستماع دون اتصال">⬇</button></div>' +
      '<div class="hd-row hd-reps"><label><span class="hd-lbl">تكرار كل آية</span><select class="field hd-sel" id="hdAr">' + [1, 2, 3, 5, 7, 10, 20].map(function (n) { return '<option value="' + n + '"' + (n === (H.ar || 3) ? ' selected' : '') + '>' + (n === 0 ? '∞' : n + '×') + '</option>'; }).join('') + '</select></label><label><span class="hd-lbl">تكرار المقطع كاملا</span><select class="field hd-sel" id="hdSr">' + [1, 2, 3, 5, 10, 0].map(function (n) { return '<option value="' + n + '"' + (n === (H.sr === undefined ? 1 : H.sr) ? ' selected' : '') + '>' + (n === 0 ? '∞' : n + '×') + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="hd-row hd-rate-row"><span class="hd-lbl">سرعة التلاوة</span>' + rateChips() + '</div>' +
      '<div class="hd-row"><button class="btn ghost sm" id="hdQSave">⬇ احفظ تلاوة القارئ لهذا المقطع في هاتفي</button></div>' +
      '<p class="note hd-qnote">مثال: «كل آية 3×» و«المقطع 2×» = تُعاد كل آية 3 مرات متتالية، ثم يُعاد المقطع كله مرتين. اضغط ▶ بجانب آية لسماعها وحدها، والمس أي كلمة لترى حكمها التجويدي.</p>' +
      '<div class="hd-sec">التسميع</div>' +
      '<div class="hd-row"><button class="btn sm" id="hdTs"></button><button class="btn sm" id="hdLt"><svg class="ico"><use href="#i-mic"/></svg> التسميع المباشر</button></div><div id="hdTsP"></div>' +
      '<div class="hd-sec">تسجيلاتي</div>' +
      '<div class="hd-row"><button class="btn primary sm" id="hdRec"><svg class="ico"><use href="#i-mic"/></svg> سجّل بصوتك</button><span class="hd-lbl">تكرار التسجيل</span><select class="field hd-sel" id="hdTimes"><option value="1">مرة</option><option value="3">3 مرات</option><option value="5">5 مرات</option><option value="10" selected>10 مرات</option><option value="0">بلا توقف</option></select></div>' +
      '<div id="hdRecs" class="hd-recs"></div>' +
      '<button class="btn done' + (curIt.done ? ' on' : '') + '" id="hdDone" style="width:100%">' + (curIt.done ? '✓ هذا المقطع محفوظ' : '✓ حفظت هذا المقطع') + '</button>';
    renderCnt();
    $('hdRec').onclick = function () { if (rec) stopRec(); else startRec(); };
    $('hdTs').onclick = function () { if (window.__TASMEE) window.__TASMEE.toggle(); };
    $('hdLt').onclick = function () { if (window.__LIVETS) window.__LIVETS.toggle(); else toast('التسميع المباشر غير متاح'); };
    if (window.__LIVETS) window.__LIVETS.btn();
    if (window.__TASMEE) { window.__TASMEE.refresh(); window.__TASMEE.tools(); } else $('hdTs').hidden = true;
    $('hdRate').onclick = function (e) { var c = e.target.closest('[data-rate]'); if (c) setRate(+c.getAttribute('data-rate')); };
    $('hdQ').onchange = function () { H.qr = $('hdQ').value; save(); stopQari(); };
    if ($('hdOffl')) $('hdOffl').onclick = function () { if (window.__OFFL) window.__OFFL.saveHifz(); };
    $('hdAr').onchange = function () { H.ar = +$('hdAr').value; save(); };
    $('hdSr').onchange = function () { H.sr = +$('hdSr').value; save(); };
    $('hdQSave').onclick = saveQari;
    $('hdQari').onclick = function () { if (Q.on && Q.all) { stopQari(); return; } playReciter(rangeRows(curIt).map(function (a) { return [a[1], a[2]]; }), null, true); };
    $('hdDone').onclick = function () { toggleDone(curIt.id); $('hdDone').classList.toggle('on', curIt.done); $('hdDone').textContent = curIt.done ? '✓ هذا المقطع محفوظ' : '✓ حفظت هذا المقطع'; };
    listRecs();
  }

  /* ---------- enregistrement (IndexedDB) ---------- */
  var dbP = null;
  function db() {
    if (!dbP) dbP = new Promise(function (res, rej) {
      var r = indexedDB.open('mk_hifz_db', 1);
      r.onupgradeneeded = function () { var s = r.result.createObjectStore('rec', { keyPath: 'id' }); s.createIndex('item', 'item'); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
    return dbP;
  }
  function tx(mode, fn) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction('rec', mode), st = t.objectStore('rec'), out = fn(st); t.oncomplete = function () { res(out && out.result !== undefined ? out.result : out); }; t.onerror = function () { rej(t.error); }; }); }); }
  var rec = null, chunks = [], recStart = 0, recTimer = null;
  function startRec() {
    if (!navigator.mediaDevices || !window.MediaRecorder) { toast('التسجيل غير مدعوم في هذا المتصفح', 'error'); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      chunks = []; rec = new MediaRecorder(stream); recStart = Date.now();
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () {
        stream.getTracks().forEach(function (t) { t.stop(); });
        var discard = rec && rec._discard; rec = null; clearInterval(recTimer);
        if (discard || !chunks.length) { renderRecBtn(); return; }
        var blob = new Blob(chunks, { type: chunks[0].type || 'audio/mp4' });
        var r = { id: 'r' + Date.now().toString(36), item: curIt.id, at: Date.now(), dur: Math.round((Date.now() - recStart) / 1000), blob: blob };
        tx('readwrite', function (st) { st.put(r); }).then(function () { toast('حُفظ التسجيل'); listRecs(); renderRecBtn(); }, function () { toast('تعذّر حفظ التسجيل', 'error'); renderRecBtn(); });
      };
      rec.start(); renderRecBtn();
      recTimer = setInterval(renderRecBtn, 1000);
    }).catch(function () { toast('لم يُسمح باستخدام الميكروفون', 'error'); });
  }
  function stopRec(discard) { if (rec) { rec._discard = !!discard; try { rec.stop(); } catch (e) { } } }
  function renderRecBtn() {
    var b = $('hdRec'); if (!b) return;
    if (rec) { b.classList.add('rec'); b.innerHTML = '■ إيقاف التسجيل ' + Math.round((Date.now() - recStart) / 1000) + 'ث'; }
    else { b.classList.remove('rec'); b.innerHTML = '<svg class="ico"><use href="#i-mic"/></svg> سجّل بصوتك'; }
  }
  function listRecs() {
    if (!curIt) return;
    tx('readonly', function (st) { return st.index('item').getAll(curIt.id); }).then(function (list) {
      list = (list || []).sort(function (a, b) { return b.at - a.at; });
      $('hdRecs').innerHTML = list.length ? list.map(function (r, i) {
        var d = new Date(r.at);
        return '<div class="hd-rec"><button class="dk-play" data-rplay="' + r.id + '" aria-label="تشغيل"><svg class="ico"><use href="#i-play"/></svg></button><span>' + (r.label ? esc(r.label) : 'تسجيل ' + (list.length - i)) + ' · ' + d.getDate() + '/' + (d.getMonth() + 1) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' · ' + r.dur + 'ث</span><button class="hz-del" data-rdel="' + r.id + '">×</button></div>';
      }).join('') : '<p class="note">سجّل المقطع بصوتك، أو احفظ تلاوة القارئ أعلاه، ثم استمع إليه مكررا حتى تحفظه. التسجيلات تبقى في هذا الهاتف فقط وتعمل دون اتصال.</p>';
    }).catch(function () { $('hdRecs').innerHTML = '<p class="note">التخزين المحلي للتسجيلات غير متاح في هذا المتصفح.</p>'; });
  }
  var player = new Audio(), playLeft = 0, playN = 0, playUrl = null, playing = null;
  var RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
  function rate() { var r = +H.rate || 1; return RATES.indexOf(r) >= 0 ? r : 1; }
  function applyRate(a) { var r = rate(); try { a.defaultPlaybackRate = r; a.playbackRate = r; a.preservesPitch = true; a.webkitPreservesPitch = true; } catch (e) { } }
  function setRate(r) { H.rate = r; save(); applyRate(player); applyRate(qp); var c = $('hdRate'); if (c) c.querySelectorAll('[data-rate]').forEach(function (x) { x.classList.toggle('on', +x.getAttribute('data-rate') === r); }); }
  function rateChips() { return '<div class="chips hd-rate" id="hdRate">' + RATES.map(function (r) { return '<button class="chip' + (r === rate() ? ' on' : '') + '" data-rate="' + r + '">' + r + '×</button>'; }).join('') + '</div>'; }
  function stopPlay() { player.pause(); playLeft = 0; if (playUrl) { URL.revokeObjectURL(playUrl); playUrl = null; } if (playing) { playing.classList.remove('on'); playing = null; } edgeDot(); }
  player.addEventListener('ended', function () {
    if (curIt) { var so = st(curIt.id); so.l = (so.l || 0) + 1; addRep(curIt.id, 1); }
    if (playLeft === Infinity || --playLeft > 0) { if (curIt) renderCnt(); setTimeout(function () { if (playUrl) { applyRate(player); player.play(); } }, 800); }
    else { stopPlay(); if (curIt) renderCnt(); }
  });
  $('hrDock').addEventListener('click', function (e) {
    var p = e.target.closest('[data-rplay]');
    if (p) {
      var id = p.getAttribute('data-rplay');
      if (playing === p) { stopPlay(); return; }
      stopPlay();
      tx('readonly', function (st) { return st.get(id); }).then(function (r) {
        if (!r) return; playUrl = URL.createObjectURL(r.blob); player.src = playUrl;
        var n = +$('hdTimes').value; playLeft = n === 0 ? Infinity : n; playN = n;
        playing = p; p.classList.add('on'); edgeDot(); applyRate(player); renderCnt(); player.play().catch(function () { toast('تعذّر التشغيل', 'error'); stopPlay(); });
      });
      return;
    }
    var d = e.target.closest('[data-rdel]');
    if (d) { var rid = d.getAttribute('data-rdel'); MK.confirmBox('حذف هذا التسجيل؟', function () { stopPlay(); tx('readwrite', function (st) { st.delete(rid); }).then(listRecs); }, 'حذف'); }
  });

  /* ---------- récitateurs Warsh (everyayah.com) ----------
     al-Jazairi : fichiers numérotés selon le compte koufi -> table warsh2hafs.json (dérivée de quran-ws/qiraat-ayah-map, CC BY 4.0).
     Abdul-Basit : fichiers numérotés selon le compte de Warsh (vérifié : 2:285 et 56:99 présents, 2:286, 18:110 et 36:83 absents). */
  var QARI = {
    jz: { n: 'الجزائري', base: 'https://everyayah.com/data/warsh/warsh_yassin_al_jazaery_64kbps/', kufi: true },
    ab: { n: 'عبد الباسط', base: 'https://everyayah.com/data/warsh/warsh_Abdul_Basit_128kbps/', kufi: false }
  };
  var W2H = null;
  function mapP() { if (W2H) return Promise.resolve(W2H); return fetch('data/warsh2hafs.json').then(function (r) { return r.json(); }).then(function (j) { W2H = j; return j; }); }
  function pad(n) { return String(n).padStart(3, '0'); }
  function filesFor(q, s, a) { var hs = q.kufi ? ((W2H[s] && W2H[s][a]) || [a]) : [a]; return hs.map(function (h) { return q.base + pad(s) + pad(h) + '.mp3'; }); }
  var qp = new Audio(); qp.preload = 'auto';
  var Q = { on: false, all: false, list: [], i: 0, rep: 0, loops: 0, el: null };
  function markAya(k) {
    var b = $('hrBody'); b.querySelectorAll('.qon').forEach(function (x) { x.classList.remove('qon'); });
    if (!k) return;
    var els = b.querySelectorAll('.hz-aya[data-k="' + k + '"],.pa[data-k="' + k + '"]'); els.forEach(function (x) { x.classList.add('qon'); });
    if (els[0]) { var r = els[0].getBoundingClientRect(), br = b.getBoundingClientRect(); if (r.top < br.top + 40 || r.bottom > br.bottom - 40) els[0].scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  }
  function stopQari() { qp.pause(); Q.on = false; Q.all = false; markAya(null); edgeDot(); if (curIt && $('hdCnt')) setTimeout(renderCnt, 0); var b = $('hdQari'); if (b) b.innerHTML = '<svg class="ico"><use href="#i-play"/></svg> استمع للمقطع'; }
  function playReciter(ayat, el, all) {
    stopPlay(); stopQari();
    var q = QARI[H.qr || 'jz'];
    mapP().then(function () {
      var list = [], last = null;
      ayat.forEach(function (sa) { filesFor(q, sa[0], sa[1]).forEach(function (u) { if (u !== last) list.push({ u: u, k: sa[0] + ':' + sa[1] }); last = u; }); });
      var n = all ? (H.sr === undefined ? 1 : H.sr) : 1;
      Q = { on: true, all: !!all, list: list, i: 0, rep: 0, loops: n === 0 ? Infinity : n, n: n, el: el };
      if (all) $('hdQari').innerHTML = '<svg class="ico"><use href="#i-pause"/></svg> إيقاف';
      if (all) setTimeout(renderCnt, 0);
      qStep();
    }).catch(function () { toast('تعذّر تحميل جدول الآيات', 'error'); });
  }
  function qStep() {
    if (!Q.on) return;
    var it = Q.list[Q.i]; if (!it) return stopQari();
    markAya(it.k); qp.src = it.u; applyRate(qp); edgeDot();
    qp.play().catch(function () { toast('تعذّر التشغيل، تحقق من الاتصال', 'error'); stopQari(); });
  }
  /* حفظ تلاوة القارئ للمقطع ملفا واحدا في الهاتف (كل آية مكررة بعدد «تكرار كل آية») */
  function saveQari() {
    var q = QARI[H.qr || 'jz'], per = H.ar || 3, btn = $('hdQSave'), it = curIt;
    var ayat = rangeRows(it).map(function (a) { return [a[1], a[2]]; });
    btn.disabled = true; btn.textContent = 'جارٍ التنزيل…';
    mapP().then(function () {
      var groups = [], last = null;
      ayat.forEach(function (sa) { var g = []; filesFor(q, sa[0], sa[1]).forEach(function (u) { if (u !== last) g.push(u); last = u; }); if (g.length) groups.push(g); });
      var uniq = []; groups.forEach(function (g) { g.forEach(function (u) { if (uniq.indexOf(u) < 0) uniq.push(u); }); });
      var got = {}, done = 0, missing = 0;
      return Promise.all(uniq.map(function (u) {
        return fetch(u).then(function (r) { if (!r.ok) throw r.status; return r.blob(); }).then(function (b) { got[u] = b; }, function (e) { if (e === 404) missing++; else throw e; })
          .then(function () { done++; btn.textContent = 'جارٍ التنزيل… ' + done + '/' + uniq.length; });
      })).then(function () {
        var parts = [];
        groups.forEach(function (g) { for (var k = 0; k < per; k++) g.forEach(function (u) { if (got[u]) parts.push(got[u]); }); });
        if (!parts.length) throw 'empty';
        var blob = new Blob(parts, { type: 'audio/mpeg' });
        return new Promise(function (res) { var a = new Audio(), url = URL.createObjectURL(blob); a.preload = 'metadata'; a.onloadedmetadata = function () { res(isFinite(a.duration) ? Math.round(a.duration) : 0); URL.revokeObjectURL(url); }; a.onerror = function () { res(0); URL.revokeObjectURL(url); }; a.src = url; })
          .then(function (dur) {
            var r = { id: 'q' + Date.now().toString(36), item: it.id, at: Date.now(), dur: dur, blob: blob, label: 'تلاوة ' + q.n + ' · كل آية ' + per + '×' };
            return tx('readwrite', function (st) { st.put(r); });
          }).then(function () { toast(missing ? 'حُفظت التلاوة (تعذّر ' + missing + ' ملف)' : 'حُفظت تلاوة القارئ في هاتفك'); listRecs(); });
      });
    }).catch(function (e) {
      toast(e === 'empty' ? 'لا توجد ملفات لهذا المقطع بصوت هذا القارئ' : 'تعذّر تنزيل التلاوة؛ تحقق من الاتصال', 'error');
    }).then(function () { btn.disabled = false; btn.textContent = '⬇ احفظ تلاوة القارئ لهذا المقطع في هاتفي'; });
  }
  qp.addEventListener('ended', function () {
    if (!Q.on) return;
    var per = H.ar || 3, cur = Q.list[Q.i];
    if (Q.list[Q.i + 1] && Q.list[Q.i + 1].k === cur.k) { Q.i++; return setTimeout(qStep, 150); } /* verset en deux fichiers */
    if (++Q.rep < per) { while (Q.i > 0 && Q.list[Q.i - 1].k === cur.k) Q.i--; return setTimeout(qStep, 500); }
    Q.rep = 0; Q.i++;
    if (Q.i >= Q.list.length) { if (Q.all && curIt) { var so = st(curIt.id); so.l = (so.l || 0) + 1; addRep(curIt.id, 1); } if (--Q.loops > 0) { Q.i = 0; if (Q.all) renderCnt(); return setTimeout(qStep, 1200); } return stopQari(); }
    setTimeout(qStep, 350);
  });
  qp.addEventListener('error', function () {
    if (!Q.on) return;
    toast('هذه الآية غير متوفرة بصوت ' + QARI[H.qr || 'jz'].n + '، انتقل إلى ما بعدها', 'error');
    Q.rep = 0; Q.i++; if (Q.i >= Q.list.length) return stopQari(); setTimeout(qStep, 300);
  });

  function segUrls() {
    if (!curIt) return Promise.resolve(null);
    var qk = H.qr || 'jz', q = QARI[qk];
    return mapP().then(function () { var u = []; rangeRows(curIt).forEach(function (r) { filesFor(q, r[1], r[2]).forEach(function (x) { if (u.indexOf(x) < 0) u.push(x); }); }); return { urls: u, label: rangeText(curIt), qari: q.n, key: qk + ':' + rangeText(curIt) }; });
  }
  window.__HIFZ = { segUrls: segUrls, curItem: function () { return curIt; }, curLabel: function () { return curIt ? rangeText(curIt) : ''; }, render: render, openReader: openReader, openRange: openRange, ayaWords: ayaWords, rowOf: rowOf, cur: function () { return curIt ? rangeRows(curIt) : []; }, setHidden: function (v) { if (v !== hidden) $('hrHide').click(); }, isHidden: function () { return hidden; },
    tsView: function (on) { if (tsList === !!on) return Promise.resolve(); tsList = !!on; var r = paintView(); return r && r.then ? r : Promise.resolve(); },
    setFs: function (on) { setFs(!!on); }, isFs: function () { return $('hReader').classList.contains('fs'); } };
  if (document.body.getAttribute('data-tab') === 'hifz') render();
  window.__HIFZSET = { rate: rate, setRate: setRate, rates: RATES, fs: function () { return H.fs || 32; }, setFs: function (v) { H.fs = Math.max(20, Math.min(48, v)); save(); document.documentElement.style.setProperty('--hfs', H.fs + 'px'); return H.fs; } };
})();
