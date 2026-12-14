/* MAMINA-Khatma — محرّك صفحات المصحف المطبوع (15 سطرا) — v2.19.0
   مشترك بين القارئ والحفظ. بيانات مجمع الملك فهد (warshData_v10) تعطي لكل آية سطر بدايتها وسطر نهايتها ؛
   فتوضع أول كلمة وآخر كلمة من كل آية في سطرهما بالضبط، ويُقدَّر الانكسار داخل الأسطر بعروض الكلمات
   (برمجة ديناميكية). الأسطر الخالية : اسم السورة والبسملة. الآية الممتدة على صفحتين تُرتَّب صفحتاها معا. */
(function () {
  'use strict';
  var byPage = {}, allRows = null, EXACT = null, exactP = null;
  /* v2.20.0 — مواضع بداية الأسطر كلمةً كلمة (Quran.ws quran-text، CC BY 4.0، من ملف مجمع الملك فهد UthmanicWarsh 3.0) :
     لكل صفحة قائمة [رقم الآية في الترتيب العام، رقم الكلمة في الآية] لأول كلمة في كل سطر نصّي */
  function loadExact() {
    if (!exactP) exactP = fetch('/data/warsh-lines.json').then(function (r) { return r.json(); }).then(function (j) { if (Array.isArray(j) && j.length === 604) EXACT = j; }).catch(function () { });
    return exactP;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ayaWords(a) {
    var t = String(a[3]).replace(/\u00a0/g, ' ').trim(), m = t.match(/^([\s\S]*?)\s*([\u0660-\u0669]+)$/);
    var toks = (m ? m[1] : t).split(/\s+/).filter(Boolean);
    return { toks: toks, num: m ? m[2] : '' };
  }
  function setRows(rows) { byPage = {}; allRows = rows; rows.forEach(function (a) { (byPage[a[0]] = byPage[a[0]] || []).push(a); }); }
  var LAY = {}, layFam = '', cvs = null;
  function isSplit(a) { return /-/.test(a[6] || ''); }
  function maxLine(p) { return p <= 2 ? 8 : 15; }
  function groupOf(p) {
    var a = p, b = p, r;
    while (a > 1 && (r = byPage[a - 1]) && r.length && isSplit(r[r.length - 1])) a--;
    while ((r = byPage[b]) && r.length && isSplit(r[r.length - 1])) b++;
    var g = []; for (var i = a; i <= b; i++) g.push(i); return g;
  }
  function measureCtx(host) {
    var probe = document.createElement('span'); probe.className = 'qtext pl-probe'; probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none'; (host || document.body).appendChild(probe);
    var fam = getComputedStyle(probe).fontFamily; probe.remove();
    cvs = cvs || document.createElement('canvas'); var c = cvs.getContext('2d'); c.font = '100px ' + fam;
    var circ = /^(s|a)$/.test(document.documentElement.getAttribute('data-qf') || '');
    if (fam + circ !== layFam) { LAY = {}; layFam = fam + circ; }
    return { c: c, fam: fam, circ: circ };
  }
  function fontsReady(fam) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(fam.split(',').map(function (f) { return document.fonts.load('100px ' + f.trim(), 'بسم').catch(function () { }); })).then(function () { return document.fonts.ready; });
  }
  function layoutGroup(g, M) {
    var key = g.join(','); if (LAY[key]) return LAY[key];
    var items = [], ranges = [], textLines = {}, sp = M.c.measureText(' ').width;
    g.forEach(function (p, gi) {
      (byPage[p] || []).forEach(function (a) {
        var ls = gi * 15 + a[4], le = (isSplit(a) ? (gi + 1) * 15 : gi * 15) + a[5];
        for (var l = ls; l <= le; l++) textLines[l] = 1;
        var aw = ayaWords(a), wi = 0, k = a[1] + ':' + a[2], first = items.length;
        aw.toks.forEach(function (t) {
          var isW = /[ء-يے]/.test(t);
          if (!isW && items.length > first) { var it = items[items.length - 1]; it.glue += ' ' + t; it.w = M.c.measureText(it.t + it.glue).width; return; }
          items.push({ k: k, i: isW ? wi++ : -1, t: t, glue: '', w: M.c.measureText(t).width, lo: ls, hi: le });
        });
        if (aw.num && items.length > first) { var last = items[items.length - 1]; last.num = aw.num; last.w = M.c.measureText(last.t + last.glue + ' ').width + (M.circ ? Math.max(M.c.measureText(aw.num).width + 36, 175) : M.c.measureText(aw.num).width); }
        if (items.length > first) { items[first].hi = ls; items[items.length - 1].lo = le; }
      });
    });
    var L = Object.keys(textLines).map(Number).sort(function (x, y) { return x - y; }), G = L.length, N = items.length;
    var shortOK = L.map(function (l, gi) { var pg = Math.floor((l - 1) / 15), ll = l - pg * 15; return !textLines[l + 1] && (ll < maxLine(g[pg]) || (g[pg] === 604)); });
    function run(cap) {
      var INF = 1e18, C = [], B = [];
      for (var x = 0; x <= G; x++) { C.push(new Float64Array(N + 1).fill(INF)); B.push(new Int32Array(N + 1).fill(-1)); }
      C[0][0] = 0;
      for (var gi = 0; gi < G; gi++) {
        var line = L[gi];
        for (var e = 1; e <= N; e++) {
          var wsum = 0, mlo = -1, mhi = 1e9;
          for (var s0 = e - 1; s0 >= 0; s0--) {
            var it = items[s0]; wsum += it.w + (s0 < e - 1 ? sp : 0);
            if (it.lo > mlo) mlo = it.lo; if (it.hi < mhi) mhi = it.hi;
            if (mlo > line || mhi < line) { if (it.hi < line) break; continue; }
            if (C[gi][s0] >= INF) continue;
            var d = wsum - cap, cost = d > 0 ? d * d * 6 : d * d * (shortOK[gi] ? 0.02 : 1);
            var v = C[gi][s0] + cost; if (v < C[gi + 1][e]) { C[gi + 1][e] = v; B[gi + 1][e] = s0; }
          }
        }
      }
      if (C[G][N] >= INF) return null;
      var cuts = [], e2 = N; for (var gj = G; gj > 0; gj--) { var s1 = B[gj][e2]; cuts.unshift([s1, e2]); e2 = s1; }
      return cuts;
    }
    /* الأسطر المطابقة للمطبوع إن توفرت بياناتها لكل صفحات المجموعة وتطابق عدد أسطرها */
    var exact = null, out0why = '';
    if (EXACT && allRows && g.every(function (p) { return p > 1 && EXACT[p - 1]; })) {
      var pos = {}; items.forEach(function (it, ix) { if (it.i >= 0) pos[it.k + ':' + it.i] = ix; });
      var starts = [], okx = true;
      g.forEach(function (p) { EXACT[p - 1].forEach(function (b) { var r = allRows[b[0]]; var ix = r ? pos[r[1] + ':' + r[2] + ':' + b[1]] : undefined; if (ix === undefined) okx = false; else { while (ix > 0 && items[ix - 1].i === -1 && items[ix - 1].k === items[ix].k) ix--; starts.push(ix); } }); });
      out0why = !okx ? 'lookup' : starts.length !== G ? 'G' + starts.length + '/' + G : starts[0] !== 0 ? 'first' + starts[0] : '';
      if (okx && starts.length === G && starts[0] === 0) {
        for (var si = 1; si < starts.length; si++) if (starts[si] <= starts[si - 1]) okx = false;
        if (okx) exact = starts.map(function (st, si) { return [st, si + 1 < starts.length ? starts[si + 1] : N]; });
      }
    }
    var tot = items.reduce(function (z, it) { return z + it.w; }, 0) + Math.max(0, N - G) * sp, cap = G ? tot / G : 1, cuts = exact || (G ? run(cap) : []);
    if (cuts) {
      var ws = cuts.map(function (c) { var w = 0; for (var i = c[0]; i < c[1]; i++) w += items[i].w + (i > c[0] ? sp : 0); return w; });
      var full = ws.filter(function (w, i) { return !shortOK[i]; }).sort(function (x, y) { return x - y; });
      if (full.length) { cap = full[Math.min(full.length - 1, Math.floor(full.length * 0.9))]; if (!exact) { var c2 = run(cap); if (c2) cuts = c2; } }
    }
    var out = { cap: cap, sp: sp, pages: {} };
    g.forEach(function (p) { out.pages[p] = []; });
    var byLine = {};
    if (cuts) cuts.forEach(function (c, i) { byLine[L[i]] = { items: items.slice(c[0], c[1]), short: shortOK[i] }; });
    g.forEach(function (p, gi) {
      var lines = out.pages[p], mx = maxLine(p);
      for (var l = 1; l <= mx; l++) { var v = gi * 15 + l; lines.push(byLine[v] ? { type: 't', items: byLine[v].items, short: byLine[v].short } : { type: 'h', v: v }); }
      /* الأسطر الخالية : اسم السورة ثم البسملة قبل أول آية من السورة */
      for (var j = 0; j < lines.length; j++) {
        if (lines[j].type !== 'h') continue;
        var e = j; while (e + 1 < lines.length && lines[e + 1].type === 'h') e++;
        var nx = lines[e + 1], s, ayaOne = false;
        if (nx && nx.items && nx.items.length) { s = +nx.items[0].k.split(':')[0]; ayaOne = nx.items[0].k.split(':')[1] === '1'; }
        else { var pv = null; for (var q = j - 1; q >= 0; q--) if (lines[q].items && lines[q].items.length) { pv = lines[q]; break; } s = pv ? +pv.items[pv.items.length - 1].k.split(':')[0] + 1 : (byPage[p] && byPage[p][0] ? byPage[p][0][1] : 1); ayaOne = true; }
        var run2 = e - j + 1;
        for (var q2 = j; q2 <= e; q2++) {
          var fromEnd = e - q2;
          if (!ayaOne) lines[q2] = { type: 'x' };
          else if (fromEnd === 0 && run2 >= 2 && s !== 9) lines[q2] = { type: 'b' };
          else if ((fromEnd === 1 && s !== 9) || (fromEnd === 0 && (s === 9 || run2 === 1 && !nx))) lines[q2] = { type: 'title', s: s };
          else if (fromEnd === 0 && run2 === 1) lines[q2] = (s !== 9 && q2 === 0) ? { type: 'b' } : { type: 'title', s: s };
          else lines[q2] = { type: 'x' };
        }
        j = e;
      }
    });
    out.ok = !!cuts; out.exact = !!exact; out.why = out0why;
    return (LAY[key] = out);
  }
  function suraName(s) { var M = window.__MK; return M && M.S.meta ? M.S.meta.suras[s] : String(s); }
  /* o.span(it) → [class, extra attributes] لكل كلمة */
  function linesHTML(p, lay, o) {
    var h = '';
    lay.pages[p].forEach(function (ln) {
      if (ln.type === 't') {
        var w = ln.items.reduce(function (z, it, i) { return z + it.w + (i ? lay.sp : 0); }, 0), r = w > lay.cap * 1.01 ? (lay.cap / w).toFixed(3) : '';
        h += '<div class="pl-line' + (ln.short && w < lay.cap * 0.88 ? ' short' : '') + '"' + (r ? ' style="font-size:calc(var(--plfs) * ' + r + ')"' : '') + '>' + ln.items.map(function (it) {
          var sp = o.span(it), wd = it.i >= 0 ? '<span class="w" data-i="' + it.i + '">' + esc(it.t) + '</span>' : esc(it.t);
          return '<span class="' + sp[0] + '" data-k="' + it.k + '"' + (sp[1] || '') + '>' + wd + (it.glue ? esc(it.glue) : '') + (it.num ? '\u00a0<span class="ano">' + esc(it.num) + '</span>' : '') + '</span>';
        }).join('') + '</div>';
      } else if (ln.type === 'title') h += '<div class="pl-line pl-title"><span>سورة ' + esc(suraName(ln.s)) + '</span></div>';
      else if (ln.type === 'b') h += '<div class="pl-line pl-basm">' + esc((window.__MK && window.__MK.basmala) || '') + '</div>';
      else h += '<div class="pl-line pl-empty"></div>';
    });
    return '<div class="pl-lines qtext" data-cap="' + lay.cap + '" style="--plsp:' + (lay.sp / 100).toFixed(3) + 'em">' + h + '</div>';
  }
  function fit(root) {
    (root || document).querySelectorAll('.pl-lines').forEach(function (el) {
      var cap = +el.getAttribute('data-cap'), w = el.clientWidth; if (!cap || !w) return;
      el.style.setProperty('--plfs', Math.min(46, (w / cap) * 100 * 0.975).toFixed(2) + 'px');
    });
  }
  /* يرتّب الصفحات المطلوبة ويعيد { lay: {p: تخطيط} } أو null عند التعذّر */
  function prepare(pages, host) {
    var M = measureCtx(host);
    return Promise.all([fontsReady(M.fam), loadExact()]).then(function () {
      M = measureCtx(host); var out = {}, ok = true;
      pages.forEach(function (p) { var l = layoutGroup(groupOf(p), M); if (!l.ok) ok = false; out[p] = l; });
      return ok ? out : null;
    });
  }
  function check() {
    var M = measureCtx();
    return Promise.all([fontsReady(M.fam), loadExact()]).then(function () { M = measureCtx(); var bad = [], over = [], hdr = {}, ex = 0; for (var p = 1; p <= 604; p++) { var lay = layoutGroup(groupOf(p), M); if (!lay.ok) { bad.push(p); continue; } if (lay.exact) ex++; else (hdr.why = hdr.why || []).push(p + ':' + lay.why); lay.pages[p].forEach(function (ln) { if (ln.type === 't') { var w = ln.items.reduce(function (z, it, i) { return z + it.w + (i ? lay.sp : 0); }, 0); if (w > lay.cap * 1.08) over.push(p + ':' + (w / lay.cap).toFixed(2)); } else hdr[ln.type] = (hdr[ln.type] || 0) + 1; }); } return { bad: bad, over: over, hdr: hdr, exact: ex }; });
  }
  window.__PL = { setRows: setRows, prepare: prepare, linesHTML: linesHTML, fit: fit, check: check, hasRows: function () { return !!byPage[1]; } };
  window.addEventListener('resize', function () { fit(); });
})();
