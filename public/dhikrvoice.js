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
    if (!other && TX && TX.has(it.p)) return; /* له بصمة بصوت المستخدم : هي التي تعدّ */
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
  function stop() { var c = C; C = null; if (TX) { TX = null; if (window.__QE) window.__QE.tap(null); } if (stopF) { try { stopF(); } catch (e) { } stopF = null; } clearTimeout(tm); if (wake) { try { wake.release(); } catch (e) { } wake = null; } if ($('dvChip')) $('dvChip').hidden = true; if (c && c.state) c.state(false); }
  function run(cfg) {
    var L = window.__LIVETS; if (L.isOn()) L.stop(true); stop(); C = cfg; C.pc = {}; used = -1; buf = []; seen = 0; sesId = 0; total = 0; alt = { k: null, n: 0, t: 0 }; onText.other = {}; onText.key = null; onPhon.k = 0; chain = { k: null, t: 0 };
    say('يشغّل الميكروفون…'); C.state(true); L.logStart('dhikr ' + letters(C.items()[0] ? C.items()[0].text : ''));
    var st = function (s, msg) { if (!C) return; if (s === 'on') { used = -1; say(); } else if (s === 'lost') say('انقطع الميكروفون… يعيد الاستماع', true); else { MK.toast(msg, 'error'); stop(); } };
    if (L.wantQ() && DT) { TX = tuned(); window.__QE.tap(TX.push); }
    stopF = L.wantQ() ? window.__QE.raw(onPhon, st) : L.dictate(onText, st);
    lock();
  }
  function lock() { try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { if (C) wake = w; else w.release(); }, function () { }); } catch (e) { } }

  /* ===== v2.37.0 — العدّ بصوت المستخدم نفسه (28/12/2026 23:08) : يتعلّم الذكر من خمس مرات، ثم يقارن الصوت بالصوت. انظر dhikrtrain.js ===== */
  var DT = window.__DT, TX = null, NT = 5;
  /* عدّادات بالبصمات المحفوظة : الجاري أولا، وغيره مما له بصمة لينتقل إليه إن تكرّر ثلاثا والجاري ساكت */
  function tuned(need) {
    var cn = {}, no = {}, lastHit = 0;
    function ctr(p) { if (cn[p]) return cn[p]; if (no[p]) return null; var M = DT.get(p); if (!M) { no[p] = 1; return null; } var c = cn[p] = new DT.Counter(M); c.onDip = function (d, th, md) { if (window.__LIVETS.log) window.__LIVETS.log('dip', p.slice(0, 6) + ' ' + d.toFixed(2) + '/' + th.toFixed(2) + ' m' + md.toFixed(1)); }; return c; }
    return { has: function (p) { return !!ctr(p); }, push: function (x) {
      if (!C) return; var ps = patterns(); if (!ps.length) return; var c = ctr(ps[0].p), n = 0, i, k = 0, now = Date.now(), rv = null;
      if (!c) { if (need) { need(ps[0]); return; } } else n = c.push(x);
      for (i = 1; i < ps.length && k < 3; i++) { if (ps[i].far && ps[i].p.length > 20) continue; var o = ctr(ps[i].p); if (!o) continue; k++; var m = o.push(x); if (m) { o.at = now; o.key = ps[i].key; o.add = (now - (o.t1 || 0) < 12000 ? o.add || 0 : 0) + m; o.t1 = now; } if (o.at && now - o.at < 900 && (!rv || o.fit() < rv.fit())) rv = o; }
      if (n && !(rv && rv.fit() < c.fit() - 0.18)) { lastHit = now; Object.keys(cn).forEach(function (q) { cn[q].add = 0; }); total += n; if (window.__LIVETS.log) window.__LIVETS.log('dv', '#' + n); C.count(n); if (C) say(); return; }
      if (rv && rv.add >= 3 && (n || now - lastHit > 3000)) { var a = rv.add; rv.add = 0; lastHit = now; C.change(rv.key); total += a; C.count(a); if (C) say(); }
    } };
  }
  /* v2.38.0 (29/12/2026 00:31 : «سبّحت 33 وحسب 7») — العدّ المتصل : الذكر المختار وحده، ثم «كم قلت؟» فيتعلّم من التصحيح */
  var ask = null, fixing = false, noSnd = false;
  function runT(cfg) {
    var L = window.__LIVETS; if (L.isOn()) L.stop(true); stop(); C = cfg; C.pc = {}; total = 0; noSnd = false; say('يشغّل الميكروفون…'); C.state(true); L.logStart('dhikr-voice');
    var cur = null; TX = { push: function (x) {
      if (!C) return; var it = C.items()[0]; if (!it) return; var p = letters(it.text);
      if (!cur || cur.p !== p) { var M = DT.get(p); if (!M) { var c = C; ask = null; stop(); MK.toast('هذا الذكر لم يتعلّمه التطبيق بصوتك بعد'); train(c); return; } cur = ask = { p: p, l: new DT.Loop(M), n: 0, cfg: C, text: it.text }; }
      var n = cur.l.push(x); if (n) { cur.n += n; total += n; C.count(n); if (C) say(); }
    } };
    stopF = DT.mic(TX.push, function (s, msg) { if (!C) return; if (s === 'on') say(); else if (s === 'lost') say('انقطع الميكروفون… يعيد الاستماع', true); else if (s === 'retry') say(msg, true); else if (s === 'silent') { say('لا يصل صوت من الميكروفون', true); if (!noSnd) { noSnd = true; MK.openModal('🎙 لا يصل صوت', '<p>' + msg + '</p>' + L.reportBtn()); } } else { MK.toast(msg, 'error'); stop(); } }); lock();
  }
  function trace(a, nr) { if (window.__LIVETS.log) window.__LIVETS.log('loop', 'said ' + (nr == null ? '?' : nr) + ' got ' + a.n + ' path ' + a.l.said + ' voiced ' + a.l.voiced + '/' + a.l.now + ' n' + Math.round(a.l.M.n) + ' lo' + a.l.M.lo.toFixed(2) + ' g' + a.l.gb + ' vf' + (a.l.M.vf == null ? '-' : a.l.M.vf.toFixed(2)) + ' bad' + (a.l.nbad || 0) + ' | ' + a.l.log.map(function (o) { return Math.round(o.s / 5) / 10 + '/' + o.n + ':' + o.d.toFixed(1) + 'v' + Math.round(o.vf * 9) + (o.bad ? 'b' : o.ok ? '' : 'x'); }).join(' ')); }
  function askCount() {
    var a = ask, ok = MK.LS.get('mk_dv_good') || '', L = window.__LIVETS; ask = null; if (!a || a.l.voiced < 100) return; trace(a); if (ok.split('|').filter(function (k) { return k === a.p; }).length >= 2) return;
    MK.openModal('🎙 كم قلت؟', '<p style="text-align:center">حسب التطبيق <b>' + a.n + '</b>. هل العدد صحيح؟</p><button class="btn primary" id="dcOk" style="width:100%">✓ نعم، صحيح</button><p style="margin:16px 0 6px">إن كان خطأ فاكتب ما قلته فعلا، ليصحّح العدد ويتعلّم من ذكرك نفسه:</p><div style="display:flex;gap:8px"><input id="dcN" type="number" inputmode="numeric" min="1" max="999" placeholder="مثلا 33" aria-label="العدد الذي قلته" style="flex:1;min-width:0;font-size:1.1em;text-align:center"><button class="btn primary" id="dcFix">صحّح وتعلّم</button></div><p class="note" id="dcS">إن لم تكن متأكدا من العدد فأغلق النافذة.</p>' + L.reportBtn());
    $('dcOk').onclick = function () { MK.LS.set('mk_dv_good', ok + '|' + a.p); MK.closeModal(); };
    $('dcFix').onclick = function () {
      var nr = Math.round(+$('dcN').value), S = $('dcS'), b = $('dcFix'); if (!(nr >= 1 && nr <= 999)) { S.textContent = 'اكتب العدد أولا.'; return; } b.disabled = true; $('dcOk').hidden = true; trace(a, nr); S.textContent = 'لحظة… يتعلّم من ذكرك';
      setTimeout(function () {
        var r = null, d = nr - a.n; if (nr >= 5 && nr <= 200 && !a.l.h0) try { r = DT.refit(a.l.M, a.l.H, nr); } catch (e) { L.log('refit', String(e)); }
        var good = r && r.e <= Math.max(1, nr * 0.1) && DT.save(a.p, r.M); L.log('refit', r ? r.n + '/' + nr + ' g' + r.g : 'none'); if (d > 0) { fixing = true; try { a.cfg.count(d); } finally { fixing = false; } } if (!$('dcS')) return;
        S.innerHTML = (good ? '<b>✓ تعلّم من ذكرك.</b> جرّب العدّ مرة أخرى.' : nr < 5 || nr > 200 || a.l.h0 ? 'صُحّح العدد. وللتعلّم يلزم ما بين 5 و200 مرة في جلسة لا تتجاوز خمس دقائق.' : 'لم يستطع مطابقة هذا العدد بما سمعه. أعد التعلّم من زرّ الخيارات بجانب «عدّ بالصوت»، أو انسخ التقرير أدناه.') + (d > 0 ? ' وأضيف ' + d + ' إلى العدّاد.' : d < 0 ? ' وأنقص الزائد (' + -d + ') بـ«↶ تراجع».' : ''); b.hidden = true; $('dcN').disabled = true;
      }, 80);
    };
  }
  function train(cfg) {
    var it = cfg.items()[0]; if (!it) return; var X = cfg.teach, p = X ? X.key : letters(it.text), again = !!DT.get(p), off = null, buf = [], n = 0, t0 = 0, fe = null, pk = 0;
    var end = function () { if (off) { off(); off = null; } clearInterval(w); }, w = setInterval(function () { if ($('modal').hidden || !$('dtGo')) end(); }, 300);
    MK.openModal('🎙 علّم التطبيق صوتك', (X ? '<p class="note" style="text-align:center">' + X.step + '</p>' : '') + '<p class="dt-txt">' + MK.esc(it.text) + '</p>' + (X ? '<p>المس «ابدأ»، ثم قلها <b>' + NT + ' مرات</b> كما تقولها في صلاتك، بصوتك ومدّك المعتادين. واسكت لحظة بين كل مرة وأخرى. ثم المس «انتهيت».</p><p class="note">ضع الهاتف حيث تضعه في الصلاة.</p>' : '<p>المس «ابدأ»، ثم قل هذا الذكر <b>' + NT + ' مرات</b> كما تذكر الله عادة، بالسرعة نفسها، ثم المس «انتهيت».</p>') + '<div class="dt-bar"><i id="dtB"></i></div><p class="note" id="dtS">مرة واحدة لكل ذكر. يُحفظ وصف رقمي للصوت في هاتفك وحده، ولا يُحفظ تسجيل ولا يُرسل شيء، ويعمل دون إنترنت.</p><button class="btn primary" id="dtGo" style="width:100%">▶ ابدأ</button>' +
      (again ? '<button class="btn ghost" id="dtUse" style="width:100%;margin-top:8px">' + (X ? 'أبقِ ما تعلّمه من قبل' : 'عُدّ بما تعلّمه من قبل') + '</button>' : '') + '<button class="btn ghost" id="dtQ"' + (X ? ' hidden' : '') + ' style="width:100%;margin-top:8px">بلا تعلّم: المحرّك القرآني (أقلّ دقة)</button>');
    var go = $('dtGo'), S = $('dtS');
    if ($('dtUse')) $('dtUse').onclick = function () { end(); if (X) { X.next(); return; } MK.LS.set('mk_dv_mode', 't'); MK.closeModal(); start(cfg); };
    $('dtQ').onclick = function () { end(); MK.LS.set('mk_dv_mode', 'q'); MK.closeModal(); startQ(cfg); };
    var idle = function (msg) { if (S) S.textContent = msg; go.disabled = false; go.textContent = '↻ أعد من الأول'; go.onclick = rec; $('dtB').style.width = '0'; };
    var rec = function () {
      window.__LIVETS.logStart(X ? 'learn ' + p : 'dhikr-learn'); buf = []; n = 0; pk = 0; fe = new DT.Feat(); go.disabled = true; go.textContent = 'يشغّل الميكروفون…'; $('dtQ').hidden = true; if ($('dtUse')) $('dtUse').hidden = true;
      if (off) off(); off = DT.mic(function (x) { buf.push(x); n += x.length; var f = fe.push(x), v = f.length ? f[f.length - 1][12] : 0; if ($('dtB')) $('dtB').style.width = Math.max(3, Math.min(100, v * 17)) + '%'; if (n > 16000 * 90) go.onclick(); }, function (s, msg) {
        if (s === 'on' && !t0) { t0 = 1; go.disabled = false; go.textContent = '✓ انتهيت (بعد ' + NT + ' مرات)'; S.textContent = 'أستمع الآن… ' + (X ? 'قلها ' : 'قل الذكر ') + NT + ' مرات.'; go.onclick = fin; } else if (s === 'retry' || s === 'silent') { S.innerHTML = msg.split('</p><p>').join('<br>'); if (s === 'silent' && !$('dtR')) { S.insertAdjacentHTML('afterend', '<div id="dtR">' + window.__LIVETS.reportBtn() + '</div>'); } } else if (s === 'err') { t0 = 0; end(); idle(msg); }
      });
    };
    var fin = function () {
      t0 = 0; if (off) { off(); off = null; } go.disabled = true; go.textContent = 'لحظة… يتعلّم'; var x = new Float32Array(n), a = 0; buf.forEach(function (b) { x.set(b, a); a += b.length; });
      setTimeout(function () {
        var r; try { r = X ? DT.learnP(x, NT) : DT.learn(x, NT); } catch (e) { r = { err: String(e) }; } if (window.__LIVETS.log) window.__LIVETS.log('learn', (r.err || r.M.th.toFixed(2) + ' got' + r.got + ' n' + Math.round(r.M.n) + ' lo' + r.M.lo.toFixed(1) + ' hi' + r.M.hi.toFixed(1)) + ' s' + (r.snr || 0).toFixed(1) + ' ' + Math.round(n / 1600) / 10 + 's');
        if (!$('dtGo')) return; if (r.err) { idle(X && r.got && r.got < 3 ? 'سمعتُ ' + (r.got === 1 ? 'مرة واحدة' : 'مرتين') + ' فقط. اسكت نحو ثانية بين كل مرة وأخرى، ثم أعد.' : r.err === 'short' ? 'لم يُسمع صوت كاف. قرّب الهاتف وارفع صوتك قليلا، ثم أعد.' : (r.snr || 9) < 2.6 ? 'المكان صاخب أو الصوت خافت، فلم تتميّز المرات الخمس. قرّب الهاتف ثم أعد.' : 'لم تتميّز المرات الخمس. قلها خمس مرات تماما، بلا كلام آخر، ثم أعد.'); return; }
        if (!DT.save(p, r.M)) { idle('تعذّر الحفظ: ذاكرة المتصفح ممتلئة.'); return; }
        if (!X) MK.LS.set('mk_dv_mode', 't'); S.innerHTML = (X && r.got !== NT ? '<b>✓ تعلّم من ' + r.got + ' مرات.</b>' : '<b>✓ تعرّف على المرات الخمس.</b>') + (r.snr < 2.6 ? ' الصوت خافت أو المكان صاخب؛ إن أخطأ العدّ فأعد التعلّم في مكان أهدأ.' : ''); go.disabled = false; go.textContent = X ? 'التالي ←' : '▶ ابدأ العدّ'; go.onclick = function () { end(); if (X) { X.next(); return; } MK.closeModal(); start(cfg); };
      }, 60);
    };
    go.onclick = rec;
  }
  /* v2.39.0 — «الله أكبر» و«آمين» لوضع الصلاة : تعلّم ثم تجربة قبل الصلاة */
  var PK = 'pray:takbir', PA = 'pray:amin', PN = 'pray:other', KN = { K: PK, A: PA, N: PN };
  function praySets() { return { K: DT.get(PK), A: DT.get(PA), N: DT.get(PN) }; }
  function prayHas() { var k = DT.keys(); return { K: k.indexOf(PK) >= 0, A: k.indexOf(PA) >= 0 }; }
  function prayTeach(done) {
    if (C) stop(); var one = function (txt, key, step, next) { train({ items: function () { return [{ text: txt }]; }, teach: { key: key, step: step, next: next } }); };
    one('اللَّهُ أَكْبَرُ', PK, '1 من 3', function () { one('آمِينَ', PA, '2 من 3', function () { prayFat(done); }); });
  }
  /* الخطوة الثالثة : يقرأ الفاتحة، فكل ما ظنّه التطبيق تكبيرا أو «آمين» يتعلّم أنه ليس كذلك */
  function prayFat(done) {
    var off = null, sp = null, n = 0, f = 0, w = setInterval(function () { if ($('modal').hidden || !$('pfGo')) end(); }, 300), end = function () { clearInterval(w); if (off) { off(); off = null; } }, next = function () { end(); prayTry(done); };
    MK.openModal('🎙 علّم التطبيق صوتك', '<p class="note" style="text-align:center">3 من 3</p><p class="dt-txt">سورة الفاتحة</p><p>المس «ابدأ»، ثم اقرأ الفاتحة كما في صلاتك، <b>دون تكبير ودون «آمين»</b>، ثم المس «انتهيت». فيتعلّم التطبيق الفرق بين قراءتك وبين اللفظين.</p><div class="dt-bar"><i id="pfB"></i></div><p class="note" id="pfS" aria-live="polite"></p><button class="btn primary" id="pfGo" style="width:100%">▶ ابدأ</button><button class="btn ghost" id="pfX" style="width:100%;margin-top:8px">تخطٍّ</button>');
    $('pfX').onclick = next;
    $('pfGo').onclick = function () {
      if (off) { if (n < 3) { $('pfS').textContent = 'لم أسمع القراءة بعد. اقرأ الفاتحة ثم المس «انتهيت».'; return; } next(); return; }
      window.__LIVETS.logStart('pray-fatiha'); $('pfGo').textContent = '✓ انتهيت'; $('pfS').textContent = 'يشغّل الميكروفون…';
      sp = new DT.Spot(praySets(), function (k, o) { logEar(k, o); n++; if (k) { var M = sp.teach('N'); if (M && DT.save(PN, M)) f++; } if ($('pfS')) $('pfS').textContent = 'سمعتُ ' + n + (n > 10 ? ' مقطعا' : ' مقاطع') + '، وصحّحتُ منها ' + f + '.'; });
      off = DT.mic(function (x) { sp.push(x); if ($('pfB')) $('pfB').style.width = Math.round(Math.max(3, sp.level() * 100)) + '%'; }, function (t, msg) { if (!$('pfS')) return; if (t === 'on') $('pfS').textContent = 'أستمع الآن… اقرأ الفاتحة.'; else if (t !== 'lost') { $('pfS').innerHTML = String(msg || '').split('</p><p>').join('<br>'); if (t === 'err') { off = null; $('pfGo').textContent = '▶ ابدأ'; } } });
    };
  }
  function prayTry(done) {
    var off = null, sp = null, cn = { K: 0, A: 0 }, w = setInterval(function () { if ($('modal').hidden || !$('ptGo')) end(); }, 300), end = function () { clearInterval(w); if (off) { off(); off = null; } };
    MK.openModal('🎙 جرّب قبل الصلاة', '<p>المس «ابدأ»، ثم قل «الله أكبر» و«آمين» كما في صلاتك، واقرأ آية أو آيتين. وإن أخطأتُ فصحّحني بلمسة، فأتعلّم.</p><div class="pt-row"><div><b id="ptK">0</b><span>الله أكبر</span></div><div><b id="ptA">0</b><span>آمين</span></div></div><div class="dt-bar"><i id="ptB"></i></div><p class="pt-say" id="ptS" aria-live="polite">بُعد الهاتف في التجربة كبُعده في الصلاة.</p><div class="pt-fix" id="ptF" hidden></div><button class="btn primary" id="ptGo" style="width:100%">▶ ابدأ</button><button class="btn ghost" id="ptX" style="width:100%;margin-top:8px">تمّ</button><button class="btn ghost" id="ptR" style="width:100%;margin-top:8px">↻ أعد التعلّم من الأول</button>' + window.__LIVETS.reportBtn());
    $('ptR').onclick = function () { end(); prayTeach(done); }; $('ptX').onclick = function () { end(); MK.closeModal(); if (done) setTimeout(done, 60); };
    var say = function (t) { if ($('ptS')) $('ptS').textContent = t; }, paint = function () { $('ptK').textContent = cn.K; $('ptA').textContent = cn.A; }, fix = function (l) { var F = $('ptF'); F.hidden = !l.length; F.innerHTML = l.map(function (x) { return '<button class="btn sm" data-f="' + x[0] + '">' + x[1] + '</button>'; }).join(''); }, was = null;
    $('ptF').onclick = function (e) {
      var x = e.target.closest('[data-f]'), k = x && x.getAttribute('data-f'); if (!k || !sp) return; var M = sp.teach(k); if (M) DT.save(KN[k], M); if (window.__LIVETS.log) window.__LIVETS.log('ear-fix', (was || '-') + '>' + k);
      if (was) cn[was] = Math.max(0, cn[was] - 1); if (k !== 'N') cn[k]++; paint(); fix([]); say('✓ تعلّمتُ. قلها مرة أخرى لنتأكد.');
    };
    $('ptGo').onclick = function () {
      if (off) { off(); off = null; $('ptGo').textContent = '▶ ابدأ'; say('توقّف الاستماع.'); $('ptB').style.width = '0'; fix([]); return; }
      window.__LIVETS.logStart('pray-try'); cn = { K: 0, A: 0 }; paint(); fix([]); $('ptGo').textContent = '■ أوقف'; say('يشغّل الميكروفون…');
      sp = new DT.Spot(praySets(), function (k, o) {
        logEar(k, o); if (!$('ptK')) return; was = k; if (k) { cn[k]++; paint(); say('سمعتُ: ' + (k === 'K' ? '«الله أكبر»' : '«آمين»')); fix([['N', '✗ لم أقلها'], k === 'K' ? ['A', 'بل «آمين»'] : ['K', 'بل «الله أكبر»']]); }
        else { say('سمعتُ لفظا آخر (آية أو غيرها). إن كان أحد اللفظين فالمسه:'); fix([['K', 'كان «الله أكبر»'], ['A', 'كان «آمين»']]); }
      });
      off = DT.mic(function (x) { sp.push(x); if ($('ptB')) $('ptB').style.width = Math.round(Math.max(3, sp.level() * 100)) + '%'; }, function (s, msg) { if (!$('ptS')) return; if (s === 'on') say('أستمع الآن…'); else if (s === 'lost') say('انقطع الميكروفون… يعيد الاستماع'); else { $('ptS').innerHTML = String(msg || '').split('</p><p>').join('<br>'); if (s === 'err') { off = null; $('ptGo').textContent = '▶ ابدأ'; } } });
    };
  }
  function logEar(k, o) { if (window.__LIVETS.log) window.__LIVETS.log('ear', (k || '-') + ' n' + o.n + ' v' + Math.round(o.vf * 9) + ' K' + (o.K ? o.K.toFixed(2) : '-') + ' A' + (o.A ? o.A.toFixed(2) : '-') + ' r' + o.r.toFixed(2) + ' s' + o.s.toFixed(2) + (o.g ? ' g' + o.g.toFixed(2) : '')); }
  window.__PV = { has: prayHas, teach: prayTeach, tryIt: prayTry, spot: function (f, strict) { var h = prayHas(); return h.K || h.A ? new DT.Spot(praySets(), function (k, o) { logEar(k, o); if (k) f(k, o); }, { strict: strict }) : null; } };
  function startQ(cfg) { var L = window.__LIVETS; if (!L || !L.supported()) { if (L) L.notAvail('svc'); return; } if (MK.LS.get('mk_dv_ok') !== '1') optionsQ(cfg); else L.ensure(function () { run(cfg); }); }
  function start(cfg) { if (cfg.light) runT(cfg); else startQ(cfg); }
  /* cfg : items() الجاري أولا ثم المرشّحون [{key,text}]، count(n)، change(key)، label()، state(on) */
  function options(cfg) { if (cfg.light && MK.LS.get('mk_dv_mode') !== 'q') train(cfg); else optionsQ(cfg); }
  function optionsQ(cfg) {
    var L = window.__LIVETS;
    MK.openModal('🎙 العدّ بالصوت', '<p>اذكر الله بصوت مسموع، فتُحسب كل مرة تقول فيها الذكر كاملا، دون لمس. ويبقى اللمس يعمل معه.</p><ul class="ab-list"><li>إن انتقلت إلى ذكر آخر من القائمة وقلته مرتين، انتقل العدّ إليه وحده.</li><li>إن زاد العدد أو نقص فصحّحه بـ«↶ تراجع» أو باللمس.</li></ul>' + '<button class="btn ghost" id="dvT" style="width:100%;margin-bottom:10px">🎙 علّم التطبيق صوتك: عدّ أدقّ</button>' + L.engHTML() + '<button class="btn primary" id="dvGo" style="width:100%;margin-top:10px">▶ ابدأ</button>' + (MK.LS.get('mk_dv_ok') === '1' ? '<p class="note" style="margin-top:12px">إن أخطأ العدّ فانسخ التقرير بعد التجربة مباشرة.</p>' + L.reportBtn() : ''));
    $('dvT').onclick = function () { MK.closeModal(); setTimeout(function () { train(cfg); }, 60); };
    $('dvGo').onclick = function () { MK.LS.set('mk_dv_ok', '1'); if (!L.wantQ()) L.setConsent(); MK.closeModal(); L.ensure(function () { run(cfg); }); };
  }
  function toggle(cfg) {
    if (C) { stop(); askCount(); return; }
    if (cfg.light && DT && MK.LS.get('mk_dv_mode') !== 'q') { var it = cfg.items()[0]; if (it && DT.get(letters(it.text))) runT(cfg); else train(cfg); return; }
    startQ(cfg);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden && C) stop(); });
  window.__DV = { toggle: toggle, train: train, options: options, stop: stop, isOn: function () { return !!C || fixing; }, _t: { letters: letters, first: first, countIn: countIn, phon: phon } };
})();
