/* MAMINA-Khatma — المحرّك القرآني داخل الهاتف (v2.36.0)
   يلفّ محرّك Tilawa المفتوح (@tilawa/core، MIT) في صورة خدمة تعرّف (start / abort / onresult / onend) فتستعمله شاشات التسميع ووضع الصلاة
   و«اتلُ آية» كما هي. الصوت لا يخرج من الهاتف، والإحصاء معطَّل.
   - الموضع : يعطيه المحرّك بترقيم حفص؛ يُحوَّل كلمةً كلمة إلى نص ورش بالجدول data/wordmap.json.
   - ألفاظ الصلاة (التكبير، آمين، التسميع، التحميد، التسليم) و«انتهيت» : ليست آيات، فتُستخرج من أصوات الحروف التي يسمعها المحرّك. */
(function () {
  var MK = window.__MK; if (!MK) return;
  var T = null, loadP = null, WM = null, W = {}, sess = null, mic = null, prep = null, opening = false, cur = null, idle = null, poll = null, near = null, onMark = null, LOGF = null;
  var qc = /[?&]qeclip=([\d,]+)/.exec(location.search);
  var diff = {}, ev0 = 0, PHN = [], phEnd = 0, runG = null, lastPhr = { t: -9, n: '' }, clips = qc ? qc[1].split(',').map(function (x) { return 'https://everyayah.com/data/warsh/warsh_ibrahim_aldosary_128kbps/' + x + '.mp3'; }) : null, /* ?qeclip=002005,002006 : للاختبار، تلاوة مسجّلة بدل الميكروفون */ dead = '', reading = null;
  function log(t, d) { if (LOGF) LOGF(t, d); }
  /* v2.36.1 — المحرّك القرآني هو الأصل (قرار Pr Ahmed 28/12/2026) : لا تُستعمل خدمة الهاتف إلا إن اختارها المستخدم ('b')، أو تابع بها هذه المرة (once) */
  var once = false;
  function want() { return !once && MK.LS.get('mk_lt_eng') !== 'b'; }
  var SIMD = (function () { try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { return false; } })(); /* هاتف لا يدعمه لا يُعرض عليه المحرّك، فلا ينزّل 40 م.ب عبثا */
  function supported() { return !!(SIMD && window.AudioWorkletNode && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.BigInt64Array); }
  function script() { return new Promise(function (res, rej) { if (window.__TILAWA) return res(); var s = document.createElement('script'); s.src = '/lab/engine.js?v=1'; s.onload = res; s.onerror = function () { rej(new Error('script')); }; document.head.appendChild(s); }); }
  /* ملفا التشغيل : يُنزَّلان قبل المحرّك وتُفحص بصمتهما، ثم يُسلَّمان إليه من الذاكرة. فلا يعمل إلا الملف المعروف، وانقطاعهما لا يعطّل المحرّك إلى إعادة الفتح */
  var RT = 'https://tilawa.dev/v6/runtime/ort/1.30.0/ort-wasm-simd-threaded.jsep.', RTF = [
    { x: 'mjs', n: 46851, h: '709853412fd1ffc34247af1e73569227b5b79629c5ca3f59cc39cf7e500e4947', ct: 'text/javascript' },
    { x: 'wasm', n: 28312028, h: '3ad23231b5bd6d9dda55a7f84606315e0bf35b6750c28ee993c987c54cacab0f', ct: 'application/wasm' }], RTU = null;
  function sha(b) { return crypto.subtle.digest('SHA-256', b).then(function (d) { return Array.prototype.map.call(new Uint8Array(d), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }); }
  function rtFile(f, sig, prog) {
    var box = null;
    return (window.caches ? caches.open('khatma-qe-v1').catch(function () { return null; }) : Promise.resolve(null)).then(function (c) { box = c; return c ? c.match(RT + f.x) : null; })
      .then(function (m) { return m ? m.arrayBuffer().then(function (b) { return b.byteLength === f.n ? sha(b).then(function (h) { return h === f.h ? b : null; }) : null; }) : null; })
      .then(function (b) {
        if (b) return b;
        return fetch(RT + f.x, { signal: sig }).then(function (r) {
          if (!r.ok) throw new Error(r.status + ' runtime'); if (!r.body || !r.body.getReader) return r.arrayBuffer();
          var rd = r.body.getReader(), out = new Uint8Array(f.n), at = 0;
          return (function next() { return rd.read().then(function (v) { if (v.done) return at === f.n ? out.buffer : Promise.reject(new Error('runtime truncated')); if (at + v.value.length > f.n) throw new Error('runtime size'); out.set(v.value, at); at += v.value.length; prog(at); return next(); }); })();
        }).then(function (b) { return sha(b).then(function (h) { if (h !== f.h) throw new Error('runtime checksum'); if (box) return box.put(RT + f.x, new Response(b.slice(0), { headers: { 'Content-Type': f.ct } })).then(function () { return b; }, function () { return b; }); return b; }); });
      });
  }
  function runtime(sig, prog) {
    if (RTU) return Promise.resolve(RTU); var o = {}, i = 0;
    return (function next() { if (i >= RTF.length) { RTU = o; return o; } var f = RTF[i++]; return rtFile(f, sig, function (n) { prog(f.x === 'wasm' ? n / f.n : 0); }).then(function (b) { o[f.x] = URL.createObjectURL(new Blob([b], { type: f.ct })); return next(); }); })();
  }
  /* v2.36.1 — إن لم يصل شيء مدة STALL ألغي التنزيل ليُعاد (كان اتصال متجمّد يُبقي النافذة عالقة حتى يُعاد فتح التطبيق) */
  var STALL = { net: 40000, cpu: 180000 };
  function load(onp) {
    if (T) return Promise.resolve(T);
    if (!loadP) { var ab = window.AbortController ? new AbortController() : null, wd = null, bail = null, dead0 = new Promise(function (x, no) { bail = no; }), beat = function (cpu) { clearTimeout(wd); wd = setTimeout(function () { log('qe-stall'); if (ab) ab.abort(); bail(new Error('stalled')); }, cpu ? STALL.cpu : STALL.net); }, tell = function (p) { if (load.cb) load.cb(p); }; beat();
      var work = Promise.all([script(), fetch('/data/wordmap.json', ab ? { signal: ab.signal } : undefined).then(function (r) { if (!r.ok) throw new Error('map'); return r.json(); }), MK.loadAll()]).then(function (a) {
      WM = a[1]; W = {}; diff = {};
      a[2].forEach(function (r) { String(r[3]).replace(/[\u0660-\u0669]/g, '').split(/[\s\u00a0]+/).forEach(function (w, i) { if (w && window.__TASMEE.sk(w)) (W[r[1]] = W[r[1]] || []).push({ k: r[1] + ':' + r[2], i: i, w: w }); }); });
      Object.keys(WM.d).forEach(function (s) { WM.d[s].forEach(function (x) { var g = toG(+s, x[0], x[1]); if (g != null) diff[s + ':' + g] = 1; }); });
      beat(); return runtime(ab && ab.signal, function (f) { beat(); tell({ stage: 'runtime', fraction: f }); });
    }).then(function (u) {
      beat(); return window.__TILAWA.createTilawa({ telemetry: false, recordEvidence: true, wasmPaths: u, signal: ab ? ab.signal : undefined, onProgress: function (p) { beat(p.stage === 'warmup' || p.fraction >= 1); tell(p); } });
    });
      loadP = Promise.race([work, dead0]).then(function (t) { clearTimeout(wd); T = t; MK.LS.set('mk_qe_ok', '1'); return t; }).catch(function (e) { clearTimeout(wd); loadP = null; throw e; }); }
    if (onp) load.cb = onp; return loadP;
  }
  /* كلمة حفص (سورة، آية، ترتيب) ← ترتيب كلمة ورش في السورة */
  function toG(s, a, w) {
    var m = WM.m[s]; if (!m || (s === 1 && a === 1)) return null; var g = m.g[a - 1]; if (g == null) return null; g += w - 1;
    if (m.x) { var d = 0; m.x.forEach(function (x) { if (x[0] === a && w >= x[1]) d = x[2]; }); g += d; }
    return Math.max(0, Math.min(W[s].length - 1, g));
  }

  /* v2.36.3 — إبطاء الصوت قبل المحرّك دون تغيير طبقته (WSOLA). المحرّك مدرَّب على التلاوة ويسمع بخطوة 40 جزءا من الألف من الثانية :
     «سبحان الله» في نصف ثانية تصله مبتورة، وبعد إبطائها مرتين تصله كاملة (قيس بتسجيلات بشرية، 28/12/2026). وإن عجز الهاتف عن المتابعة خُفّف الإبطاء وحده */
  var SN = 480, SH = 240, SR0 = 120, SW = new Float32Array(SN), SF = 1, SFw = 1; for (var si = 0; si < SN; si++) SW[si] = 0.5 - 0.5 * Math.cos(2 * Math.PI * si / SN);
  function Stretch() { this.b = new Float32Array(0); this.p = 0; this.t = this.o = null; }
  Stretch.prototype.push = function (x, f) {
    var b = new Float32Array(this.b.length + x.length), out = [], i, k; b.set(this.b); b.set(x, this.b.length);
    while (true) {
      var c = Math.round(this.p), best = c; if (c + SR0 + SN + SH > b.length) break;
      if (this.t) { var mx = -1e9, T0 = this.t; for (k = Math.max(0, c - SR0); k <= c + SR0; k += 2) { var a = 0, e = 1e-6; for (i = 0; i < SH; i += 2) { a += b[k + i] * T0[i]; e += b[k + i] * b[k + i]; } a /= Math.sqrt(e); if (a > mx) { mx = a; best = k; } } }
      var y = new Float32Array(SH), o = new Float32Array(SH); for (i = 0; i < SH; i++) { y[i] = b[best + i] * SW[i] + (this.o ? this.o[i] : 0); o[i] = b[best + SH + i] * SW[SH + i]; }
      this.o = o; this.t = b.slice(best + SH, best + 2 * SH); out.push(y); this.p += SH / f;
    }
    var d = Math.max(0, Math.floor(this.p) - SR0); this.b = b.slice(d); this.p -= d; var z = new Float32Array(out.length * SH); out.forEach(function (y, i) { z.set(y, i * SH); }); return z;
  };
  /* الصوت الخافت، والهاتف الموضوع بعيدا : يُرفع إلى مستوى ثابت (المحرّك لا يرفعه بنفسه) */
  var LV = 0, GN = 1;
  function loud(a) { var m = 0, i, g0 = GN; for (i = 0; i < a.length; i += 2) m = Math.max(m, Math.abs(a[i])); LV = Math.max(m, LV * 0.994, 0.004); GN = Math.max(1, Math.min(40, 0.3 / LV)); for (i = 0; i < a.length; i++) { var v = a[i] * (g0 + (GN - g0) * i / a.length); a[i] = v > 0.98 ? 0.98 : v < -0.98 ? -0.98 : v; } }
  /* v2.36.3 — مستمع جديد فوق الميكروفون نفسه : بعد «آمين» أو التكبير أو آخر الفاتحة يبقى المحرّك متعلقا بما قبلها نحو نصف دقيقة، فلا يلحق بالورد.
     يُستبدل فيعرف الموضع من أول كلمات. ويُحرَّر معه ما تراكم في الذاكرة */
  var IN = null, fatE = false, spoke = 0;
  function renew() {
    if (!sess || !sess.pushAudio) return; var n; try { n = T.startFreeRecitation(); } catch (e) { return; } n.subscribe(onEv); var old = IN; IN = n; if (old) setTimeout(function () { try { old.dispose(); } catch (e) { } }, 2000);
    ev0 = 0; PHN = []; phEnd = -1; lgE = -1; tick.f = 0; runG = runX = null; fatE = false; if (lastPhr.n !== 'salam') lastPhr.t = -9; log('qe-renew');
  }
  var TAP = null, EAR = null; /* EAR : يسمع الصوت كما هو، قبل إبطائه (وضع الصلاة، v2.39.0) */
  function slow(s) {
    if (!s.pushAudio) return;
    var push0 = s.pushAudio.bind(s), push = function (x, r) { return IN ? IN.pushAudio(x, r) : push0(x, r); }, st = null, hold = [], hn = 0, wait = 0, NO = Promise.resolve([]);
    s.pushAudio = function (x, rate) {
      if (EAR && rate === 16000) try { EAR(x); } catch (e) { log('ear-err', String(e).slice(0, 60)); EAR = null; }
      if (rate !== 16000 || (SF === 1 && !st)) return push(x, rate);
      hold.push(x); hn += x.length; if (hn < 1280) return NO; var a = new Float32Array(hn), i = 0; hold.forEach(function (h) { a.set(h, i); i += h.length; }); hold = []; hn = 0; if (TAP) TAP(a.slice(0)); loud(a);
      if (!st) st = new Stretch(); var y = st.push(a, SF); if (!y.length) return NO;
      wait += y.length; if (wait > 16000 * 3 * SF && SF > 1) { SF = Math.max(1, SF - 0.25); log('qe-slow', 'x' + SF); }
      var done = function () { wait -= y.length; }, p = push(y, 16000); p.then(done, done); return p;
    };
  }

  /* ===== الجلسة : ميكروفون واحد مفتوح ما دام التسميع قائما، ولو جُدّدت «خدمة التعرّف» فوقه ===== */
  function prepare() { if (mic && sick()) close(); if (!T || mic || opening || clips) return; if (prep) window.__MIC.release(prep); prep = window.__MIC.prepare(); }
  /* v2.38.2 — الميكروفون المشترك (mic.js) بدل ميكروفون المحرّك : لا يُعلن السماع حتى يصل صوت، وتُبدَّل طريقة الفتح إن جاء صمت تام */
  var onSilent = null;
  function open() {
    clearTimeout(idle); idle = null; if (mic || opening) return; opening = true; dead = ''; ev0 = 0; PHN = []; phEnd = 0; runG = runP = runX = null; lastPhr = { t: -9, n: '' };
    sess = T.startFreeRecitation(); sess.subscribe(onEv); SF = SFw; if (IN) { try { IN.dispose(); } catch (e) { } IN = null; } fatE = false; lgE = -1; LV = 0; GN = 1; slow(sess);
    var s = sess, p = prep, first = true, errs = 0; prep = null;
    if (clips) { SRC = null; playClips(s).then(function (m) { opening = false; if (sess !== s) { m.stop(); return; } mic = m; log('qe-mic'); if (cur) cur._on(); poll = setInterval(tick, 160); }); return; }
    var m = window.__MIC.open({
      log: log, data: function (x) { if (sess !== s) return; var r = s.pushAudio(x, 16000); if (r && r.catch) r.catch(function (e) { if (errs++ < 3) log('qe-audio-err', String(e && e.message || e).slice(0, 80)); }); },
      on: function () { if (sess !== s) return; log('qe-mic'); if (SRC) { SRC.bad = 0; SRC.told = false; SRC.up = true; } if (cur) cur._on(); if (first) { first = false; clearInterval(poll); poll = setInterval(tick, 160); } },
      silent: function (end) { if (sess === s && onSilent) onSilent(end); }, lost: function () { if (sess === s && onLost) onLost(); },
      error: function (n) { if (sess !== s) return; mic = null; sess = null; opening = false; clearInterval(poll); poll = null; log('qe-mic-err', n); dead = n === 'NotAllowedError' || n === 'SecurityError' ? 'not-allowed' : 'audio-capture'; if (tries && dead !== 'not-allowed') { again(); return; } if (cur) cur._fail(dead); }
    }, p || undefined);
    mic = { stop: function () { m.stop(); return Promise.resolve(); } }; SRC = { m: m, bad: 0, up: false, get ctx() { return m.ctx(); }, get tr() { return m.track(); } }; opening = false;
  }
  function close() { clearTimeout(retry); clearInterval(poll); poll = null; clearTimeout(idle); idle = null; var m = mic, s = sess, n0 = IN; mic = null; sess = null; IN = null; if (n0) setTimeout(function () { try { n0.dispose(); } catch (e) { } }, 500); if (prep) { window.__MIC.release(prep); prep = null; } if (m) m.stop().catch(function () { }).then(function () { try { s && s.dispose(); } catch (e) { } }); }
  /* v2.36.1 — انقطاع الميكروفون (مكالمة، أو نزع سماعة، أو إيقاف الهاتف للصوت) : كان التطبيق يبقى يقول «يسمعك» وهو لا يسمع.
     يُخبَر المستخدم، ويُعاد فتح الميكروفون، فإن تعذّر ست مرات أُعلن العطل */
  var SRC = null, runP = null, runX = null, tries = 0, retry = null, onLost = null;
  function sick() { if (!SRC || SRC.m.trying()) return false; if (SRC.tr && SRC.tr.readyState === 'ended') return 'ended'; if (SRC.ctx && SRC.ctx.state !== 'running') return 'ctx'; if (SRC.tr && SRC.tr.muted) return 'muted'; return false; }
  function health() {
    var w = sick(), now = Date.now(); if (!w) { if (SRC && SRC.told) { SRC.told = false; if (cur) cur._on(); } if (SRC) { SRC.bad = 0; if (!SRC.ok) SRC.ok = now; if (now - SRC.ok > 10000) tries = 0; } return; }
    SRC.ok = 0; if (!SRC.bad) { SRC.bad = now; if (w === 'ctx') try { SRC.ctx.resume().catch(function () { }); } catch (e) { } }
    if (w !== 'ended' && now - SRC.bad < 2500) return;
    if (!SRC.told) { SRC.told = true; log('qe-mic-lost', w); if (onLost) onLost(); }
    if (w === 'ended' || now - SRC.bad > 8000) { var c = cur; close(); cur = c; tries = tries || 1; again(); }
  }
  function again() {
    if (!cur) { tries = 0; return; } if (tries > 6) { tries = 0; if (onLost) onLost(true); cur._fail('audio-capture'); return; }
    clearTimeout(retry); retry = setTimeout(function () { if (!cur) { tries = 0; return; } if (document.hidden) { again(); return; } tries++; open(); }, tries < 2 ? 600 : 3000);
  }
  function playClips(s) { /* للاختبار فقط : تسجيلات بدل الميكروفون، بالسرعة الطبيعية تقريبا */
    var stop = false; (async function () {
      for (var u of clips) { try { if (/^sil:/.test(u)) { var z0 = new Float32Array(5120), zk = Math.round(+u.slice(4) / 320); while (zk-- > 0 && !stop) { await s.pushAudio(z0, 16000); await new Promise(function (r) { setTimeout(r, 320); }); } continue; } var ab = await new OfflineAudioContext(1, 16000, 16000).decodeAudioData(await (await fetch(u.split('#')[0])).arrayBuffer()), x = ab.getChannelData(0), sg = (u.split('#')[1] || '').split('-'); if (sg[0]) x = x.slice(+sg[0] * 16, sg[1] ? +sg[1] * 16 : x.length); var rt = /[?&]qert/.test(location.search) ? 320 : 90, n = Math.round(ab.sampleRate * 0.32); for (var i = 0; i < x.length && !stop; i += n) { await s.pushAudio(x.subarray(i, i + n), ab.sampleRate); await new Promise(function (r) { setTimeout(r, rt); }); } } catch (e) { log('clip-err', String(e)); } }
    })(); return Promise.resolve({ stop: function () { stop = true; return Promise.resolve(); } });
  }

  /* ===== الموضع ← كلمات ===== */
  function emitG(s, a, b) { var o = []; for (var g = Math.max(0, a); g <= b && g < W[s].length; g++) o.push(W[s][g].w); if (o.length && cur) cur._add(o); }
  function onEv(e) {
    if (e.type === 'checker') { if (e.state === 'confirmed' && onMark) { var gm = toG(e.location.surah, e.location.ayah, e.location.word); if (gm == null) return; var wm = W[e.location.surah][gm]; log('qe-check', e.errorClass + ' ' + wm.k + '/' + wm.i + ' ' + wm.w); if (!diff[e.location.surah + ':' + gm]) onMark(wm.k, wm.i, wm.w, e.errorClass); } return; }
    if (e.type !== 'position' || !cur) return;
    if (e.observed && e.observed[0] && e.state === 'locked' && e.observed[0].word.surah === 1) { var gf = toG(1, e.observed[0].word.ayah, e.observed[0].word.word); fatE = gf != null && gf >= W[1].length - 1; }
    if (e.state !== onEv.st) { onEv.st = e.state; log('qe', e.state + ' ' + Math.round(e.timeMs / 100) / 10); }
    var O = e.observed || [], c = null, i, r;
    if (e.state === 'locked') c = O[0];
    else if (e.state === 'ambiguous' && near && !(reading && !reading())) for (i = 0; i < O.length; i++) { r = O[i].word; var g1 = toG(r.surah, r.ayah, r.word); if (g1 != null && near(W[r.surah][g1])) { c = O[i]; break; } } /* قبل الجزم : يُقبل الاحتمال القريب من موضع القارئ */
    if (!c) return; var s = c.word.surah, g = toG(s, c.word.ayah, c.word.word); if (g == null) return;
    if (runG && runG.s === s && g >= runG.g - 3 && g <= runG.g + 14) {
      if (g > runG.g) { var gap = g - runG.g - 1; /* فجوة لا يتسع لها الوقت : كلمات متروكة، فلا تُملأ ليُنبَّه إليها */
        if (gap >= 2 && e.timeMs - runG.t < gap * 170 * SF) emitG(s, g, g); else emitG(s, runG.g + 1, g); runG.g = g; }
      runG.t = e.timeMs; return; }
    /* موضع جديد : لا يُعتمد حتى يبلغ ثلاث كلمات، ولا أثناء لفظ من ألفاظ الصلاة */
    var a = toG(c.span.start.surah, c.span.start.ayah, c.span.start.word); if (a == null) a = g;
    /* v2.36.1 — سورة غير التي بدأ منها المقطع : وصل بين سورتين دون بسملة (ومنه الأنفال والتوبة)، أو قفزة إلى سورة أخرى. كان كل موضع فيها يُهمل.
       تُعتمد من أول موضع سُمع فيها : من أولها إن بدأ به، وإلا فمن الكلمة المسموعة نفسها، فلا يظهر ما لم يُقرأ */
    if (c.span.start.surah !== s) { if (!runX || runX.s !== s || g < runX.g - 3 || g > runX.g + 6) runX = { s: s, a: g <= 2 ? 0 : g, g: g }; runX.g = g; a = runX.a; } else runX = null;
    if (Date.now() - lastPhr.at < 900) return;
    /* v2.36.1 — بعد «الله أكبر» قد يعيد المحرّك إعلان آخر كلمة قرئت : ليست متابعة للقراءة، فلا تُلغي الركوع. لا تُعدّ متابعةً إلا كلمات بعدها */
    if (runP && runP.s === s && Date.now() - lastPhr.at < 6000 && g > runP.g - 15 && g < runP.g + 15) { if (g < runP.g + 2) return; runG = { s: s, g: g, t: e.timeMs }; emitG(s, runP.g + 1, g); return; }
    if (g - a < 2) return;
    runG = { s: s, g: g, t: e.timeMs }; emitG(s, Math.max(a, g - 14), g);
  }

  /* ===== ألفاظ الصلاة من أصوات الحروف ===== */
  var FOLD = { 'ɫ': 'ل', 'ʀ': 'ر', 'ŋ': 'ن', 'ɱ': 'م', 'Q': 'ق', 'T': 'ط', 'B': 'ب', 'J': 'ج', 'D': 'د' }, VOW = 'aiuāīū§';
  var PHR = [
    { n: 'takbir', c: 'ءلهءكبر', e: 1, t: 'الله أكبر', need: 'كبر' },
    { n: 'tasmi', c: 'سمعلهلمنحمده', e: 3, t: 'سمع الله لمن حمده' },
    { n: 'tahmid', c: 'ربنولكلحمد', e: 2, t: 'ربنا ولك الحمد' },
    { n: 'salam', c: 'سلمعليكم', e: 1, t: 'السلام عليكم' },
    { n: 'rahma', c: 'ورحمتله', e: 1, t: 'ورحمة الله', after: 'salam' },
    { n: 'done', c: 'ءنتهيت', e: 1, t: 'انتهيت', need: 'نته' }
  ];
  function lev(a, b) { var p = [], c, i, j; for (j = 0; j <= b.length; j++) p[j] = j; for (i = 1; i <= a.length; i++) { c = [i]; for (j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; }
  function phrases(nowF, depth) {
    depth = depth || 0;
    var C = [], i, x; for (i = 0; i < PHN.length; i++) { x = PHN[i]; if (x.start <= phEnd) continue; if (VOW.indexOf(x.p) >= 0) continue; var f = FOLD[x.p] || x.p; if (C.length && C[C.length - 1].f === f && x.start - C[C.length - 1].e < 4) { C[C.length - 1].e = x.end; continue; } C.push({ f: f, s: x.start, e: x.end }); }
    if (!C.length) return; var str = C.map(function (y) { return y.f; }).join(''), best = null;
    PHR.forEach(function (P) {
      if (P.after && !(lastPhr.n === P.after && C[0].s - lastPhr.t < 60 * SF)) return;
      for (var L = P.c.length - 1; L <= P.c.length + 1; L++) for (var h = 0; h + L <= str.length; h++) { var sub = str.substr(h, L); if (P.need && sub.indexOf(P.need) < 0) continue; var d = lev(sub, P.c); if (d > P.e) continue; if (C[h + L - 1].e - C[h].s > 130 * SF) continue; var ds = d / P.c.length, sb = C[h].s, ov = best && sb < best.e && best.s < C[h + L - 1].e; if (!best || (ov ? ds < best.d : sb < best.s)) best = { P: P, d: d / P.c.length, s: C[h].s, e: C[h + L - 1].e }; }
    });
    /* v2.36.3 — النطق الحقيقي يبتلع آخر «أكبر» : تُقبل «الله أ…» وبعدها سكتة، إن بدأت بعد سكتة. وليس في التلاوة وقف على «الله أ» */
    if (!best && nowF - C[C.length - 1].e >= 8 * SF) { var mt = /(?:ء|و)?ل?لهو?ء[كبرفقحدو]{0,4}$/.exec(str); if (mt) { var h0 = mt.index, pv = PHN.filter(function (y) { return y.end < C[h0].s; }).pop(); if ((!pv || C[h0].s - pv.end >= 7 * SF || h0 === 0) && C[C.length - 1].e - C[h0].s <= 130 * SF) best = { P: PHR[0], s: C[h0].s, e: PHN[PHN.length - 1].end }; } }
    /* «الله» وحدها بين سكتتين والشاشة مظلمة : تكبيرة خفت آخرها. ولا تُقبل أثناء القراءة */
    if (!best && reading && !reading() && /^[ءو]?ل?له[وي]?$/.test(str.slice(-5)) && nowF - C[C.length - 1].e >= 10 * SF) { var u0 = C[C.length - Math.min(C.length, 4)], uk = C.length - (/[ءو]/.test(str.slice(-3, -2)) ? 3 : 2); if (uk >= 0) { u0 = C[uk]; var pu = PHN.filter(function (y) { return y.end < u0.s; }).pop(); if ((!pu || u0.s - pu.end >= 12 * SF) && C[C.length - 1].e - u0.s <= 130 * SF) best = { P: PHR[0], s: u0.s, e: PHN[PHN.length - 1].end }; } }
    /* آمين : مدّ ثم ميم ثم مدّ بالياء ثم نون، في آخر المسموع. النون قد تخفت، فتُقبل دونها بعد سكتة أطول */
    if (!best) { var qs = PHN.filter(function (y) { return y.start > phEnd; }).slice(-9), sq = ''; qs.forEach(function (y, n) { sq += (n && y.start - qs[n - 1].end >= 5 * SF ? '|' : '') + y.p; }); var am = /(ء|^|\|)\|?[aā]{1,4}\|?م{1,2}\|?[iī]{1,4}\|?([نŋمɱ]{0,2})[aiuāīū]?$/.exec(sq), le = qs.length ? nowF - qs[qs.length - 1].end : 0; if (am && le >= (am[2] ? 7 : 16) * SF) best = { P: { n: 'amin', t: 'آمين' }, s: qs[0].start, e: qs[qs.length - 1].end }; }
    if (!best) return; phEnd = best.e; lastPhr = { t: best.e, n: best.P.n, at: Date.now() }; log('qe-phrase', best.P.n); if (SFw > 1 && (best.P.n === 'amin' || best.P.n === 'takbir')) renewQ = true; if (best.P.n !== 'done') { if (runG) runP = runG; runG = null; } if (cur) cur._add(best.P.t.split(' '), true); if (depth < 4) phrases(nowF, depth + 1);
  }
  /* للتقرير التقني : ما سمعه المحرّك حرفا حرفا بعد كل سكتة (لا يخرج من الهاتف إلا إن نسخه المستخدم) */
  var lgE = -1, lgT = 0;
  function phLog() { if (SFw === 1 || !PHN.length) return; var z = PHN[PHN.length - 1]; if (z.end !== phLog.e) { phLog.e = z.end; lgT = Date.now(); return; } if (z.end === lgE || Date.now() - lgT < 700) return; var w = PHN.filter(function (y) { return y.start > lgE; }); lgE = z.end; if (w.length) log('ph', w.map(function (y) { return y.p; }).join('').slice(-70) + ' g' + Math.round(GN) + ' x' + SF); }
  var renewQ = false;
  function tick() {
    if (!sess || !cur) return; if (mic) { health(); if (!sess) return; } var E; try { E = (IN || sess).evidence(); } catch (e) { return; }
    if (E.length > ev0) { var nowF = 0; for (; ev0 < E.length; ev0++) { var x = E[ev0]; if (x.posteriors) { nowF = x.posteriors.startFrame + x.posteriors.nFrames; x.posteriors = undefined; } (x.phonemes || []).forEach(function (p) { while (PHN.length && PHN[PHN.length - 1].start >= p.start) PHN.pop(); PHN.push(p); spoke = Date.now(); }); } tick.f = nowF || tick.f; if (rawF) { if (PHN.length > 900) PHN = PHN.slice(-700); } else { if (PHN.length > 90) PHN = PHN.slice(-60); phrases(tick.f || 0); } }
    if (renewQ && !rawF) { renewQ = false; renew(); } else if (fatE && !rawF && SFw > 1 && PHN.length && (tick.f || 0) - PHN[PHN.length - 1].end >= 10 * SF) renew();
    phLog(); if (rawF) { rawF(PHN); return; }
    if (cur) cur._tick();
  }

  /* ===== صورة خدمة التعرّف ===== */
  function QSR() { this.t = []; this.last = 0; this.dead = false; }
  QSR.prototype = {
    start: function () { if (!T) throw new Error('engine not loaded'); var me = this; clearTimeout(idle); idle = null; cur = me; if (mic && sick()) close(); cur = me; if (mic) { if (!SRC || SRC.up) setTimeout(function () { me._on(); }, 0); } else open(); },
    abort: function () { this.dead = true; if (cur === this) cur = null; clearTimeout(idle); idle = setTimeout(function () { if (!cur) close(); }, 5000); },
    _on: function () { if (this.dead) return; if (this.onstart) this.onstart({ type: 'start' }); },
    _fail: function (c) { if (this.dead) return; if (this.onerror) this.onerror({ error: c }); if (!this.dead && this.onend) this.onend(); },
    _emit: function (fin) { if (!this.t.length || !this.onresult) return; var r = [{ transcript: this.t.join(' '), confidence: 0.95 }]; r.isFinal = fin; this.onresult({ results: [r], resultIndex: 0 }); },
    _add: function (ws) { if (this.dead) return; this.t = this.t.concat(ws); this.last = Date.now(); this._emit(false); },
    _tick: function () { /* بعد سكتة قصيرة تُختم الجملة وتُجدَّد، فيبقى الحساب خفيفا مهما طالت القراءة */
      if (this.dead || !this.t.length) return; var q = Date.now() - this.last; if (q < (this.t.length > 40 ? 350 : 1600) && this.t.length < 80) return;
      this._emit(true); if (this.dead) return; this.dead = true; if (cur === this) cur = null; if (this.onend) this.onend(); }
  };
  /* أصوات الحروف مباشرة (لعدّ الأذكار بالصوت) */
  var rawF = null;
  function raw(cb, st) { SFw = SF = 2; near = null; onMark = null; onLost = function (end) { if (!end) st('lost'); }; prepare(); var r = new QSR(); r._add = r._tick = function () { }; r.onstart = function () { PHN = []; rawF = cb; st('on'); }; r.onerror = function (e) { st('err', e.error === 'not-allowed' ? 'لم يُسمح بالميكروفون.' : 'تعذّر فتح الميكروفون.'); }; r.start(); return function () { rawF = null; r.abort(); }; }
  window.__QE = { SR: QSR, setSlow: function (f) { SFw = SF = f; reading = null; }, spoke: function () { return spoke; }, tap: function (f) { TAP = f; }, setEar: function (f) { EAR = f; }, renew: function () { if (sess && !rawF) renew(); }, setReading: function (f) { reading = f; }, slowNow: function () { return SF; }, raw: raw, supported: supported, want: want, ready: function () { return !!T; }, had: function () { return MK.LS.get('mk_qe_ok') === '1'; }, load: load, prepare: prepare, close: close,
    setNear: function (f) { near = f; }, setLost: function (f) { onLost = f; }, setSilent: function (f) { onSilent = f; }, once: function () { once = true; }, _stall: STALL, setMark: function (f) { onMark = f; }, setLog: function (f) { LOGF = f; }, use: function (on) { once = false; MK.LS.set('mk_lt_eng', on ? 'q' : 'b'); }, _clips: function (c) { clips = c; }, _t: { phr2: function (l, f) { PHN = l; phEnd = -1; lastPhr = { t: -9, n: '' }; phrases(f); return lastPhr.n; }, phr: function (list, f) { PHN = list; phEnd = -1; phrases(f); return lastPhr.n; }, toG: function (s, a, w) { var g = toG(s, a, w); return g == null ? null : W[s][g]; }, ev: onEv, phs: function () { return PHN.map(function (x) { return x.p; }).join(''); }, fake: function (t) { T = t; } } };
})();
