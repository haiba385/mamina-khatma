/* MAMINA-Khatma — العدّ بصوت المستخدم نفسه (v2.38.1، 29/12/2026).
   يقول المستخدم الذكر خمس مرات، فيحفظ التطبيق «بصمته» الصوتية (أرقام لا تسجيلا)، ثم يعدّ بمقارنة الصوت بالصوت.
   لا يحتاج إلى معرفة الحروف ولا إلى تنزيل، فيعمل مع السرعة واللهجة والصوت الخافت، ودون إنترنت. */
(function (G) {
  var CAP = 1.45, RF = 0.72, WK = 1.75, CT = 0.86, FLR = 3e-4; /* ضُبطت على 128 تسجيلا متنوع السرعة والضجيج (tests/bench) */
  var N = 512, WIN = 400, HOP = 160, NB = 24, NC = 12, i, j;
  var han = new Float32Array(WIN); for (i = 0; i < WIN; i++) han[i] = 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (WIN - 1));
  var cs = new Float32Array(N / 2), sn = new Float32Array(N / 2); for (i = 0; i < N / 2; i++) { cs[i] = Math.cos(2 * Math.PI * i / N); sn[i] = -Math.sin(2 * Math.PI * i / N); }
  function mel(f) { return 1127 * Math.log(1 + f / 700); }
  var FB = (function () { var lo = mel(120), hi = mel(6800), c = [], o = []; for (var b = 0; b < NB + 2; b++) c.push(700 * (Math.exp((lo + (hi - lo) * b / (NB + 1)) / 1127) - 1) / 16000 * N); for (b = 1; b <= NB; b++) { var w = []; for (var k = Math.max(1, Math.ceil(c[b - 1])); k <= Math.min(N / 2 - 1, Math.floor(c[b + 1])); k++) w.push([k, k < c[b] ? (k - c[b - 1]) / (c[b] - c[b - 1]) : (c[b + 1] - k) / (c[b + 1] - c[b])]); if (!w.length) w.push([Math.round(c[b]), 1]); o.push(w); } return o; })();
  var DCT = []; for (i = 1; i <= NC; i++) { var r0 = new Float32Array(NB); for (j = 0; j < NB; j++) r0[j] = Math.cos(Math.PI * i * (j + 0.5) / NB) * Math.sqrt(2 / NB) * (1 + 6 * Math.sin(Math.PI * i / 16)) / 7; DCT.push(r0); }
  function fft(re, im) { for (var a = 1, b = 0; a < N; a++) { var bit = N >> 1; for (; b & bit; bit >>= 1) b ^= bit; b ^= bit; if (a < b) { var t = re[a]; re[a] = re[b]; re[b] = t; } } for (var len = 2; len <= N; len <<= 1) { var h = len >> 1, st = N / len; for (var s = 0; s < N; s += len) for (var k = 0; k < h; k++) { var c = cs[k * st], d = sn[k * st], x = re[s + k + h] * c - im[s + k + h] * d, y = re[s + k + h] * d + im[s + k + h] * c; re[s + k + h] = re[s + k] - x; im[s + k + h] = im[s + k] - y; re[s + k] += x; im[s + k] += y; } } }
  /* ميزات متدفقة : إطار كل 20 مللي ثانية = 12 معاملا. مستوى الضجيج يُتابع ويُطرح، فلا يغيّر الصوتَ بعدُ الهاتف */
  function Feat() { this.b = new Float32Array(0); this.nf = null; this.half = null; this.n = 0; this.top = 0; }
  Feat.prototype.push = function (x) {
    var b = new Float32Array(this.b.length + x.length), out = [], p = 0; b.set(this.b); b.set(x, this.b.length);
    while (p + WIN + 1 <= b.length) {
      var re = new Float32Array(N), im = new Float32Array(N), m = new Float32Array(NB), tot = 0, top = 0, k, q;
      for (k = 0; k < WIN; k++) re[k] = (b[p + k + 1] - 0.95 * b[p + k]) * han[k]; fft(re, im);
      for (k = 0; k < NB; k++) { var e = 0, w = FB[k]; for (q = 0; q < w.length; q++) { var f = w[q][0]; e += w[q][1] * (re[f] * re[f] + im[f] * im[f]); } m[k] = e; tot += e; }
      /* صوت الحنجرة منتظم الدورة، والنَّفَس والمروحة لا : أعلى ارتباط ذاتي بين 80 و380 هرتز */
      var per = 0; if (this.half) { var a0 = 1e-9, W = 200; for (k = 0; k < W; k += 2) a0 += b[p + k] * b[p + k]; for (var lg = 42; lg <= 200; lg += 2) { var c1 = 0, c2 = 1e-9; for (k = 0; k < W; k += 2) { var y1 = b[p + k + lg]; c1 += b[p + k] * y1; c2 += y1 * y1; } c1 /= Math.sqrt(a0 * c2); if (c1 > per) per = c1; } }
      var zero = tot < 1e-10; /* أصفار أول تشغيل الميكروفون ليست ضجيج المكان */ if (!this.nf || (this.zr && !zero)) { this.nf = Float32Array.from(m); this.n = 0; } this.zr = zero; this.n++;
      for (k = 0; k < NB; k++) { var nf = this.nf[k]; this.nf[k] = this.n < 7 ? Math.max(nf, m[k]) : m[k] < nf ? nf * 0.9 + m[k] * 0.1 : nf * (this.n < 50 ? 1.004 : 1.0025); top = Math.max(top, m[k]); }
      /* أرضية لا تقل عن 35 ديسيبل تحت أعلى الكلام : الصمت الرقمي التام لا يفسد المقارنة */
      this.top = Math.max(top, this.top * 0.997); var fl = this.top * FLR; for (k = 0; k < NB; k++) { var n0 = Math.max(this.nf[k], fl); m[k] = Math.log(Math.max(m[k] - n0, 0) + n0 + 1e-9); }
      if (this.half) { var v = new Float32Array(NC + 1), h = this.half; for (k = 0; k < NC; k++) { var s = 0, dc = DCT[k]; for (q = 0; q < NB; q++) s += dc[q] * (m[q] + h.m[q]); v[k] = s / 2; } var nt = 0; for (k = 0; k < NB; k++) nt += Math.max(this.nf[k], this.top * FLR); v[NC] = Math.log((tot + h.t) / 2 + nt * 0.05 + 1e-9) - Math.log(nt + 1e-9); v.per = per; v.lv = Math.log((tot + h.t) / 2 + 1e-9); out.push(v); this.half = null; } else this.half = { m: m, t: tot };
      p += HOP;
    }
    this.b = b.slice(p); return out;
  };
  function all(x) { var f = new Feat(); return f.push(x); }
  /* الصمت لا يدخل في البصمة : يُقصّ من طرفي كل مرة */
  function trim(f) { var a = 0, b = f.length - 1, m = 0; f.forEach(function (v) { m = Math.max(m, v[NC]); }); var t = Math.max(0.5, m * 0.28); while (a < b && f[a][NC] < t) a++; while (b > a && f[b][NC] < t) b--; return f.slice(a, b + 1); }
  function meanOf(F) { var m = new Float32Array(NC), n = 0; F.forEach(function (v) { if (v[NC] > 1.2) { n++; for (var k = 0; k < NC; k++) m[k] += v[k]; } }); if (n) for (var k = 0; k < NC; k++) m[k] /= n; return m; }
  function d2(a, b, ma, mb) { var s = 0; for (var k = 0; k < NC; k++) { var d = (a[k] - ma[k]) - (b[k] - mb[k]); s += d * d; } var e = Math.min(6, Math.max(0, a[NC])) - Math.min(6, Math.max(0, b[NC])); return Math.sqrt(s + 0.25 * e * e); }
  /* مقارنة متدفقة (DTW بنهاية وبداية حرّتين) لقالب واحد */
  function Track(t) { this.t = t; this.D = new Float32Array(t.f.length).fill(1e9); this.S = new Int32Array(t.f.length).fill(-1); this.L = new Float32Array(t.f.length).fill(1); }
  Track.prototype.step = function (v, m, now) {
    var f = this.t.f, n = f.length, D = this.D, S = this.S, pd = 0, ps = now, od, os, cc = this.cc; /* pd : القطر */
    for (var a = 0; a < n; a++) {
      var c = cc ? cc[now * n + a] : d2(v, f[a], m, this.t.m); od = D[a]; os = S[a];
      var x = pd, s = ps; if (od + 0.35 < x) { x = od + 0.35; s = os; } /* إطالة */
      if (a && D[a - 1] + 0.35 < x) { x = D[a - 1] + 0.35; s = S[a - 1]; } /* إسراع */
      D[a] = x + c; S[a] = s; pd = od; ps = os;
    }
    return { d: D[n - 1] / n, s: S[n - 1], len: now - S[n - 1] + 1 };
  };
  Track.prototype.cut = function (e) { for (var a = 0; a < this.S.length; a++) if (this.S[a] <= e) { this.D[a] = 1e9; } };
  /* نسخ أسرع وأبطأ من كل قالب، فلا يلزم أن يكون العدّ بسرعة التعلّم */
  function warp(f, q) { var n = Math.max(6, Math.round(f.length * q)), o = []; for (var a = 0; a < n; a++) { var p = a * (f.length - 1) / (n - 1), l = Math.floor(p), w = p - l, u = f[l], z = f[Math.min(f.length - 1, l + 1)], v = new Float32Array(NC + 1); for (var k = 0; k <= NC; k++) v[k] = u[k] * (1 - w) + z[k] * w; o.push(v); } return o; }
  var SP = [1, 0.62, 0.78, 1.28, 1.6];
  /* العدّاد : قوالب عدة، والحكم بثاني أحسن مسافة بينها */
  function Counter(M) { var me = this; this.M = M; this.F = new Feat(); this.now = 0; this.m = Float32Array.from(M.m); this.T = []; (M.only1 ? [1] : SP).forEach(function (q, g) { M.t.slice(0, g ? 3 : 9).forEach(function (t) { var k = new Track({ f: q === 1 ? t : warp(t, q), m: M.m }); k.g = g; me.T.push(k); }); }); this.best = null; this.last = -1; this.log = []; this.P = []; this.R = []; this.len = M.n; }
  Counter.prototype.fit = function () { var o = this.log[this.log.length - 1]; return o ? o.d / Math.max(this.M.th, this.th || 0) : 9; };
  Counter.prototype.push = function (x) { var me = this, n = 0; this.F.push(x).forEach(function (v) { n += me.frame(v); }); return n; };
  Counter.prototype.frame = function (v) {
    var me = this, M = this.M, now = this.now++, k, hit = 0; if (v[NC] > 1.2 && !M.cc) for (k = 0; k < NC; k++) this.m[k] += (v[k] - this.m[k]) * 0.004;
    var r = []; for (k = 0; k < this.T.length; k++) { var o = this.T[k].step(v, this.m, now); o.g = this.T[k].g; var rt = o.len / this.T[k].t.f.length; if (rt > RF && rt < 1.9 && (this.last < 0 || now - this.last > o.len * RF)) r.push(o); }
    r.sort(function (a, b) { return a.d - b.d; }); var o1 = r[Math.min(1, r.length - 1)]; this.d = o1 ? o1.d : 99;
    /* كل قاع في المسافة مرشّح. القوي (تحت العتبة) يُحسب فورا؛ والضعيف يُحسب إن جاء بين قويين، أو تتابعت ثلاثة متقاربة منه،
       وعندئذ تُرفع العتبة إلى مستواها : تغيّر الصوت أو المكان عمّا كان وقت التعلّم */
    var hi = M.only1 ? M.th : Math.max(M.th, M.lo * WK); if (o1 && o1.d < hi && (!this.best || o1.d < this.best.d)) this.best = { d: o1.d, s: o1.s, e: now, n: o1.len };
    if (o1) { this.R.push(o1.d); if (this.R.length > 300) this.R.shift(); }
    var bs = this.best; if (bs && now - bs.e >= Math.max(3, Math.min(M.n, bs.n) * 0.22)) {
      this.best = null; var P = this.P, pv = P[P.length - 1], ends = pv ? pv.e : this.last, th = Math.max(M.th, this.th || 0), md = this.R.slice().sort(function (a, b) { return a - b; })[this.R.length >> 1]; if (me.onDip) me.onDip(bs.d, th, md); if (bs.d >= th && bs.d > md * CT) return hit;
      if (pv && bs.s < pv.e - pv.n * 0.3) { if (bs.d < pv.d) P[P.length - 1] = bs; else bs = null; } else if (bs.s < this.last - bs.n * 0.3) bs = null; else { if (ends > 0 && bs.s - ends > bs.n * 1.3) P.length = 0; P.push(bs); }
      if (bs && bs.d < th && (M.only1 || bs.n > this.len * 0.62)) { hit = P.length; }
      else if (bs && P.length >= 3) { var q = P.slice(-3), lo3 = Math.min(q[0].d, q[1].d, q[2].d), hi3 = Math.max(q[0].d, q[1].d, q[2].d), n3 = [q[0].n, q[1].n, q[2].n]; if (hi3 - lo3 < 0.55 && Math.max.apply(0, n3) < 1.5 * Math.min.apply(0, n3)) { hit = P.length; this.th = Math.min(hi, hi3 * 1.06); } }
      if (hit) { if (me.log.length > 400) me.log = me.log.slice(-50); me.log.push.apply(me.log, P); P.forEach(function (o) { me.len += (o.n - me.len) * (P.length > 2 ? 0.5 : 0.25); }); this.last = P[P.length - 1].e; var ln = P[P.length - 1].n, e = this.last; this.P = []; this.T.forEach(function (t) { t.cut(e - Math.round(ln * 0.12)); }); }
    }
    return hit;
  };
  /* في التعلّم تُحسب المسافات مرة واحدة لكل قالب، فالتجارب الكثيرة سريعة */
  function costs(M, F) { M.cc = M.t.map(function (t) { var o = new Float32Array(F.length * t.length), i = 0; F.forEach(function (v) { for (var a = 0; a < t.length; a++) o[i++] = d2(v, t[a], M.m, M.m); }); return o; }); }
  function run(M, F) { var c = new Counter(M); if (M.cc) c.T.forEach(function (t, i) { t.cc = M.cc[i]; }); F.forEach(function (v) { c.frame(v); }); if (c.best && c.best.d < M.th) c.log.push(c.best); return c.log; }
  /* التعلّم : يُعرف أن الذكر قيل N مرة. يُجرَّب طول القالب من أول الكلام، ويُختار ما يعطي N مرات متشابهة تغطي المسموع */
  function learn(x, NR) {
    var F = all(x), a = 0, b = F.length - 1, pk = 0, i; F.forEach(function (v) { pk = Math.max(pk, v[NC]); }); var on = Math.max(1, pk * 0.3);
    while (a < b && F[a][NC] < on) a++; while (b > a && F[b][NC] < on) b--; a = Math.max(0, a - 2); b = Math.min(F.length - 1, b + 2); var S = F.slice(a, b + 1), L = S.length, m = meanOf(S); var sp = S.filter(function (v) { return v[NC] > Math.max(0.5, pk * 0.28); }).length; if (L < NR * 12) return { err: 'short', snr: pk };
    /* كل طول محتمل يُجرَّب إلى آخره، ويُختار ما كان فصله بين الذكر وغيره أوسع وتغطيته أتمّ */
    var res = null, per = L / NR, M2, th;
    for (var q = 0.62; q <= 1.13; q += 0.05) {
      var ln = Math.round(per * q); if (ln < 10) continue; var t0 = trim(S.slice(0, ln)), M = { t: [t0], m: m, n: ln, th: 1e9, only1: 1 }, g1 = null, w = 0; costs(M, S);
      for (th = 1; th < 9; th += 0.25) { M.th = th; var g = run(M, S); if (g.length === NR) { g1 = g1 || g; w++; } else if (g1) break; }
      if (!g1) continue; var tp = g1.map(function (o) { return trim(S.slice(o.s, o.e + 1)); }).filter(function (t) { return t.length > 8; }); if (tp.length < NR - 1) continue;
      var ls = tp.map(function (t) { return t.length; }), n = ls.reduce(function (a, b) { return a + b; }, 0) / tp.length, cov = Math.min(1, g1.reduce(function (s, o) { return s + o.e - o.s + 1; }, 0) / sp);
      var MM = { t: tp, m: m, n: n, th: 0, only1: 1 }, lo = 0, hi = 0; costs(MM, S); for (th = 0.8; th < 9; th += 0.15) { MM.th = th; if (run(MM, S).length === NR) { if (!lo) lo = th; hi = th; } else if (lo) break; }
      if (!lo) continue; var sep = Math.min(hi / lo, 2), eq = Math.min.apply(0, ls) / Math.max.apply(0, ls), score = sep + 0.8 * cov + 0.5 * eq; if (!res || score > res.score) { res = { score: score, sep: sep, cov: cov, eq: eq, q: q }; MM.lo = lo; MM.hi = hi; M2 = MM; }
    }
    if (!res || res.sep < 1.12 || res.cov < 0.6 || res.eq < 0.36) return { err: 'count', snr: pk, q: res };
    M2.th = Math.max(Math.min((M2.lo + M2.hi) / 2, M2.lo * CAP), M2.lo * 1.05); M2.q = res; var va = 0, vp = 0; tp = M2.t.forEach(function (f) { f.forEach(function (v) { va++; if (v.per > PV) vp++; }); }); M2.vf = va ? vp / va : null; delete M2.only1; delete M2.cc; return { M: M2, snr: pk };
  }
  /* ===== العدّ المتصل (v2.38.0) =====
     الكلام كله يُفسَّر سلسلة من (الذكر | صمت | غيره) بأقل كلفة، فلا تسقط مرة لأن حروفها أُكلت أو أُسرع بها :
     لا عتبة لكل مرة، بل منافسة بين «هذا هو الذكر» و«هذا غيره». وكل مرة معدودة تُضاف نموذجا جديدا أثناء الذكر. */
  var GB = 2.2, PEN = 6, HP = 0.5, SKP = 0.4, SILC = 0.8, SQ = [1, 0.8, 0.62, 0.5], KEEP = 15000;
  function Loop(M, o) { var me = this; o = o || {}; this.M = M; this.gb = o.g || M.g || GB; this.ad = o.adapt !== false; this.F = new Feat(); this.H = []; this.h0 = 0; this.now = 0; this.m = Float32Array.from(M.m); this.T = []; SQ.forEach(function (q, g) { M.t.slice(0, g ? 3 : 9).forEach(function (t) { me.add(q === 1 ? t : warp(t, q)); }); }); this.nb = this.T.length; this.X = []; if (AN) [1, 0.75, 0.55].forEach(function (q) { M.t.slice(0, 2).forEach(function (t) { var f = (q === 1 ? t : warp(t, q)).slice().reverse(); me.add(f); me.X.push(me.T.pop()); }); }); this.g = 0; this.gn = null; this.e = 1e9; this.en = null; this.pk = 3; this.said = 0; this.cand = 0; this.hold = 0; this.log = []; this.voiced = 0; this.B = 0; this.sure = 0; this.Q = []; this.run = 0; }
  Loop.prototype.add = function (f) { this.T.push({ f: f, D: new Float32Array(f.length).fill(1e9), P: new Array(f.length).fill(null), S: new Int32Array(f.length), A: new Float64Array(f.length) }); };
  Loop.prototype.push = function (x) { var me = this, n = 0; this.F.push(x).forEach(function (v) { n += me.frame(v); }); return n; };
  /* العقدة : {c: العدد، s: البداية، e: النهاية، d: الكلفة، p: ما قبلها} */
  Loop.prototype.frame = function (v) {
    var k, a, now = this.now++, M = this.M; this.H.push(v); if (this.H.length > KEEP) { this.H.splice(0, 1000); this.h0 += 1000; }
    this.pk = Math.max(v[NC], this.pk * 0.9995); var sil = v[NC] < Math.max(0.6, this.pk * 0.25), useV = VMIN > 0 && (M.vf == null || M.vf > 0.3); this.np = v.per > PV ? 0 : (this.np || 0) + 1;
    /* نَفَس أو مروحة : لا حنجرة منذ نصف ثانية، فهو في حكم السكوت، ولا يُزيح متوسط الصوت الذي تُقاس به المرات */
    if (useV && this.np > 25) sil = true; if (!sil) { this.voiced++; if (!useV || this.np < 8) for (k = 0; k < NC; k++) this.m[k] += (v[k] - this.m[k]) * 0.004; } v.q = this.voiced;
    var xe = 1e9, xn = null, ge = this.e < this.g, E = ge ? this.e : this.g, En = ge ? this.en : this.gn, ne = 1e9, nt = null, na = 0, mn = 1e9;
    for (k = 0; k < this.T.length + this.X.length; k++) {
      var anti = k >= this.T.length, t = anti ? this.X[k - this.T.length] : this.T[k], f = t.f, n = f.length, D = t.D, P = t.P, S = t.S, A = t.A, a0 = E + this.B, d1 = E + PEN, q1 = En, s1 = now, a1 = a0, d2p = 1e9, q2 = null, s2 = 0, a2 = a0;
      for (a = 0; a < n; a++) {
        var od = D[a], oq = P[a], os = S[a], oa = A[a], x = d1, q = q1, s = s1, z = a1; if (od + HP < x) { x = od + HP; q = oq; s = os; z = oa; } if (d2p + SKP < x) { x = d2p + SKP; q = q2; s = s2; z = a2; }
        D[a] = x += d2(v, f[a], this.m, M.m); P[a] = q; S[a] = s; A[a] = z; if (a) { d2p = d1; q2 = q1; s2 = s1; a2 = a1; } else { d2p = E + PEN + 1; q2 = En; s2 = now; a2 = a0; } d1 = od; q1 = oq; s1 = os; a1 = oa; if (x < mn) mn = x;
        if (a >= n - 3) { x += n - 1 - a; if (anti) { if (x + AN < xe) { xe = x + AN; xn = P[a]; } } else if (x < ne) { ne = x; nt = t; na = a; } }
      }
    }
    var en = nt ? { c: (nt.P[na] ? nt.P[na].c : 0) + 1, s: nt.S[na], e: now, p: nt.P[na], d: (ne + this.B - nt.A[na] - PEN) / (now - nt.S[na] + 1) / M.lo } : null, gg = sil ? SILC : this.gb * M.lo;
    if (xe < E + gg) { this.g = xe; this.gn = xn; } else { this.g = E + gg; this.gn = En; } this.e = ne; this.en = en;
    var b = Math.min(this.g, this.e, mn); this.B += b; this.g -= b; this.e -= b; for (k = 0; k < this.T.length + this.X.length; k++) { var Dk = (k < this.T.length ? this.T[k] : this.X[k - this.T.length]).D; for (a = 0; a < Dk.length; a++) Dk[a] -= b; }
    /* يُعلن العدد متى ثبت خُمس ثانية : فلا يقفز ثم يتراجع */
    var bn = this.e <= this.g ? this.en : this.gn, c = bn ? bn.c : 0, hit = 0; if (c > this.said) { this.hold++; if (this.hold >= 10) { hit = this.judge(bn); this.said = c; this.hold = 0; } } else this.hold = 0;
    if (bn && !(now % 50)) this.cutChain(bn); return hit;
  };
  /* الحكم : الشبيه جدا يُحسب فورا. والأضعف يُحسب إن تتابع بطول متقارب (وهذا شأن الذكر لا الكلام)، فيُحسب ما تأخّر منه معه */
  var STR = 1.2, RUN = 5, RUN2 = 4, STR2 = 1.4, REG = 1.5, GAP = 3, IVR = 1.6, EST = 1.5, PV = 0.6, VMIN = 0.35, LDB = 3, AN = 0.01;
  Loop.prototype.vo = function (i) { var v = this.H[Math.max(0, i - this.h0)]; return v ? v.q : this.voiced; }; /* المسموع حتى هذا الإطار : الصمت بين مرتين لا يقطع التتابع، والكلام يقطعه */
  Loop.prototype.judge = function (bn) {
    var N = [], n = bn, me = this, hit = 0, i, Q = this.Q, need = this.sure >= 5 ? RUN2 : RUN; /* متى ثبت أنه يذكر، كفى تتابع أقصر */ for (; n && n.c > this.said; n = n.p) N.unshift(n);
    N.forEach(function (n) {
      var o = { n: n.e - n.s + 1, s: n.s, e: n.e, d: n.d, ok: false, v0: me.vo(n.s), v1: me.vo(n.e) }, sg = me.seg(n), vf = 0, en = 0; sg.forEach(function (v) { if (v.per > PV) vf++; en += v.lv; }); o.vf = vf / sg.length; o.lv = en / sg.length; var pv = Q[Q.length - 1];
      if (o.vf < VMIN * (me.M.vf == null ? 0.7 : me.M.vf) || (me.sure >= 5 && o.lv < me.lvl - LDB)) { o.bad = true; me.nbad = (me.nbad || 0) + 1; me.log.push(o); if (me.log.length > 200) me.log.shift(); return; }
      Q.push(o); if (Q.length > 40) Q.shift(); me.log.push(o); if (me.log.length > 200) me.log.shift();
      var near = function (a, b) { return Math.max(a.n, b.n) < REG * Math.min(a.n, b.n) && b.v0 - a.v1 < GAP * Math.max(a.n, b.n) && b.s - a.e < 400; };
      o.k = pv && near(pv, o) ? pv.k + 1 : 1; o.iv = pv ? o.v1 - pv.v1 : 0; if (o.k > 2 && Math.max(o.iv, pv.iv) > IVR * Math.min(o.iv, pv.iv)) o.k = 2;
      if ((o.d < (me.sure + hit >= 5 ? STR2 : STR) && o.n > me.M.n * 0.35) || o.k >= need) o.ok = true;
      /* ثبت أنه يذكر : مرة شاذّة الطول لا تقطع العدّ، ما دام الفاصل قصيرا */
      if (!o.ok && me.sure + hit >= 5 && me.ln && o.v0 - me.lv < EST * me.ln && o.s - me.le < 400 && Math.max(o.n, me.ln) < 2 * Math.min(o.n, me.ln)) o.ok = true;
      if (o.ok) { me.ln = me.ln ? me.ln + (o.n - me.ln) * 0.2 : o.n; me.lv = o.v1; me.le = o.e; me.lvl = me.lvl == null ? o.lv : me.lvl + (o.lv - me.lvl) * 0.15; }
      if (o.ok) { hit++; if (o.k >= need) for (i = Q.length - 2; i >= 0 && i > Q.length - 1 - o.k; i--) if (!Q[i].ok) { Q[i].ok = true; hit++; } if (o.k >= 5 || o.d < STR) me.good = true; }
    });
    /* لحظة الثبوت : ما سبق متصلا به وكان معلّقا يُحسب أيضا */
    if (this.sure < 5 && this.sure + hit >= 5) for (i = Q.length - 2; i >= 0; i--) { var a = Q[i], b = Q[i + 1]; if (b.v0 - a.v1 > EST * this.ln || b.s - a.e > 400 || Math.max(a.n, this.ln) > 2 * Math.min(a.n, this.ln)) break; if (!a.ok) { a.ok = true; hit++; } }
    this.sure += hit; if (this.good) this.keep(bn); this.good = false; return hit;
  };
  Loop.prototype.cutChain = function (n) { for (var i = 0; n && i < 40; i++) n = n.p; if (n) n.p = null; };
  Loop.prototype.seg = function (n) { return this.H.slice(Math.max(0, n.s - this.h0), n.e - this.h0 + 1); };
  /* ما قبل الأخيرة استقرّ طرفاه : يصير نموذجا إضافيا (ستة على الأكثر، تتجدّد) */
  Loop.prototype.keep = function (bn) { var n = bn.p; if (!this.ad || !n || n.used || this.sure < 3 || n.d > 1.9) return; n.used = 1; var f = trim(this.seg(n)); if (f.length < Math.max(8, this.M.n * 0.33) || f.length > this.M.n * 1.7) return; if (this.T.length >= this.nb + 6) this.T.splice(this.nb, 1); this.add(f); };
  /* التصحيح : قال المستخدم «قلت كذا». يُعاد العدّ على الجلسة نفسها حتى يطابق، فتُحفظ منها نماذج جديدة ومستوى أنسب */
  function path(M, H, g) { var L = new Loop(M, { g: g, adapt: false }), o = []; L.cutChain = function () { }; H.forEach(function (v) { L.frame(v); }); var n = L.e <= L.g ? L.en : L.gn; for (; n; n = n.p) o.unshift(n); return o; }
  function refit(M, H, NR) {
    var cur = M, best = null; for (var it = 0; it < 2; it++) {
      var b = null; [1.8, 2.2, 2.7, 3.4].forEach(function (g) { var p = path(cur, H, g), e = Math.abs(p.length - NR); if (!b || e < b.e || (e === b.e && Math.abs(g - GB) < Math.abs(b.g - GB))) b = { e: e, g: g, p: p }; });
      if (!best || b.e < best.e) best = { e: b.e, M: cur, g: b.g, n: b.p.length }; if (b.p.length < 3) break;
      var S = b.p.map(function (n) { return trim(H.slice(n.s, n.e + 1)); }).filter(function (f) { return f.length >= 8; }).sort(function (x, y) { return x.length - y.length; }), pick = []; for (var i = 0; i < 6 && S.length; i++) pick.push(S[Math.round((S.length - 1) * (0.1 + 0.16 * i))]);
      pick = pick.filter(function (f, i) { return pick.indexOf(f) === i; }); if (!pick.length) break; var m = meanOf(H), mm = M.m;
      /* نماذج الجلسة تُنقل إلى متوسط النموذج الأصلي ليبقى القياس واحدا */
      pick = pick.map(function (f) { return f.map(function (v) { var u = Float32Array.from(v); for (var k = 0; k < NC; k++) u[k] += mm[k] - m[k]; return u; }); });
      cur = { t: pick.concat(M.t.slice(0, 3)), m: mm, n: pick.reduce(function (s, f) { return s + f.length; }, 0) / pick.length, lo: M.lo, hi: M.hi, th: M.th, vf: M.vf };
    }
    if (!best) return null; best.M = { t: best.M.t, m: best.M.m, n: best.M.n, lo: best.M.lo, hi: best.M.hi, th: best.M.th, g: best.g, vf: M.vf }; return best;
  }
  /* ===== ألفاظ منفردة (v2.39.0، 29/12/2026 15:09 : «أن يتعلم وضع الصلاة الله أكبر وآمين بصوتي») =====
     التكبير و«آمين» يُقالان مرة واحدة بين سكتتين، لا تكرارا متصلا. فيُقطع الصوت عند السكتات، وتُقارن القطعة كلها، من أولها إلى آخرها، بما تعلّمه.
     وتُرفض إن كانت أقرب إلى لفظ آخر، أو إلى النموذج معكوسا، أو لم تشبهه كما تشبه المرات الخمس بعضها بعضا : فالآية القصيرة ليست تكبيرا. */
  var SP = { th: 1.3, riv: 0.92, rev: 0.86, sth: 1.15, sriv: 0.88, srev: 0.8, lo: 0.5, hi: 2.1 };
  function whole(U, T, mu, mt) {
    var n = T.length, L = U.length, D = new Float32Array(n).fill(1e9), i, a;
    for (i = 0; i < L; i++) { var p1 = i ? 1e9 : 0, p2 = 1e9; for (a = 0; a < n; a++) { var od = D[a], x = p1; if (od + HP < x) x = od + HP; if (p2 + SKP < x) x = p2 + SKP; D[a] = x + d2(U[i], T[a], mu, mt); p2 = p1; p1 = od; if (!i && a < 2) p1 = a + 1; } }
    return Math.min(D[n - 1], D[n - 2] + 1, D[n - 3] + 2) / L;
  }
  /* sets : { اسم: نموذج }، ear(اسم، تفاصيل) */
  function Spot(sets, ear, o) {
    var me = this; this.strict = o && o.strict || function () { return false; }; /* أثناء قراءة الورد : حدود أشدّ */ this.neg = sets.N ? { t: sets.N.t, m: sets.N.m } : { t: [], m: null }; this.sets = sets; this.ear = ear; this.F = new Feat(); this.U = []; this.q = 0; this.np = 0; this.pk = 3; this.t = 0; this.S = []; this.last = null;
    Object.keys(sets).forEach(function (k) {
      var M = sets[k]; if (!M || k === 'N') return; var all = [], T = M.t.slice(0, 12); T.forEach(function (a, i) { T.forEach(function (b, j) { if (i !== j) all.push(whole(a, b, M.m, M.m)); }); }); all.sort(function (x, y) { return x - y; });
      var W = T.slice(); T.slice(0, 3).forEach(function (f) { W.push(warp(f, 0.72), warp(f, 1.35)); });
      me.S.push({ k: k, M: M, T: W, R: T.slice(0, 3).map(function (f) { return f.slice().reverse(); }), self: Math.max(0.8, all.length ? all[Math.floor(all.length * 0.5)] : M.lo), m: Float32Array.from(M.m), n: M.n });
    });
  }
  /* v2.39.1 (29/12/2026 16:51 : «لا تعمل») — كان يُنتظر سكوت تام بعد اللفظ، فلا يُحكم أبدا في غرفة فيها مروحة أو تلفاز.
     صار الحدّ نسبيا : بين ضجيج الغرفة في الثواني الأخيرة وأعلى اللفظ نفسه. والتعلّم والكشف يقطعان بالقاطع نفسه */
  var SG = { on: 1.1, end: 0.38, deep: 4, hang: 13, win: 300, max: 400 };
  function Seg(cb) { this.cb = cb; this.R = []; this.fl = null; this.U = []; this.pre = []; this.P = 0; this.q = 0; this.e = null; this.t = 0; }
  Seg.prototype.frame = function (v) {
    var x = this.e = this.e == null ? v.lv : this.e + (v.lv - this.e) * 0.5; if (v.lv < -14) x = this.e = -14; this.t++; this.R.push(x); if (this.R.length > SG.win) this.R.shift();
    if (this.t % 10 === 0 || this.fl == null) { var s = this.R.slice().sort(function (a, b) { return a - b; }); this.fl = s[Math.floor(s.length * 0.12)]; }
    if (!this.U.length) { if (x < this.fl + SG.on || this.t < 12) { this.pre.push(v); if (this.pre.length > 6) this.pre.shift(); return; } this.U = this.pre.concat([v]); this.E = this.pre.map(function (w) { return w.lv; }).concat([x]); this.pre = []; this.P = x; this.q = 0; return; }
    this.U.push(v); this.E.push(x); if (x > this.P) this.P = x; var th = this.thr(); if (x < th) this.q++; else this.q = 0;
    if (this.q >= SG.hang) this.close(); else if (this.U.length > SG.max) { this.U = this.U.slice(-SG.max); this.E = this.E.slice(-SG.max); this.long = true; this.P = Math.max.apply(0, this.E.slice(-100)); }
  };
  Seg.prototype.thr = function () { return Math.max(this.fl + SG.end * (this.P - this.fl), this.P - SG.deep); };
  Seg.prototype.close = function () {
    var U = this.U, E = this.E, th = this.thr(), a = 0, b = U.length - 1, lg = this.long, P = this.P, fl = this.fl; this.U = []; this.E = []; this.long = false; this.q = 0; if (P - fl < SG.on) return;
    while (a < b && E[a] < th) a++; while (b > a && E[b] < th) b--; if (b - a >= 9) this.cb(U.slice(a, b + 1), { long: lg, P: P, fl: fl });
  };
  Seg.prototype.flush = function () { if (this.U.length) this.close(); };
  /* تعلّم لفظ منفرد : القطع المتشابهة أكثر من غيرها، ويُترك ما شذّ عنها (سعال، كلام، باب) */
  function learnP(x, NR) {
    var F = all(x), S = [], g = new Seg(function (U, o) { if (!o.long) S.push({ u: U, P: o.P, fl: o.fl }); }); F.forEach(function (v) { g.frame(v); }); g.flush(); var pk = 0; F.forEach(function (v) { pk = Math.max(pk, v[NC]); });
    if (S.length < 3) return { err: S.length ? 'count' : 'short', snr: pk, got: S.length }; var top = Math.max.apply(0, S.map(function (o) { return o.P; })); S = S.filter(function (o) { return o.P > top - 2.6; }); if (S.length < 3) return { err: 'count', snr: pk, got: S.length }; if (S.length > 14) return { err: 'count', snr: pk, got: S.length };
    var m = meanOf([].concat.apply([], S.map(function (o) { return o.u; }))), n = S.length, D = S.map(function (a) { return S.map(function (b) { return a === b ? 0 : (whole(a.u, b.u, m, m) + whole(b.u, a.u, m, m)) / 2; }); }), best = null;
    D.forEach(function (r, i) { var o = r.map(function (d, j) { return [d, j]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, Math.min(n, NR)), c = o.reduce(function (s, e) { return s + e[0]; }, 0) / o.length; if (!best || c < best.c) best = { c: c, o: o }; });
    var md = best.o[Math.floor(best.o.length / 2)][0], K = best.o.filter(function (e) { return e[0] <= Math.max(md * 1.6, 1.5); }).map(function (e) { return S[e[1]]; }); if (K.length < 3) return { err: 'count', snr: pk, got: K.length };
    var T = K.map(function (o) { return o.u; }), ln = T.map(function (t) { return t.length; }), va = 0, vp = 0; T.forEach(function (f) { f.forEach(function (v) { va++; if (v.per > PV) vp++; }); });
    var con = Math.min.apply(0, K.map(function (o) { return o.P - o.fl; })); return { M: { t: T, m: m, n: ln.reduce(function (a, b) { return a + b; }, 0) / ln.length, lo: Math.max(0.8, best.c), hi: 9, th: 9, vf: vp / va }, snr: con / 0.9, got: K.length };
  }
  Spot.prototype.push = function (x) { var me = this; this.F.push(x).forEach(function (v) { me.frame(v); }); };
  Spot.prototype.frame = function (v) {
    var me = this; this.t++; if (!this.sg) this.sg = new Seg(function (U, o) { me.long = o.long; me.judge(U); });
    this.sg.frame(v); if (this.sg.U.length && v.per > PV) this.S.forEach(function (s) { for (var k = 0; k < NC; k++) s.m[k] += (v[k] - s.m[k]) * 0.002; });
  };
  Spot.prototype.judge = function (U) {
    var L = U.length, me = this, vf = 0, best = null, sec = 1e9, long = this.long; this.long = false; if (L < 10 || long) return; U.forEach(function (v) { if (v.per > PV) vf++; }); vf /= L; var o = { n: L, vf: vf, t: this.t };
    this.S.forEach(function (s) {
      if (L < s.n * SP.lo || L > s.n * SP.hi || vf < 0.35 * (s.M.vf == null ? 0.7 : s.M.vf)) return; var c = Math.min.apply(0, s.T.map(function (f) { return whole(U, f, s.m, s.M.m); })), r = Math.min.apply(0, s.R.map(function (f) { return whole(U, f, s.m, s.M.m); })), d = c / s.self;
      o[s.k] = d; if (!best || c < best.c) { if (best) sec = best.c; best = { k: s.k, c: c, d: d, r: r }; } else sec = Math.min(sec, c);
    });
    if (!best) { o.r = o.s = 9; this.last = { u: U, o: o }; if (L > 14 && vf > 0.2) this.ear(null, o); return; } o.k = best.k; o.d = best.d; o.r = best.c / best.r; o.s = best.c / sec; var st = this.strict(), s0 = this.S.filter(function (s) { return s.k === best.k; })[0]; o.ok = best.d < (st ? SP.sth : SP.th) && o.r < (st ? SP.srev : SP.rev) && o.s < (st ? SP.sriv : SP.riv);
    if (o.ok && this.neg.t.length) { var cn = Math.min.apply(0, this.neg.t.map(function (f) { return L > f.length * 2 || f.length > L * 2 ? 1e9 : whole(U, f, s0.m, me.neg.m); })); o.g = best.c / cn; if (o.g > 0.97) o.ok = false; } this.last = { u: U, o: o }; this.ear(o.ok ? best.k : null, o);
  };
  /* تصحيح المستخدم في شاشة التجربة : اللفظ الأخير يُضاف نموذجا لما قاله (K أو A)، أو لما ليس منهما (N) */
  Spot.prototype.teach = function (k) {
    var l = this.last, M, s; if (!l || l.done) return null; l.done = true; s = this.S.filter(function (x) { return x.k === (k === 'N' ? l.o.k : k); })[0] || this.S[0]; if (!s) return null; var to = k === 'N' ? this.neg.m || s.M.m : s.M.m, U = l.u.slice(0, 200).map(function (v) { var u = Float32Array.from(v); for (var i = 0; i < NC; i++) u[i] += to[i] - s.m[i]; return u; });
    if (k === 'N') { this.neg.m = to; this.neg.t = [U].concat(this.neg.t).slice(0, 8); return { t: this.neg.t, m: to, n: U.length, lo: 1, hi: 9, th: 9, vf: null }; }
    M = s.M; M.t = [U].concat(M.t).slice(0, 12); M.n = M.t.reduce(function (a, f) { return a + f.length; }, 0) / M.t.length; s.T.unshift(U); s.n = M.n; return M;
  };
  Spot.prototype.level = function () { var g = this.sg; return !g || g.e == null || g.fl == null ? 0 : Math.max(0, Math.min(1, (g.e - g.fl) / 5)); };
  /* ===== الحفظ : أرقام صحيحة صغيرة، لا تسجيل صوتي ===== */
  var K = 'mk_dv_tpl';
  function box() { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } }
  function save(key, M) { var b = box(); b[key] = { t: M.t.map(function (f) { var o = []; f.forEach(function (v) { for (var k = 0; k <= NC; k++) o.push(Math.round(v[k] * 25)); }); return o; }), m: Array.prototype.map.call(M.m, function (v) { return Math.round(v * 100) / 100; }), n: M.n, lo: M.lo, hi: M.hi, th: M.th, g: M.g, vf: M.vf, at: Date.now() }; try { localStorage.setItem(K, JSON.stringify(b)); return true; } catch (e) { return false; } }
  function get(key) { var o = box()[key]; if (!o || !Array.isArray(o.t)) return null; try { return { t: o.t.map(function (a) { var f = []; for (var i = 0; i + NC < a.length; i += NC + 1) { var v = new Float32Array(NC + 1); for (var k = 0; k <= NC; k++) v[k] = a[i + k] / 25; f.push(v); } return f; }), m: Float32Array.from(o.m), n: o.n, lo: o.lo, hi: o.hi, th: o.th, g: o.g, vf: o.vf }; } catch (e) { return null; } }
  function keys() { return Object.keys(box()); }
  /* ===== الميكروفون : 16 كيلوهرتز، دون أي محرّك ===== */
  function mic(cb, st) { /* الميكروفون المشترك (mic.js) : «on» لا تُعلن إلا بعد وصول صوت فعلا */
    var L = G.__LIVETS, m = G.__MIC.open({ data: cb, log: L && L.log, on: function () { st('on'); }, silent: function (end) { st(end ? 'silent' : 'retry', end ? G.__MIC.help() : 'لا يصل صوت بعد… يجرّب طريقة أخرى'); }, lost: function () { st('lost'); },
      error: function (n) { st('err', n === 'NotAllowedError' || n === 'SecurityError' ? 'لم يُسمح بالميكروفون. اسمح به لهذا الموقع ثم أعد المحاولة.' : n === 'Unsupported' ? 'الميكروفون غير متاح في هذا المتصفح.' : 'تعذّر فتح الميكروفون. ربما يستعمله تطبيق آخر.'); } }); return m.stop;
  }
  G.__DT = { _k: function (o) { if (o.STR) STR = o.STR; if (o.STR2) STR2 = o.STR2;  if (o.RUN) RUN = o.RUN; if (o.RUN2) RUN2 = o.RUN2; if (o.REG) REG = o.REG; if (o.GAP) GAP = o.GAP; if (o.EST) EST = o.EST; if (o.VMIN != null) VMIN = o.VMIN; if (o.LDB) LDB = o.LDB; if (o.AN != null) AN = o.AN; if (o.IVR) IVR = o.IVR; }, learn: learn, Counter: Counter, Loop: Loop, Spot: Spot, learnP: learnP, _sp: SP, _sg: SG, refit: refit, Feat: Feat, all: all, run: run, save: save, get: get, keys: keys, mic: mic };
})(typeof window !== 'undefined' ? window : globalThis);
