/* MAMINA-Khatma — التسميع الآلي (تجريبي) : يتابع الكلمات فقط (متروكة أو مختلفة)، لا التجويد.
   التعرّف على الصوت داخل الهاتف (tasmee-worker.js)؛ لا يُرسل الصوت إلى أي خادم. */
(function () {
  var MK = window.__MK; if (!MK) return;
  var $ = function (id) { return document.getElementById(id); };
  var esc = MK.esc, toast = MK.toast;
  var worker = null, ready = false, st = 'idle', rec = null, chunks = [], stream = null, t0 = 0, tick = null, files = {}, refList = [], onResult = null;
  var SIZE = 'نحو 125 ميغابايت';

  function W() {
    if (!worker) {
      worker = new Worker('/tasmee-worker.js?v=2.7.2', { type: 'module' });
      worker.onmessage = onMsg;
      worker.onerror = function (e) { if (e && e.preventDefault) e.preventDefault(); fail('تعذّر تشغيل محرك التعرّف على هذا المتصفح.' + (e && e.message ? ' (' + e.message + ')' : '')); };
    }
    return worker;
  }
  function onMsg(e) {
    var d = e.data;
    if (d.type === 'progress') {
      files[d.file] = [d.loaded || 0, d.total || 0];
      var l = 0, t = 0; for (var k in files) { l += files[k][0]; t += files[k][1]; }
      bar(t ? l / t : 0, 'تنزيل النموذج: ' + Math.round(l / 1e6) + ' من ' + Math.round(t / 1e6) + ' م.ب');
    } else if (d.type === 'ready') {
      ready = true; try { localStorage.setItem('mk_ts_ok', '1'); } catch (x) { }
      if (st === 'loading') { st = 'idle'; panel('<p class="note">النموذج جاهز ومحفوظ في هاتفك. اضغط «ابدأ التسميع» واقرأ المقطع من حفظك.</p>'); btn(); }
    } else if (d.type === 'stage') { if (st === 'busy') stage(d.t); }
    else if (d.type === 'result') { clearTimeout(dog); finish(d.text, d.ms); }
    else if (d.type === 'error') fail(d.msg);
  }
  function panel(h) { var p = $('hdTsP'); if (p) p.innerHTML = h ? '<div class="ts-panel">' + h + '</div>' : ''; }
  function bar(f, label) { panel('<div class="ts-lbl">' + esc(label) + '</div><div class="ts-bar"><i style="width:' + Math.round(f * 100) + '%"></i></div><p class="note">يُنزَّل مرة واحدة ثم يعمل دون اتصال.</p>'); }
  function btn() {
    var b = $('hdTs'); if (!b) return;
    b.classList.toggle('rec-on', st === 'rec');
    b.innerHTML = st === 'rec' ? '■ إنهاء التسميع <span id="tsT">0:00</span>' : st === 'busy' ? 'جارٍ التحليل…' : st === 'loading' ? 'جارٍ التنزيل…' : '<svg class="ico"><use href="#i-mic"/></svg> ' + (ready || localStorage.getItem('mk_ts_ok') ? 'ابدأ التسميع (تجريبي)' : 'التسميع الآلي (تجريبي)');
    b.disabled = st === 'busy' || st === 'loading';
  }
  var dog = null, tStart = 0;
  function stage(t) { tStart = tStart || Date.now(); panel('<p class="note">' + esc(t) + '</p><div class="ts-bar"><i class="ts-indet"></i></div>'); }
  function watch(sec) {
    clearTimeout(dog);
    dog = setTimeout(function () {
      if (st !== 'busy') return;
      try { worker && worker.terminate(); } catch (e) { } worker = null; ready = false;
      fail('لم يكتمل التحليل بعد ' + Math.round(sec) + ' ثانية. قد لا تكفي ذاكرة الهاتف لهذا الطول: جرّب مقطعا أقصر (آية أو آيتين)، وأغلق التطبيقات الأخرى.');
    }, sec * 1000);
  }
  function fail(msg) { clearTimeout(dog); st = 'idle'; btn(); panel('<p class="note" style="color:#b42318">' + esc(msg || 'حدث خطأ') + '</p>'); stopStream(); }
  function supported() { return !!(window.Worker && window.WebAssembly && window.MediaRecorder && navigator.mediaDevices && (window.AudioContext || window.webkitAudioContext)); }

  function intro() {
    panel('<p><b>التسميع الآلي (تجريبي)</b></p>' +
      '<p class="note">اقرأ المقطع من حفظك، فيُخفى النص، ثم يُعلَّم ما يبدو <b>متروكا</b> بالأحمر وما يبدو <b>مختلفا</b> بالبرتقالي. يتابع الكلمات فقط، ولا يحكم على التجويد ولا على الحركات.</p>' +
      '<p class="note">النموذج المفتوح (whisper-base-ar-quran) مدرَّب في الغالب على قراءة حفص، فلذلك يتسامح التطبيق مع فروق الهمز والرسم بين ورش وحفص؛ وقد يخطئ أحيانا، فاعتبره منبّها لا حَكَما.</p>' +
      '<p class="note">يُنزَّل مرة واحدة ' + SIZE + ' (يُفضَّل الاتصال بشبكة Wi‑Fi) ويُحفظ في الهاتف. صوتك يُحلَّل داخل الهاتف ولا يُرسل إلى أي خادم.</p>' +
      '<div class="reader-nav"><button class="btn primary sm" id="tsGo">تنزيل النموذج</button></div>');
    $('tsGo').onclick = function () { st = 'loading'; btn(); bar(0, 'بدء التنزيل…'); W().postMessage({ type: 'load' }); };
  }

  function toggle() {
    if (!supported()) { fail('هذا المتصفح لا يدعم التسميع الآلي. جرّب Safari أو Chrome حديثا.'); return; }
    if (st === 'rec') return stopRec();
    if (st !== 'idle') return;
    if (!ready && !localStorage.getItem('mk_ts_ok')) return intro();
    if (!ready) { W().postMessage({ type: 'load' }); }
    startRec();
  }
  function stopStream() { if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } clearInterval(tick); }
  function startRec() {
    var H = window.__HIFZ; refList = buildRef(H.cur());
    if (!refList.length) return;
    if (H.tsView) H.tsView(true); /* v2.29.0 — التسميع بالعرض العادي لا بالمطبوع */
    clearMarks(); panel('');
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (s) {
      stream = s; chunks = [];
      rec = new MediaRecorder(s);
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () {
        stopStream();
        if (rec && rec._cancel) { rec = null; st = 'idle'; btn(); return; }
        var blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' }); rec = null;
        st = 'busy'; btn(); panel('<p class="note">جارٍ تحليل التلاوة داخل الهاتف… قد يستغرق ذلك قريبا من مدة التلاوة.</p>');
        if (!blob.size) return fail('التسجيل فارغ: لم يصل صوت من الميكروفون.');
        stage('قراءة التسجيل…');
        blob.arrayBuffer().then(to16k).then(function (pcm) {
          var sec = pcm.length / 16000;
          if (sec < 1) return fail('التسجيل قصير جدا (' + sec.toFixed(1) + ' ث).');
          var peak = 0; for (var q = 0; q < pcm.length; q += 50) peak = Math.max(peak, Math.abs(pcm[q]));
          if (peak < 0.01) return fail('التسجيل صامت تقريبا: تحقق من إذن الميكروفون.');
          stage('تحليل ' + Math.round(sec) + ' ثانية من التلاوة داخل الهاتف…');
          watch(Math.max(90, sec * 6));
          W().postMessage({ type: 'run', audio: pcm }, [pcm.buffer]);
        }).catch(function (e) { fail('تعذّر قراءة التسجيل: ' + (e && e.message || e)); });
      };
      rec.start(); st = 'rec'; t0 = Date.now(); btn();
      H.setHidden(true);
      tick = setInterval(function () { var s = Math.round((Date.now() - t0) / 1000), el = $('tsT'); if (el) el.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }, 500);
      toast('ابدأ القراءة من حفظك، ثم اضغط «إنهاء التسميع»');
    }).catch(function () { fail('لم يُسمح باستخدام الميكروفون.'); });
  }
  function stopRec() { if (rec) try { rec.stop(); } catch (e) { } }
  function cancel() { if (rec) { rec._cancel = true; stopRec(); } st = st === 'rec' ? 'idle' : st; }
  function to16k(buf) {
    var AC = window.AudioContext || window.webkitAudioContext, ac = new AC();
    return new Promise(function (res, rej) { var p = ac.decodeAudioData(buf, res, rej); if (p && p.then) p.then(res, rej); }).then(function (ab) {
      try { ac.close(); } catch (e) { }
      var ch = ab.numberOfChannels, n = ab.length, sr = ab.sampleRate, mono = new Float32Array(n);
      for (var c = 0; c < ch; c++) { var d = ab.getChannelData(c); for (var i = 0; i < n; i++) mono[i] += d[i] / ch; }
      if (sr === 16000) return mono;
      var ratio = sr / 16000, m = Math.floor(n / ratio), out = new Float32Array(m);
      for (var j = 0; j < m; j++) { var x = j * ratio, i0 = Math.floor(x), f = x - i0; out[j] = mono[i0] * (1 - f) + (mono[i0 + 1] || 0) * f; }
      return out;
    });
  }
  /* ---------- alignement ---------- */
  function sk(w) {
    w = String(w).normalize('NFC').replace(/[ً-ٰٟۖ-ۭـ]/g, '');
    w = w.replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[ٱأإآءا]/g, '').replace(/[ىےۓ]/g, 'ي').replace(/ة/g, 'ه');
    return w.replace(/[^ء-ي]/g, '');
  }
  function lev(a, b) {
    var m = a.length, n = b.length, p = [], c, i, j; for (j = 0; j <= n; j++) p[j] = j;
    for (i = 1; i <= m; i++) { c = [i]; for (j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
    return p[n];
  }
  function sim(a, b) { if (!a && !b) return 1; return 1 - lev(a, b) / Math.max(a.length, b.length, 1); }
  function buildRef(rowsList) {
    var H = window.__HIFZ, out = [];
    rowsList.forEach(function (a) { H.ayaWords(a).words.forEach(function (w, i) { var s = sk(w); if (s) out.push({ k: a[1] + ':' + a[2], i: i, w: w, s: s }); }); });
    return out;
  }
  function align(ref, hyp) {
    var n = ref.length, m = hyp.length, D = [], B = [], i, j, INF = 1e9;
    for (i = 0; i <= n; i++) { D[i] = []; B[i] = []; for (j = 0; j <= m; j++) { D[i][j] = INF; } }
    D[0][0] = 0;
    for (i = 0; i <= n; i++) for (j = 0; j <= m; j++) {
      var v = D[i][j]; if (v >= INF) continue;
      function up(ii, jj, c, t) { if (ii <= n && jj <= m && v + c < D[ii][jj]) { D[ii][jj] = v + c; B[ii][jj] = [i, j, t]; } }
      if (i < n && j < m) { var s = sim(ref[i].s, hyp[j]); up(i + 1, j + 1, s >= 0.7 ? 0 : s >= 0.45 ? 0.5 : 1, s >= 0.45 ? 'ok' : 'sub'); }
      if (i < n) up(i + 1, j, 1, 'miss');
      if (j < m) up(i, j + 1, 0.8, 'extra');
      if (i + 1 < n && j < m && sim(ref[i].s + ref[i + 1].s, hyp[j]) >= 0.7) up(i + 2, j + 1, 0.1, 'm21');
      if (i < n && j + 1 < m && sim(ref[i].s, hyp[j] + hyp[j + 1]) >= 0.7) up(i + 1, j + 2, 0.1, 'm12');
    }
    var res = ref.map(function () { return { t: 'ok' }; }), extra = 0; i = n; j = m;
    while (i > 0 || j > 0) {
      var b = B[i][j]; if (!b) break;
      if (b[2] === 'sub') res[i - 1] = { t: 'sub', h: hyp[j - 1] };
      else if (b[2] === 'miss') res[i - 1] = { t: 'miss' };
      else if (b[2] === 'extra') extra++;
      i = b[0]; j = b[1];
    }
    return { res: res, extra: extra };
  }
  function clearMarks() { var b = $('hrBody'); if (b) b.querySelectorAll('.w.t-miss,.w.t-sub').forEach(function (x) { x.classList.remove('t-miss', 't-sub'); }); }
  function finish(text, ms) {
    st = 'idle'; btn();
    var hyp = String(text).split(/\s+/).map(sk).filter(Boolean);
    if (!hyp.length) { panel('<p class="note" style="color:#b42318">لم يتعرّف النموذج على أي كلمة في التسجيل. قرّب الهاتف واقرأ بصوت واضح، ثم أعد المحاولة.</p>'); if (window.__HIFZ) window.__HIFZ.setHidden(false); return; }
    var A = align(refList, hyp), miss = [], sub = [];
    var body = $('hrBody');
    A.res.forEach(function (r, x) {
      if (r.t === 'ok') return;
      var ref = refList[x], el = body && body.querySelector('[data-k="' + ref.k + '"] .w[data-i="' + ref.i + '"]');
      if (el) el.classList.add(r.t === 'miss' ? 't-miss' : 't-sub');
      (r.t === 'miss' ? miss : sub).push(ref.w);
    });
    if (window.__HIFZ) window.__HIFZ.setHidden(false);
    logSession({ n: refList.length, miss: miss.length, sub: sub.length, ms: ms });
    if (onResult) onResult({ text: text, miss: miss, sub: sub, extra: A.extra, ms: ms, n: refList.length });
    var ok = !miss.length && !sub.length;
    panel((ok ? '<p class="ts-sum">✓ لم يظهر ترك ولا اختلاف في الكلمات (' + refList.length + ' كلمة).</p>'
      : '<p class="ts-sum">' + (miss.length ? 'يبدو متروكا: <b>' + miss.length + '</b> · ' : '') + (sub.length ? 'يبدو مختلفا: <b>' + sub.length + '</b>' : '') + ' — من ' + refList.length + ' كلمة. المس الكلمة الملوّنة لترى حكمها، وراجع موضعها في المصحف.</p>') +
      '<details><summary class="note">ما سمعه النموذج</summary><p class="ts-heard">' + esc(text || '—') + '</p></details>' +
      '<p class="note">تنبيه آلي تجريبي: قد يعدّ صوابا خطأ أو يفوته خطأ، خصوصا في مواضع ورش.</p>' + toolsHTML());
    bindTools();
  }
  /* v2.20.0 — خيار تظليل الأخطاء، وسجل جلسات التسميع، وملاحظات المقطع */
  function LSget(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function LSset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function segKey() { var H = window.__HIFZ, it = H && H.curItem ? H.curItem() : null; return it ? it.s1 + ':' + it.a1 + '-' + it.s2 + ':' + it.a2 : ''; }
  function segLabel() { var H = window.__HIFZ; return H && H.curLabel ? H.curLabel() : ''; }
  function logSession(r) {
    var L = LSget('mk_tslog', []); L.push({ t: Date.now(), k: segKey(), l: segLabel(), n: r.n, m: r.miss, s: r.sub, ms: r.ms || 0 });
    if (L.length > 400) L = L.slice(L.length - 400); LSset('mk_tslog', L);
    if (MK.act) MK.act('s', 1);
  }
  function hlOn() { return LSget('mk_tsopt', { hl: 1 }).hl !== 0; }
  function applyHl() { var b = $('hrBody'); if (b) b.classList.toggle('ts-nohl', !hlOn()); }
  function fmtD(t) { var d = new Date(t); return d.getDate() + '/' + (d.getMonth() + 1) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function toolsHTML() {
    var k = segKey(), L = LSget('mk_tslog', []).filter(function (x) { return x.k === k; }).slice(-8).reverse(), notes = LSget('mk_segnotes', {});
    return '<div class="ts-tools"><label class="ts-sw"><input type="checkbox" id="tsHl"' + (hlOn() ? ' checked' : '') + '> تظليل الأخطاء</label></div>' +
      '<details class="ts-acc"' + (L.length ? '' : '') + '><summary>🕘 سجل التسميع لهذا المقطع (' + L.length + ')</summary>' +
      (L.length ? '<ul class="ts-log">' + L.map(function (x) { var e = x.m + x.s; return '<li><span>' + fmtD(x.t) + '</span><b class="' + (e ? 'bad' : 'good') + '">' + (e ? (x.m ? 'متروك ' + x.m : '') + (x.m && x.s ? ' · ' : '') + (x.s ? 'مختلف ' + x.s : '') : '✓ بلا خطأ') + '</b><small>' + x.n + ' كلمة</small></li>'; }).join('') + '</ul>' : '<p class="note">لا جلسات بعد.</p>') + '</details>' +
      '<details class="ts-acc"' + (notes[k] ? ' open' : '') + '><summary>✍ ملاحظاتي على المقطع</summary><textarea class="field" id="tsNote" rows="3" placeholder="مواضع تحتاج مراجعة، متشابهات، تنبيهات…">' + esc(notes[k] || '') + '</textarea></details>';
  }
  function bindTools() {
    applyHl();
    var c = $('tsHl'); if (c) c.onchange = function () { LSset('mk_tsopt', { hl: c.checked ? 1 : 0 }); applyHl(); };
    var n = $('tsNote'); if (n) n.oninput = function () { var o = LSget('mk_segnotes', {}), k = segKey(); if (!k) return; if (n.value.trim()) o[k] = n.value; else delete o[k]; LSset('mk_segnotes', o); };
  }
  function showTools() { if (st !== 'idle') return; panel(toolsHTML()); bindTools(); }

  /* ---------- test (aperçu seulement) : #tstest=jz:2:1:5 ---------- */
  function selfTest(spec) {
    var p = spec.split(':'), q = p[0], s = +p[1], a1 = +p[2], a2 = +p[3];
    var out = document.createElement('pre'); out.id = 'tsTest'; out.style.cssText = 'white-space:pre-wrap;direction:rtl;background:#fff;border:2px solid #0b3d2e;padding:8px;margin:8px;font-size:14px';
    document.body.insertBefore(out, document.body.firstChild);
    function log(t) { out.textContent += t + '\n'; }
    var base = q === 'ab' ? 'https://everyayah.com/data/warsh/warsh_Abdul_Basit_128kbps/' : 'https://everyayah.com/data/warsh/warsh_yassin_al_jazaery_64kbps/';
    log('TEST ' + spec);
    Promise.all([MK.loadAll(), fetch('/data/warsh2hafs.json').then(function (r) { return r.json(); })]).then(function (R) {
      var rows = R[0], map = R[1], refRows = rows.filter(function (r) { return r[1] === s && r[2] >= a1 && r[2] <= a2; });
      var nums = []; refRows.forEach(function (r) { var hs = q === 'ab' ? [r[2]] : ((map[s] && map[s][r[2]]) || [r[2]]); hs.forEach(function (h) { if (nums.indexOf(h) < 0) nums.push(h); }); });
      log('files: ' + nums.join(','));
      return Promise.all(nums.map(function (h) { return fetch(base + String(s).padStart(3, '0') + String(h).padStart(3, '0') + '.mp3').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(to16k); })).then(function (pcs) {
        var len = pcs.reduce(function (x, y) { return x + y.length; }, 0), all = new Float32Array(len), o = 0; pcs.forEach(function (x) { all.set(x, o); o += x.length; });
        log('audio s: ' + (len / 16000).toFixed(1));
        refList = []; refRows.forEach(function (a) { ayaWordsLite(a).forEach(function (w, i) { var z = sk(w); if (z) refList.push({ k: a[1] + ':' + a[2], i: i, w: w, s: z }); }); });
        onResult = function (r) { log('ms: ' + r.ms + '\nheard: ' + r.text + '\nwords: ' + r.n + ' miss: ' + r.miss.join(' / ') + '\nsub: ' + r.sub.join(' / ') + '\nextra: ' + r.extra + '\nDONE'); };
        W().postMessage({ type: 'run', audio: all }, [all.buffer]);
      });
    }).catch(function (e) { log('ERR ' + (e && e.message || e)); });
    var oldMsg = onMsg; worker = null; W();
    worker.onmessage = function (e) { if (e.data.type === 'progress') return; if (e.data.type === 'error') log('ERR ' + e.data.msg); oldMsg(e); };
  }
  function ayaWordsLite(a) {
    var t = String(a[3]).replace(/ /g, ' ').trim().replace(/\s*[٠-٩]+$/, '');
    return t.split(/\s+/).filter(function (w) { return /[ء-يے]/.test(w); });
  }
  var TSPEC = (location.search.match(/[?&]tstest=([^&]+)/) || location.hash.match(/tstest=([^&]+)/) || [])[1];
  if (TSPEC) setTimeout(function () { selfTest(decodeURIComponent(TSPEC)); }, 800);

  window.__TASMEE = { sk: sk, sim: sim, buildRef: buildRef, toggle: toggle, cancel: cancel, refresh: btn, tools: showTools, applyHl: applyHl, _align: align, _sk: sk };
})();
