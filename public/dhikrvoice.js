/* MAMINA-Khatma — عدّ الأذكار بالصوت (v2.36.0، بطلب Pr Ahmed 28/12/2026) : في المسبحة وفي بطاقات الأذكار.
   كل مرة يُقال فيها الذكر تُحسب عدّة. يُقارَن هيكل الحروف المسموعة بهيكل الذكر، بتسامح مع الحروف المتقاربة، فلا يلزم أن تُكتب الكلمات صحيحة.
   مع المحرّك القرآني : الحروف من الأصوات نفسها داخل الهاتف. ومع خدمة الهاتف : من النص الذي تكتبه. */
(function () {
  var MK = window.__MK; if (!MK) return;
  var $ = function (id) { return document.getElementById(id); };
  var C = null, stopF = null, wake = null, used = -1, buf = [], lastNew = 0, seen = 0, sesId = 0, alt = { k: null, n: 0, t: 0 }, tm = null, total = 0, chain = { k: null, t: 0 };
  var SUN = 'تثدذرزسشصضطظلن', NEAR = { 'س': 'صث', 'ص': 'س', 'ث': 'س', 'ت': 'طد', 'ط': 'ت', 'د': 'ضت', 'ض': 'دظ', 'ذ': 'زظد', 'ز': 'ذظ', 'ظ': 'ضذز', 'ه': 'ح', 'ح': 'هع', 'ك': 'ق', 'ق': 'كغ', 'ع': 'حء', 'غ': 'قخ', 'خ': 'غ', 'ن': 'م', 'م': 'ن' };
  function wt(c) { return c === 'ء' ? 0.35 : c === 'و' || c === 'ي' ? 0.5 : 1; }
  function sub(a, b) { return a === b ? 0 : (NEAR[a] || '').indexOf(b) >= 0 ? 0.45 : Math.max(0.7, Math.max(wt(a), wt(b))); }
  function squeeze(s) { return s.replace(/(.)\1+/g, '$1'); }
  /* هيكل النص : الحروف الساكنة كما تُنطق (دون حروف المدّ، ولا ألف الوصل، ولا لام الشمسية) */
  function letters(text) {
    var t = String(text).replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/[\uFD3E\uFD3F{}«»"0-9\u0660-\u0669]/g, ' ').normalize('NFC'), voc = /[\u064B-\u0652]/.test(t), o = '';
    t.split(/[^\u0621-\u0652\u0670\u0671]+/).forEach(function (w) {
      if (!w) return; w = w.replace(/\u0640/g, ''); var L = [];
      for (var i = 0; i < w.length; i++) { var c = w[i]; if (/[\u064B-\u0652\u0670]/.test(c)) { if (L.length) L[L.length - 1].h += c; } else L.push({ c: c, h: '' }); }
      var st = 0; if (L.length > 2 && /[اٱ]/.test(L[0].c) && L[1].c === 'ل') st = L[2].c !== 'ل' && SUN.indexOf(L[2].c) >= 0 && (/\u0651/.test(L[2].h) || !voc) ? 2 : 1;
      for (i = st; i < L.length; i++) {
        c = L[i].c; var h = L[i].h, p = i ? L[i - 1].h : '';
        if (/[أإؤئء]/.test(c)) { o += 'ء'; continue; } if (c === 'آ') { o += 'ء'; continue; } if (/[اٱى]/.test(c)) continue;
        if (c === 'و' && !h && (/\u064F/.test(p) || !voc)) { if (!voc && i === 0) o += 'و'; continue; } if (c === 'ي' && !h && (/\u0650/.test(p) || !voc)) { if (!voc && i === 0) o += 'ي'; continue; }
        o += c === 'ة' ? 'ت' : c; if (/[\u064B-\u064D]/.test(h) && i < L.length - 1) o += 'ن';
      }
    });
    return squeeze(o);
  }
  /* أصوات المحرّك القرآني ← حروف */
  var FOLD = { 'ɫ': 'ل', 'ʀ': 'ر', 'ŋ': 'ن', 'ɱ': 'م', 'Q': 'ق', 'T': 'ط', 'B': 'ب', 'J': 'ج', 'D': 'د' }, VOW = 'aiuāīū§';
  function phon(list) { var o = []; list.forEach(function (x) { if (VOW.indexOf(x.p) >= 0) return; var f = FOLD[x.p] || x.p; if (o.length && o[o.length - 1].f === f) { o[o.length - 1].e = x.end; return; } o.push({ f: f, e: x.end }); }); return o; }
  function limit(P) { return Math.max(0.9, P.length * (P.length > 30 ? 0.36 : P.length > 12 ? 0.3 : 0.22)); }
  /* v2.36.3 — آخر الذكر يخفت عند الوقف : الحرف الأخير أخفّ وزنا، وكذلك «كبر» في «الله أكبر» */
  function pw(P, i) { var m = P.length; return m > 3 && i >= m - 2 && P.slice(-3) === 'كبر' ? 0.5 : m > 3 && i === m - 1 ? wt(P[i]) * 0.7 : wt(P[i]); }
  /* أول مرة يرد فيها الذكر P داخل S (بداية حرّة) : نهايته، أو -1، ونسبة الخطأ في first.r.
     open : 1 = قد يأتي المزيد الآن، فلا يُحكم على ما ينتهي في آخر المسموع إلا إن طابق جيدا؛ 0.5 = سكتة قصيرة.
     fac : تسامح أوسع للذكر الجاري. anc : البداية في أول المسموع (تكرار متصل) */
  function first(P, S, open, fac, anc) {
    var m = P.length, n = S.length, lim = limit(P) * (fac || 1), p = [], c, i, j; first.r = 9; if (!m || !n) return -1; for (j = 0; j <= n; j++) p[j] = anc && j > 2 ? 1e9 : 0;
    for (i = 1; i <= m; i++) { var w = pw(P, i - 1); c = [p[0] + w]; for (j = 1; j <= n; j++) c[j] = Math.min(p[j] + w, c[j - 1] + wt(S[j - 1]), p[j - 1] + Math.min(1, sub(P[i - 1], S[j - 1])) * Math.min(1, w / wt(P[i - 1]))); p = c; }
    for (j = 1; j <= n; j++) if (p[j] <= lim) {
      var b = j; for (i = j + 1; i <= Math.min(n, j + Math.max(2, Math.ceil(m * 0.3))); i++) if (p[i] < p[b] - 1e-9) b = i;
      if (open && b === n && p[b] > (open === 0.5 ? limit(P) * 0.8 : limit(P) * 0.34)) return -1; first.r = p[b] / limit(P); return b;
    }
    return -1;
  }
  /* v2.36.1 — هل المسموع من موضع k إلى آخره بداية صحيحة للذكر الجاري P؟ فإن كان كذلك فـ«سبحان الله» جزء من «سبحان الله وبحمده…» لا ذكر آخر.
     يعيد طول ما بلغه القارئ من P، أو 0 */
  function reach(P, S) {
    var n = S.length, m = Math.min(P.length, Math.ceil(n * 1.4) + 1), p = [], c, i, j, b = 1e9, at = 0; for (j = 0; j <= n; j++) p[j] = j ? p[j - 1] + wt(S[j - 1]) : 0;
    for (i = 1; i <= m; i++) { c = [p[0] + wt(P[i - 1])]; for (j = 1; j <= n; j++) c[j] = Math.min(p[j] + wt(P[i - 1]), c[j - 1] + wt(S[j - 1]), p[j - 1] + sub(P[i - 1], S[j - 1])); p = c; if (p[n] < b) { b = p[n]; at = i; } }
    return b <= Math.max(0.9, n * 0.14) ? at : 0;
  }
  function within(P, S, len, e) { for (var k = 0; k <= Math.max(0, e - Math.ceil(len * 0.6)); k++) { var a = reach(P, S.slice(k)); if (a) return a; } return 0; }
  function countIn(P, S) { var k = 0, e, s = S; while ((e = first(P, s, false)) > 0) { k++; s = s.slice(e); } return k; }

  function hit(it, other) {
    if (window.__LIVETS.log) window.__LIVETS.log('dv', (other ? '~' : '+') + it.p.slice(0, 14));
    if (!other) { alt.n = 0; total++; C.count(1); return; }
    /* ذكر آخر من القائمة : ينتقل إليه إن قيل مرتين متتاليتين (أو مرة إن كان طويلا) */
    if (alt.k !== it.key || Date.now() - alt.t > 15000) alt = { k: it.key, n: 0, t: 0 }; alt.n++; alt.t = Date.now();
    if (alt.n >= (it.p.length >= (it.far ? 20 : 12) ? 1 : 2)) { var n = alt.n; alt = { k: null, n: 0, t: 0 }; C.change(it.key); total += n; C.count(n); }
  }
  function patterns() { var a = C.items(); return a.map(function (x) { if (!C.pc[x.key] || C.pc[x.key].t !== x.text) C.pc[x.key] = { t: x.text, p: letters(x.text) }; return { key: x.key, p: C.pc[x.key].p, far: !!x.far }; }).filter(function (x) { return x.p.length > 1; }); }
  /* بحث في المسموع غير المحسوب : الذكر الجاري أولا، ثم غيره.
     v2.36.3 — الجاري أوسع تسامحا، وأوسع منه إن كان تكرارا متصلا بعد عدّة محسوبة؛ وإن طابق ذكر آخر مطابقة أحسن بكثير فهو له */
  function scan(S, open, cut) {
    for (var g = 0; g < 12; g++) {
      var ps = patterns(); if (!ps.length || !S.length) return S; var P0 = ps[0].p, e = first(P0, S, open, P0.length <= 12 && P0.replace(/[لهءوي]/g, '').length > 3 ? 1.35 : 1.1), r0 = first.r, it = ps[0], other = false;
      if (e < 0 && chain.k === it.key && Date.now() - chain.t < 5000) { e = first(P0, S, open, P0.length <= 12 ? 1.8 : 1.4, true); r0 = first.r; }
      for (var i = 1; i < ps.length && (e < 0 || r0 > 0.6); i++) {
        if (ps[i].p.length < 5 || (ps[i].far && (open || e > 0))) continue; var e2 = first(ps[i].p, S, open), r2 = first.r; if (ps[i].far && r2 > 0.5) continue; if (e2 < 0 || (e < 0 && r2 > (open ? 0.3 : 0.6)) || (e > 0 && !(r2 < 0.3 && r2 < r0 - 0.4 && e2 <= e + 3))) continue;
        /* ذكر قصير هو جزء من الجاري («سبحان الله» من «سبحان الله وبحمده») : لا ينتقل إليه إلا إن تكرّر وحده متصلا */
        if (first(ps[i].p, P0, 0) > 0 && !(first(ps[i].p, S.slice(e2), 0, 1, true) > 0)) { if (e > 0) continue; return S; }
        var w = within(P0, S, ps[i].p.length, e2); if (w && e > 0) continue; if (w && (w > ps[i].p.length + 2 || Date.now() - lastNew < 4000)) return S;
        e = e2; r0 = r2; it = ps[i]; other = true; if (r2 < 0.3) break;
      }
      if (e < 0) return S; cut(e); S = S.slice(e); hit(it, other); if (!C) return ''; chain = { k: patterns()[0] ? patterns()[0].key : null, t: Date.now() };
    }
    return S;
  }
  function onPhon(list) {
    if (!C) return; var L = list.filter(function (x) { return x.start > used; }), o = phon(L), k = L.length ? L[L.length - 1].end : 0; if (k !== onPhon.k) { onPhon.k = k; lastNew = Date.now(); }
    if (!o.length) return; var S = o.map(function (x) { return x.f; }).join('');
    var q = Date.now() - lastNew; scan(S, q < 320 ? 1 : q < 900 ? 0.5 : 0, function (e) { used = o[e - 1].e; o = o.slice(e); });
    if (C) say();
  }
  function onText(text, settled, cur, id) {
    if (!C) return; if (id !== sesId) { sesId = id; seen = 0; onText.other = {}; }
    /* الخدمة لا تكتب الهمزات بانتظام : تُحذف من الجانبين */
    var nh = function (x) { return squeeze(x.replace(/ء/g, '')); }, S = nh(letters(cur)), ps = patterns().filter(function (x) { return !x.far; }).map(function (x) { return { key: x.key, p: nh(x.p) }; }); if (!ps.length) return; var k = countIn(ps[0].p, S), base = onText.key === ps[0].key ? seen : 0; if (onText.key !== ps[0].key) { onText.key = ps[0].key; if (onText.sw === id) base = k; }
    if (k > base) { for (var i = base; i < k; i++) hit(ps[0], false); }
    else if (!k) for (var j = 1; j < ps.length; j++) { if (ps[j].p.length < 5) continue; if (reach(ps[0].p, S.slice(-ps[0].p.length))) break; var q = countIn(ps[j].p, S), was = (onText.other || {})[ps[j].key] || 0; if (q > was) { onText.other[ps[j].key] = q; for (i = was; i < q; i++) { hit(ps[j], true); if (!C) return; } if (patterns()[0].key === ps[j].key) { onText.key = ps[j].key; k = q; } break; } }
    seen = Math.max(k, base); say();
  }
  function say(t, bad) {
    var c = $('dvChip'); if (!C) { if (c) c.hidden = true; return; } if (!c) { c = document.createElement('div'); c.id = 'dvChip'; c.className = 'lt-chip dv-chip'; document.body.appendChild(c); }
    c.hidden = false; c.classList.toggle('bad', !!bad); c.textContent = t || ('🎙 أسمعك: ' + C.label() + (total ? ' — حُسب ' + total : ''));
  }
  function stop() { var c = C; C = null; if (stopF) { try { stopF(); } catch (e) { } stopF = null; } clearTimeout(tm); if (wake) { try { wake.release(); } catch (e) { } wake = null; } if ($('dvChip')) $('dvChip').hidden = true; if (c && c.state) c.state(false); }
  function run(cfg) {
    var L = window.__LIVETS; if (L.isOn()) L.stop(true); stop(); C = cfg; C.pc = {}; used = -1; buf = []; seen = 0; sesId = 0; total = 0; alt = { k: null, n: 0, t: 0 }; onText.other = {}; onText.key = null; onPhon.k = 0; chain = { k: null, t: 0 };
    say('يشغّل الميكروفون…'); C.state(true); L.logStart('dhikr ' + letters(C.items()[0] ? C.items()[0].text : ''));
    var st = function (s, msg) { if (!C) return; if (s === 'on') { used = -1; say(); } else if (s === 'lost') say('انقطع الميكروفون… يعيد الاستماع', true); else { MK.toast(msg, 'error'); stop(); } };
    stopF = L.wantQ() ? window.__QE.raw(onPhon, st) : L.dictate(onText, st);
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { if (C) wake = w; else w.release(); }, function () { }); } catch (e) { }
  }
  /* cfg : items() الجاري أولا ثم المرشّحون [{key,text}]، count(n)، change(key)، label()، state(on) */
  function options(cfg) {
    var L = window.__LIVETS;
    MK.openModal('🎙 العدّ بالصوت', '<p>اذكر الله بصوت مسموع، فتُحسب كل مرة تقول فيها الذكر كاملا، دون لمس. ويبقى اللمس يعمل معه.</p><ul class="ab-list"><li>إن انتقلت إلى ذكر آخر من القائمة وقلته مرتين، انتقل العدّ إليه وحده.</li><li>إن زاد العدد أو نقص فصحّحه بـ«↶ تراجع» أو باللمس.</li></ul>' + L.engHTML() + '<button class="btn primary" id="dvGo" style="width:100%;margin-top:10px">▶ ابدأ</button>' + (MK.LS.get('mk_dv_ok') === '1' ? '<p class="note" style="margin-top:12px">إن أخطأ العدّ فانسخ التقرير بعد التجربة مباشرة.</p>' + L.reportBtn() : ''));
    $('dvGo').onclick = function () { MK.LS.set('mk_dv_ok', '1'); if (!L.wantQ()) L.setConsent(); MK.closeModal(); L.ensure(function () { run(cfg); }); };
  }
  function toggle(cfg) {
    if (C) { stop(); return; } var L = window.__LIVETS; if (!L || !L.supported()) { if (L) L.notAvail('svc'); return; }
    if (MK.LS.get('mk_dv_ok') !== '1') options(cfg); else L.ensure(function () { run(cfg); });
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden && C) stop(); });
  window.__DV = { toggle: toggle, options: options, stop: stop, isOn: function () { return !!C; }, _t: { letters: letters, first: first, countIn: countIn, phon: phon } };
})();
