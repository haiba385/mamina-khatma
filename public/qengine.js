/* MAMINA-Khatma — المحرّك القرآني داخل الهاتف (v2.36.0)
   يلفّ محرّك Tilawa المفتوح (@tilawa/core، MIT) في صورة خدمة تعرّف (start / abort / onresult / onend) فتستعمله شاشات التسميع ووضع الصلاة
   و«اتلُ آية» كما هي. الصوت لا يخرج من الهاتف، والإحصاء معطَّل.
   - الموضع : يعطيه المحرّك بترقيم حفص؛ يُحوَّل كلمةً كلمة إلى نص ورش بالجدول data/wordmap.json.
   - ألفاظ الصلاة (التكبير، آمين، التسميع، التحميد، التسليم) و«انتهيت» : ليست آيات، فتُستخرج من أصوات الحروف التي يسمعها المحرّك. */
(function () {
  var MK = window.__MK; if (!MK) return;
  var T = null, loadP = null, WM = null, W = {}, sess = null, mic = null, prep = null, opening = false, cur = null, idle = null, poll = null, near = null, onMark = null, LOGF = null;
  var qc = /[?&]qeclip=([\d,]+)/.exec(location.search);
  var diff = {}, ev0 = 0, PHN = [], phEnd = 0, runG = null, lastPhr = { t: -9, n: '' }, clips = qc ? qc[1].split(',').map(function (x) { return 'https://everyayah.com/data/warsh/warsh_ibrahim_aldosary_128kbps/' + x + '.mp3'; }) : null, /* ?qeclip=002005,002006 : للاختبار، تلاوة مسجّلة بدل الميكروفون */ dead = '';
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

  /* ===== الجلسة : ميكروفون واحد مفتوح ما دام التسميع قائما، ولو جُدّدت «خدمة التعرّف» فوقه ===== */
  function prepare() { if (mic && sick()) close(); if (!T || mic || opening || clips) return; try { if (prep) prep.release(); prep = window.__TILAWA.prepareMicrophone(); } catch (e) { prep = null; dead = 'audio-capture'; } }
  function open() {
    clearTimeout(idle); idle = null; if (mic || opening) return; opening = true; dead = ''; ev0 = 0; PHN = []; phEnd = 0; runG = runP = runX = null; lastPhr = { t: -9, n: '' };
    sess = T.startFreeRecitation(); sess.subscribe(onEv);
    var s = sess, p = prep; prep = null; if (!p && !clips) { try { p = window.__TILAWA.prepareMicrophone(); } catch (e) { p = null; } }
    SRC = p ? { ctx: p.context, tr: null, bad: 0 } : null; if (p && p.stream) (function (S) { p.stream.then(function (x) { S.tr = x.getAudioTracks()[0] || null; }, function () { }); })(SRC);
    var go = clips ? playClips(s) : T.listen(s, { prepared: p || undefined, onError: function (e) { log('qe-audio-err', String(e && e.message || e).slice(0, 80)); } });
    go.then(function (m) { opening = false; if (sess !== s) { m.stop(); if (cur && !sess) open(); return; } mic = m; log('qe-mic'); if (cur) cur._on(); poll = setInterval(tick, 160); },
      function (e) { opening = false; if (sess !== s) { if (cur && !sess) open(); return; } sess = null; var r = e && e.reason; log('qe-mic-err', r || String(e)); if (tries && r !== 'denied') { again(); return; } dead = r === 'denied' ? 'not-allowed' : 'audio-capture'; if (cur) cur._fail(dead); });
  }
  function close() { clearTimeout(retry); clearInterval(poll); poll = null; clearTimeout(idle); idle = null; var m = mic, s = sess; mic = null; sess = null; if (prep) { try { prep.release(); } catch (e) { } prep = null; } if (m) m.stop().catch(function () { }).then(function () { try { s && s.dispose(); } catch (e) { } }); }
  /* v2.36.1 — انقطاع الميكروفون (مكالمة، أو نزع سماعة، أو إيقاف الهاتف للصوت) : كان التطبيق يبقى يقول «يسمعك» وهو لا يسمع.
     يُخبَر المستخدم، ويُعاد فتح الميكروفون، فإن تعذّر ست مرات أُعلن العطل */
  var SRC = null, runP = null, runX = null, tries = 0, retry = null, onLost = null;
  function sick() { if (!SRC) return false; if (SRC.tr && SRC.tr.readyState === 'ended') return 'ended'; if (SRC.ctx && SRC.ctx.state !== 'running') return 'ctx'; if (SRC.tr && SRC.tr.muted) return 'muted'; return false; }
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
      for (var u of clips) { try { var ab = await new OfflineAudioContext(1, 16000, 16000).decodeAudioData(await (await fetch(u)).arrayBuffer()), x = ab.getChannelData(0), n = Math.round(ab.sampleRate * 0.32); for (var i = 0; i < x.length && !stop; i += n) { await s.pushAudio(x.subarray(i, i + n), ab.sampleRate); await new Promise(function (r) { setTimeout(r, 90); }); } } catch (e) { log('clip-err', String(e)); } }
    })(); return Promise.resolve({ stop: function () { stop = true; return Promise.resolve(); } });
  }

  /* ===== الموضع ← كلمات ===== */
  function emitG(s, a, b) { var o = []; for (var g = Math.max(0, a); g <= b && g < W[s].length; g++) o.push(W[s][g].w); if (o.length && cur) cur._add(o); }
  function onEv(e) {
    if (e.type === 'checker') { if (e.state === 'confirmed' && onMark) { var gm = toG(e.location.surah, e.location.ayah, e.location.word); if (gm == null) return; var wm = W[e.location.surah][gm]; log('qe-check', e.errorClass + ' ' + wm.k + '/' + wm.i + ' ' + wm.w); if (!diff[e.location.surah + ':' + gm]) onMark(wm.k, wm.i, wm.w, e.errorClass); } return; }
    if (e.type !== 'position' || !cur) return;
    if (e.state !== onEv.st) { onEv.st = e.state; log('qe', e.state + ' ' + Math.round(e.timeMs / 100) / 10); }
    var O = e.observed || [], c = null, i, r;
    if (e.state === 'locked') c = O[0];
    else if (e.state === 'ambiguous' && near) for (i = 0; i < O.length; i++) { r = O[i].word; var g1 = toG(r.surah, r.ayah, r.word); if (g1 != null && near(W[r.surah][g1])) { c = O[i]; break; } } /* قبل الجزم : يُقبل الاحتمال القريب من موضع القارئ */
    if (!c) return; var s = c.word.surah, g = toG(s, c.word.ayah, c.word.word); if (g == null) return;
    if (runG && runG.s === s && g >= runG.g - 3 && g <= runG.g + 14) {
      if (g > runG.g) { var gap = g - runG.g - 1; /* فجوة لا يتسع لها الوقت : كلمات متروكة، فلا تُملأ ليُنبَّه إليها */
        if (gap >= 2 && e.timeMs - runG.t < gap * 170) emitG(s, g, g); else emitG(s, runG.g + 1, g); runG.g = g; }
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
      if (P.after && !(lastPhr.n === P.after && C[0].s - lastPhr.t < 60)) return;
      for (var L = P.c.length - 1; L <= P.c.length + 1; L++) for (var h = 0; h + L <= str.length; h++) { var sub = str.substr(h, L); if (P.need && sub.indexOf(P.need) < 0) continue; var d = lev(sub, P.c); if (d > P.e) continue; if (C[h + L - 1].e - C[h].s > 130) continue; var ds = d / P.c.length, sb = C[h].s, ov = best && sb < best.e && best.s < C[h + L - 1].e; if (!best || (ov ? ds < best.d : sb < best.s)) best = { P: P, d: d / P.c.length, s: C[h].s, e: C[h + L - 1].e }; }
    });
    if (!best) { /* آمين : همزة ثم ألف ممدودة ثم ميم ثم ياء ممدودة ثم نون، وبعدها سكتة */
      for (i = PHN.length - 5; i >= Math.max(0, PHN.length - 9); i--) { var q = PHN.slice(i, i + 5); if (q[0].start <= phEnd) break; if (q[0].p === 'ء' && /[āa]/.test(q[1].p) && q[2].p === 'م' && /[īi]/.test(q[3].p) && /[نŋ]/.test(q[4].p) && (q[1].p === 'ā' || q[3].p === 'ī') && i + 5 === PHN.length && nowF - q[4].end >= 9) { best = { P: { n: 'amin', t: 'آمين' }, s: q[0].start, e: q[4].end }; break; } }
    }
    if (!best) return; phEnd = best.e; lastPhr = { t: best.e, n: best.P.n, at: Date.now() }; log('qe-phrase', best.P.n); if (best.P.n !== 'done') { if (runG) runP = runG; runG = null; } if (cur) cur._add(best.P.t.split(' '), true); if (depth < 4) phrases(nowF, depth + 1);
  }
  function tick() {
    if (!sess || !cur) return; if (mic) { health(); if (!sess) return; } var E; try { E = sess.evidence(); } catch (e) { return; }
    if (E.length > ev0) { var nowF = 0; for (; ev0 < E.length; ev0++) { var x = E[ev0]; if (x.posteriors) { nowF = x.posteriors.startFrame + x.posteriors.nFrames; x.posteriors = undefined; } (x.phonemes || []).forEach(function (p) { while (PHN.length && PHN[PHN.length - 1].start >= p.start) PHN.pop(); PHN.push(p); }); } tick.f = nowF || tick.f; if (rawF) { if (PHN.length > 900) PHN = PHN.slice(-700); } else { if (PHN.length > 90) PHN = PHN.slice(-60); phrases(tick.f || 0); } }
    if (rawF) { rawF(PHN); return; }
    if (cur) cur._tick();
  }

  /* ===== صورة خدمة التعرّف ===== */
  function QSR() { this.t = []; this.last = 0; this.dead = false; }
  QSR.prototype = {
    start: function () { if (!T) throw new Error('engine not loaded'); var me = this; clearTimeout(idle); idle = null; cur = me; if (mic && sick()) close(); cur = me; if (mic) setTimeout(function () { me._on(); }, 0); else open(); },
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
  function raw(cb, st) { near = null; onMark = null; onLost = function (end) { if (!end) st('lost'); }; prepare(); var r = new QSR(); r._add = r._tick = function () { }; r.onstart = function () { PHN = []; rawF = cb; st('on'); }; r.onerror = function (e) { st('err', e.error === 'not-allowed' ? 'لم يُسمح بالميكروفون.' : 'تعذّر فتح الميكروفون.'); }; r.start(); return function () { rawF = null; r.abort(); }; }
  window.__QE = { SR: QSR, raw: raw, supported: supported, want: want, ready: function () { return !!T; }, had: function () { return MK.LS.get('mk_qe_ok') === '1'; }, load: load, prepare: prepare, close: close,
    setNear: function (f) { near = f; }, setLost: function (f) { onLost = f; }, once: function () { once = true; }, _stall: STALL, setMark: function (f) { onMark = f; }, setLog: function (f) { LOGF = f; }, use: function (on) { once = false; MK.LS.set('mk_lt_eng', on ? 'q' : 'b'); }, _clips: function (c) { clips = c; }, _t: { phr: function (list, f) { PHN = list; phEnd = -1; phrases(f); return lastPhr.n; }, toG: function (s, a, w) { var g = toG(s, a, w); return g == null ? null : W[s][g]; }, ev: onEv, phs: function () { return PHN.map(function (x) { return x.p; }).join(''); }, fake: function (t) { T = t; } } };
})();
