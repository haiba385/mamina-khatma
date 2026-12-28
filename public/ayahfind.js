/* MAMINA-Khatma — معرفة الآية من التلاوة (v2.35.0، بطلب Pr Ahmed 28/12/2026)
   خدمة الصوت عامة لا قرآنية : تكتب كلمات قريبة في اللفظ لا مطابقة. لذلك لا يُبحث بالكلمات، بل بهيكل الحروف متصلا دون مسافات :
   كل ثلاثة أحرف متتالية «تصوّت» لموضعها في المصحف، ثم تُقاس أفضل المواضع بمسافة التحرير. فتُعرف الآية ولو أخطأت الخدمة في كلمات منها. */
(function () {
  var MK = window.__MK; if (!MK) return;
  var esc = MK.esc, $ = function (id) { return document.getElementById(id); };
  var IX = null, P = null;
  function nz(w) { return window.__LIVETS._dbg.nz(w); }
  function build(rows) {
    var txt = [], ws = [], wa = [], wi = [], len = 0; /* لكل كلمة : بداية حروفها، ورقم آيتها، وترتيبها فيها */
    rows.forEach(function (r, a) {
      String(r[3]).replace(/[\u0660-\u0669\u06F0-\u06F9\d]/g, '').split(/[\s\u00a0]+/).forEach(function (w, i) { var s = w && nz(w); if (!s) return; ws.push(len); wa.push(a); wi.push(i); txt.push(s); len += s.length; });
    });
    var t = txt.join(''), G = new Map(), i, g, l;
    for (i = 0; i + 3 <= t.length; i++) { g = t.substr(i, 3); l = G.get(g); if (l) l.push(i); else G.set(g, [i]); }
    return { rows: rows, t: t, G: G, ws: ws, wa: wa, wi: wi };
  }
  function ready() { if (IX) return Promise.resolve(IX); if (!P) P = MK.loadAll().then(function (r) { IX = build(r); return IX; }).catch(function (e) { P = null; throw e; }); return P; }
  function wordAt(pos) { var lo = 0, hi = IX.ws.length - 1, m; while (lo < hi) { m = (lo + hi + 1) >> 1; if (IX.ws[m] <= pos) lo = m; else hi = m - 1; } return lo; }
  /* مطابقة q داخل نافذة من المصحف ببداية ونهاية حرّتين : { d, b, e } */
  function fit(q, b0, e0) {
    b0 = Math.max(0, b0); e0 = Math.min(IX.t.length, e0); var T = IX.t.slice(b0, e0), n = T.length, m = q.length, p = new Int32Array(n + 1), s = new Int32Array(n + 1), c, cs, i, j, x;
    for (j = 0; j <= n; j++) s[j] = j;
    for (i = 1; i <= m; i++) { c = new Int32Array(n + 1); cs = new Int32Array(n + 1); c[0] = i; for (j = 1; j <= n; j++) { var v = p[j - 1] + (q[i - 1] === T[j - 1] ? 0 : 1), o = s[j - 1]; if ((x = p[j] + 1) < v) { v = x; o = s[j]; } if ((x = c[j - 1] + 1) < v) { v = x; o = cs[j - 1]; } c[j] = v; cs[j] = o; } p = c; s = cs; }
    var best = 0; for (j = 1; j <= n; j++) if (p[j] < p[best]) best = j;
    return { d: p[best], b: b0 + s[best], e: b0 + best };
  }
  /* find(كلمات أو نص) : أفضل المواضع مرتّبة، ولكلٍّ التشابه وآيته الأولى وآخر كلمة */
  function find(heard, max) {
    if (!IX) return []; var w = Array.isArray(heard) ? heard : window.__LIVETS.tokens(heard), q = w.join(''); if (q.length > 60) q = q.slice(-60);
    var m = q.length; if (m < 9) return [];
    var votes = new Map(), i, l, j, BIN = 8;
    for (i = 0; i + 3 <= m; i++) { l = IX.G.get(q.substr(i, 3)); if (!l) continue; var wt = 1 / Math.log(8 + l.length); for (j = 0; j < l.length; j++) { var b = (l[j] - i) >> 3; votes.set(b, (votes.get(b) || 0) + wt); } }
    var arr = []; votes.forEach(function (v, b) { var s = v + (votes.get(b + 1) || 0) + (votes.get(b - 1) || 0) * 0.5; arr.push([s, b]); });
    arr.sort(function (a, b) { return b[0] - a[0]; });
    var out = [], seen = [];
    for (i = 0; i < arr.length && seen.length < 14; i++) {
      var b0 = arr[i][1] * BIN; if (seen.some(function (x) { return Math.abs(x - b0) < 40; })) continue; seen.push(b0);
      var f = fit(q, b0 - 16, b0 + m + 28), sim = 1 - f.d / m; if (sim < 0.4) continue;
      var w0 = wordAt(Math.min(IX.t.length - 1, f.b + 1)), w1 = wordAt(Math.max(0, f.e - 1)), r = IX.rows[IX.wa[w0]], r1 = IX.rows[IX.wa[w1]];
      out.push({ sim: sim, k: r[1] + ':' + r[2], p: r[0], s: r[1], a: r[2], row: r, w0: w0, w1: w1, endK: r1[1] + ':' + r1[2], endI: IX.wi[w1], endP: r1[0], len: m });
    }
    out.sort(function (a, b) { return b.sim - a.sim; }); return out.slice(0, max || 6);
  }
  /* الحكم : موضع واحد واضح، أو مواضع متشابهة (آية مكرّرة)، أو لا شيء. كلما قصر المسموع اشتُدّ في الشرط */
  function judge(R) {
    if (!R.length) return { state: 'none' };
    var a = R[0], need = a.len >= 36 ? 0.55 : a.len >= 26 ? 0.62 : a.len >= 18 ? 0.7 : a.len >= 13 ? 0.8 : 0.92;
    /* أو متقدّم بوضوح على أقرب منافس، وإن كثرت أخطاء السمع */
    var gap = a.sim - (R[1] ? R[1].sim : 0.4);
    if (a.sim < need) return a.len >= 16 && gap >= (a.len >= 26 ? 0.1 : a.len >= 20 ? 0.13 : 0.17) ? { state: 'one', best: a } : { state: 'none', best: a };
    var same = R.filter(function (x) { return a.sim - x.sim < (a.len >= 26 ? 0.08 : 0.1); });
    return same.length === 1 ? { state: 'one', best: a } : { state: 'many', best: a, list: same };
  }
  function label(x) { var S = MK.S.meta; return 'سورة ' + String(S ? S.suras[x.s] : x.s).trim() + ' · الآية ' + x.a; }

  /* ===== «اتلُ آية» : نافذة تستمع ثم تنتقل ===== */
  var stopD = null;
  function sheet() {
    var L = window.__LIVETS; if (!L || !L.supported()) { if (L) L.notAvail('svc'); return; }
    if (L.isOn()) L.stop(true);
    if (L.wantQ() && !window.__QE.ready()) { L.ensure(sheet); return; }
    /* v2.36.1 — لا تبدأ خدمة الهاتف قبل الموافقة */
    if (!L.wantQ() && !L.consented()) {
      MK.openModal('🎙 اتلُ آية ليُنتقل إليها', '<p>اتلُ آية من أي موضع، فينتقل إليها المصحف.</p><p class="note"><b>الخصوصية (خدمة الهاتف):</b> تحتاج إلى الإنترنت، ويُرسَل صوتك إلى Apple أو Google لتحويله إلى نص. لا يحفظ التطبيق الصوت.</p>' + L.engHTML() + '<button class="btn primary" id="afGo" style="width:100%">▶ ابدأ (موافق)</button>');
      $('afGo').onclick = function () { if (!L.wantQ()) L.setConsent(); sheet(); }; return;
    }
    MK.openModal('🎙 اتلُ آية ليُنتقل إليها',
      '<div class="af"><div class="af-mic" id="afMic"><svg class="ico"><use href="#i-mic"/></svg></div><p class="af-st" id="afSt">يشغّل الميكروفون…</p><p class="af-hd" id="afHd"></p><div id="afRes"></div></div>' +
      '<p class="note">اتلُ آية من أي موضع بصوت واضح؛ تكفي أربع كلمات أو خمس في الغالب. وإن تكرّرت الآية في المصحف ظهرت مواضعها لتختار.</p>' + L.engHTML());
    var done = false, end = function () { done = true; if (stopD) stopD(); stopD = null; };
    if (stopD) stopD();
    function go(x) { end(); MK.closeModal(); MK.goAya(x.k, x.p); MK.toast(label(x)); }
    function list(xs, t) { if (!$('afRes')) return; $('afRes').innerHTML = '<p class="note">' + t + '</p>' + xs.map(function (x, i) { return '<button class="qs-r" data-af="' + i + '"><b>' + esc(label(x)) + ' · ص ' + x.p + '</b><span class="qs-t">' + esc(String(x.row[3]).slice(0, 110)) + '</span></button>'; }).join(''); $('afRes').querySelectorAll('[data-af]').forEach(function (b) { b.onclick = function () { go(xs[+b.getAttribute('data-af')]); }; }); }
    ready().catch(function () { if ($('afSt')) $('afSt').textContent = 'تعذّر تحميل نص المصحف. تحقّق من الاتصال.'; });
    stopD = L.dictate(function (text, settled) {
      if (done) return; if (!$('afSt') || $('modal').hidden) { end(); return; }
      $('afHd').textContent = text.trim().split(/\s+/).slice(-12).join(' ');
      var R = find(text), J = judge(R);
      if (J.state === 'one') { $('afSt').textContent = '✓ ' + label(J.best); $('afMic').classList.add('ok'); done = true; setTimeout(function () { if (!$('modal').hidden) go(J.best); else end(); }, 450); }
      else if (J.state === 'many') { $('afSt').textContent = 'وردت في أكثر من موضع؛ أكمل التلاوة أو اختر:'; list(J.list, ''); }
      else { $('afSt').textContent = 'أكمل التلاوة…'; if (settled && R.length && R[0].sim >= 0.5) list(R.slice(0, 3), 'لعلها:'); }
    }, function (st, msg) { if ($('modal').hidden || !$('afSt')) { end(); return; } if (done) return; if (st === 'on') { $('afSt').textContent = 'أستمع… اتلُ الآية'; $('afMic').classList.add('on'); } else if (st === 'lost') { $('afSt').textContent = 'انقطع الميكروفون… يعيد الاستماع'; $('afMic').classList.remove('on'); } else if (st === 'err') { $('afSt').textContent = msg; $('afMic').classList.remove('on'); } });
    var ob = new MutationObserver(function () { if ($('modal').hidden || !$('afSt')) { ob.disconnect(); if (!done) end(); } }); ob.observe($('modal'), { attributes: true, attributeFilter: ['hidden'] });
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden && stopD) { stopD(); stopD = null; if ($('afSt') && !$('modal').hidden) MK.closeModal(); } });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-recfind]')) sheet(); });
  window.__FIND = { ready: ready, find: find, judge: judge, label: label, sheet: sheet };
})();
