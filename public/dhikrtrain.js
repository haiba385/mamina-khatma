/* MAMINA-Khatma — العدّ بصوت المستخدم نفسه (v2.37.0، 28/12/2026).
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
      var zero = tot < 1e-10; /* أصفار أول تشغيل الميكروفون ليست ضجيج المكان */ if (!this.nf || (this.zr && !zero)) { this.nf = Float32Array.from(m); this.n = 0; } this.zr = zero; this.n++;
      for (k = 0; k < NB; k++) { var nf = this.nf[k]; this.nf[k] = this.n < 7 ? Math.max(nf, m[k]) : m[k] < nf ? nf * 0.9 + m[k] * 0.1 : nf * (this.n < 50 ? 1.004 : 1.0025); top = Math.max(top, m[k]); }
      /* أرضية لا تقل عن 35 ديسيبل تحت أعلى الكلام : الصمت الرقمي التام لا يفسد المقارنة */
      this.top = Math.max(top, this.top * 0.997); var fl = this.top * FLR; for (k = 0; k < NB; k++) { var n0 = Math.max(this.nf[k], fl); m[k] = Math.log(Math.max(m[k] - n0, 0) + n0 + 1e-9); }
      if (this.half) { var v = new Float32Array(NC + 1), h = this.half; for (k = 0; k < NC; k++) { var s = 0, dc = DCT[k]; for (q = 0; q < NB; q++) s += dc[q] * (m[q] + h.m[q]); v[k] = s / 2; } var nt = 0; for (k = 0; k < NB; k++) nt += Math.max(this.nf[k], this.top * FLR); v[NC] = Math.log((tot + h.t) / 2 + nt * 0.05 + 1e-9) - Math.log(nt + 1e-9); out.push(v); this.half = null; } else this.half = { m: m, t: tot };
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
    M2.th = Math.max(Math.min((M2.lo + M2.hi) / 2, M2.lo * CAP), M2.lo * 1.05); M2.q = res; delete M2.only1; delete M2.cc; return { M: M2, snr: pk };
  }
  /* ===== الحفظ : أرقام صحيحة صغيرة، لا تسجيل صوتي ===== */
  var K = 'mk_dv_tpl';
  function box() { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } }
  function save(key, M) { var b = box(); b[key] = { t: M.t.map(function (f) { var o = []; f.forEach(function (v) { for (var k = 0; k <= NC; k++) o.push(Math.round(v[k] * 25)); }); return o; }), m: Array.prototype.map.call(M.m, function (v) { return Math.round(v * 100) / 100; }), n: M.n, lo: M.lo, hi: M.hi, th: M.th, at: Date.now() }; try { localStorage.setItem(K, JSON.stringify(b)); return true; } catch (e) { return false; } }
  function get(key) { var o = box()[key]; if (!o || !Array.isArray(o.t)) return null; try { return { t: o.t.map(function (a) { var f = []; for (var i = 0; i + NC < a.length; i += NC + 1) { var v = new Float32Array(NC + 1); for (var k = 0; k <= NC; k++) v[k] = a[i + k] / 25; f.push(v); } return f; }), m: Float32Array.from(o.m), n: o.n, lo: o.lo, hi: o.hi, th: o.th }; } catch (e) { return null; } }
  function keys() { return Object.keys(box()); }
  /* ===== الميكروفون : 16 كيلوهرتز، دون أي محرّك ===== */
  function mic(cb, st) {
    var ctx = null, stream = null, off = false, node = null, rest = 0, acc = 0, cnt = 0, out = [], AC = G.AudioContext || G.webkitAudioContext;
    function stop() { if (off) return; off = true; if (node) { try { node.disconnect(); } catch (e) { } if (node.port) node.port.onmessage = null; node.onaudioprocess = null; } if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); if (ctx) try { ctx.close().catch(function () { }); } catch (e) { } }
    function feed(x) { if (off) return; var r = 16000 / ctx.sampleRate; for (var i = 0; i < x.length; i++) { acc += x[i]; cnt++; rest += r; if (rest >= 1) { rest -= 1; out.push(acc / cnt); acc = 0; cnt = 0; } } if (out.length >= 1280) { var y = Float32Array.from(out); out = []; cb(y); } }
    if (!AC || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { setTimeout(function () { st('err', 'الميكروفون غير متاح في هذا المتصفح.'); }, 0); return stop; }
    try { ctx = new AC(); ctx.resume().catch(function () { }); } catch (e) { }
    navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function (s) {
      stream = s; if (off) { s.getTracks().forEach(function (t) { t.stop(); }); return; } var src = ctx.createMediaStreamSource(s), mute = ctx.createGain(); mute.gain.value = 0; mute.connect(ctx.destination);
      s.getAudioTracks()[0].onended = function () { if (!off) { stop(); st('err', 'انقطع الميكروفون. ابدأ العدّ من جديد.'); } };
      ctx.onstatechange = function () { if (off) return; if (ctx.state === 'running') st('on'); else { st('lost'); ctx.resume().catch(function () { }); } };
      var old = function () { node = ctx.createScriptProcessor(2048, 1, 1); node.onaudioprocess = function (e) { feed(e.inputBuffer.getChannelData(0)); }; src.connect(node); node.connect(mute); st('on'); };
      if (!ctx.audioWorklet) return old(); var u = URL.createObjectURL(new Blob(["registerProcessor('mk-tap',class extends AudioWorkletProcessor{process(i){const c=i[0]&&i[0][0];if(c)this.port.postMessage(c.slice(0));return true}})"], { type: 'application/javascript' }));
      return ctx.audioWorklet.addModule(u).then(function () { URL.revokeObjectURL(u); if (off) return; node = new AudioWorkletNode(ctx, 'mk-tap'); node.port.onmessage = function (e) { feed(e.data); }; src.connect(node); node.connect(mute); st('on'); }, old);
    }).catch(function (e) { stop(); var n = e && e.name; st('err', n === 'NotAllowedError' || n === 'SecurityError' ? 'لم يُسمح بالميكروفون. اسمح به لهذا الموقع ثم أعد المحاولة.' : 'تعذّر فتح الميكروفون. ربما يستعمله تطبيق آخر.'); });
    return stop;
  }
  G.__DT = { learn: learn, Counter: Counter, Feat: Feat, all: all, run: run, save: save, get: get, keys: keys, mic: mic };
})(typeof window !== 'undefined' ? window : globalThis);
