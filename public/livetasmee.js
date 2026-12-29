/* MAMINA-Khatma — التسميع المباشر (v2.29.0، تجريبي)
   تجلس أمام الهاتف وتقرأ من حفظك دون لمس : الآيات مستورة بالعرض العادي، وتظهر كلمةً كلمة كلما تعرّف عليها،
   ويتحرك النص مع قراءتك. عند الخطأ : نغمتا تنبيه، ووميض أحمر للشاشة، واهتزاز حيث يسمح الهاتف.
   التعرّف بخدمة التعرّف على الكلام في المتصفح (Web Speech API) : يحتاج إلى الإنترنت، ويُرسَل الصوت إلى خدمة Apple أو Google.
   لا يحفظ التطبيق الصوت. التسميع غير المباشر (داخل الهاتف) يبقى كما هو.
   المطابقة : محاذاة كاملة لكل ما سُمع منذ بداية الجلسة مع الآيات في كل مرة، لأن الخدمة تعيد كتابة نصها وتصحّحه أثناء القراءة.
   v2.30.0 : محرّك واحد تستعمله شاشتان عبر «محوّل» : شاشة الحفظ، والمصحف (الورد والمصحف العادي، بكل أوضاع العرض). */
(function () {
  var MK = window.__MK; if (!MK) return;
  var $ = function (id) { return document.getElementById(id); };
  var toast = MK.toast, esc = MK.esc;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var LANGS = ['ar-SA', 'ar-EG', 'ar'], langI = 0, STABLE = 900;
  /* v2.34.0 — أندرويد : خدمة Chrome فيه تختلف عن Safari والحاسوب (انظر fold) */
  var ANDROID = /Android/i.test(navigator.userAgent || '');
  var LOG = [], logT = 0, gotAny = false, settledAt = false, trailN = 0, gotM = false, empty = 0, netTry = 0, sawInt = false, lastRes = 0, chimeAt = 0, chipT = 0;
  var on = false, lostF = false, rec = null, ref = [], n = 0, q = 0, qS = 0, hypOff = 0, T = '', ALTS = [], lastChg = 0, tick = null, t0 = 0, restarts = 0;
  var stt = [], beeped = {}, heard = [], lastHeard = '', AD = null, live = false, CAP = null;
  /* stt[i] : 0 لم تُسمع، 1 سُمعت، 2 رمادي (كلمة واحدة لم تُسمع)، 3 أحمر (متروك)، 4 برتقالي (أُظهرت بعد قراءة لا تطابق) */
  function TS() { return window.__TASMEE; }
  function mode() { var m = MK.LS.get('mk_lt_mode'); return m === 'mid' || m === 'strict' ? m : 'easy'; }
  /* v2.36.0 — محرّكان : خدمة المتصفح (Apple/Google)، أو المحرّك القرآني داخل الهاتف (qengine.js) إن اختاره المستخدم */
  function QE() { return window.__QE; }
  function wantQ() { return !!(QE() && QE().supported() && (QE().want() || !SR)); } /* حيث لا خدمة تعرّف في المتصفح فالمحرّك وحده */
  function useQ() { return wantQ() && QE().ready(); }
  function engine() { return useQ() ? QE().SR : SR; }
  function supported() { return !!SR || !!(QE() && QE().supported()); }
  /* يجهّز المحرّك القرآني قبل البدء (تنزيل أول مرة، أو فتح من الهاتف)، ثم ينتظر لمسة : شرط الميكروفون في Safari */
  function ensure(go) {
    if (!wantQ() || QE().ready()) { go(); return; }
    var first = !QE().had();
    MK.openModal('🎙 المحرّك القرآني', '<p>' + (first ? 'يُنزَّل المحرّك مرة واحدة (نحو 55 ميغابايت، ويُفضَّل Wi‑Fi)، ثم يبقى في هاتفك. صوتك لا يخرج من الهاتف.' : 'يُجهَّز المحرّك من ذاكرة الهاتف…') + '</p><div class="ts-bar"><i id="qeB" style="width:0"></i></div><p class="note" id="qeS"></p><button class="btn primary" id="qeGo" style="width:100%">' + (first ? 'نزّل المحرّك' : 'لحظات…') + '</button>' + (SR ? '<button class="btn ghost" id="qeNo" style="width:100%;margin-top:8px">تابع هذه المرة بخدمة الهاتف</button><p class="note">خدمة الهاتف تُرسل صوتك إلى Apple أو Google لتحويله إلى نص. ويبقى اختيارك «المحرّك القرآني» للمرات القادمة.</p>' : ''));
    var b = $('qeGo'), run = function () {
      b.disabled = true; b.textContent = 'لحظات…';
      QE().load(function (p) { if (!$('qeB')) return; var f = Math.round((p.fraction || 0) * 100); if (p.stage === 'reference') return; if (p.stage === 'warmup') { $('qeS').textContent = 'يجهّز المحرّك…'; return; } $('qeB').style.width = f + '%'; $('qeS').textContent = p.stage === 'runtime' ? 'ينزّل ملفات التشغيل… ' + f + '%' : (p.fromCache ? 'يفتح من ذاكرة الهاتف… ' : 'ينزّل… ') + f + '%'; })
        .then(function () { if (!$('qeGo') || $('modal').hidden) return; $('qeB').style.width = '100%'; $('qeS').textContent = '✓ المحرّك جاهز'; b.disabled = false; b.textContent = '▶ ابدأ'; b.onclick = function () { MK.closeModal(); go(); }; },
          function (e) { log('qe-load', String(e && e.message || e).slice(0, 120)); if (!$('qeGo')) return; $('qeS').textContent = 'تعذّر تجهيز المحرّك. تحقّق من الاتصال ومن مساحة الهاتف، ثم أعد المحاولة؛ ما نُزّل من الملفات محفوظ.'; b.disabled = false; b.textContent = 'أعد المحاولة'; b.onclick = run; });
    };
    b.onclick = run; if ($('qeNo')) $('qeNo').onclick = function () { MK.closeModal(); QE().once(); MK.LS.set('mk_lt_ok', '1'); go(); }; if (!first) run();
  }
  function standalone() { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } }

  /* ===== التطبيع : هيكل الكلمة (دون تشكيل ولا ألف ولا همز)، ثم توحيد الحروف المتقاربة في النطق.
     الكلمة القصيرة (حرفان) تُطابَق مطابقة تامة، حتى لا تُحسب كلمة مكان أخرى ===== */
  var PH = { 'ذ': 'ز', 'ث': 'س', 'ص': 'س', 'ظ': 'ض', 'ط': 'ت', 'ق': 'ك', 'ح': 'ه', 'ة': 'ه', 'ى': 'ي' };
  function nz(w) {
    var s = TS() ? TS().sk(w) : String(w), o = '';
    for (var i = 0; i < s.length; i++) o += PH[s[i]] || s[i];
    return o || s;
  }
  function lev(a, b) { var m = a.length, k = b.length, p = [], c, i, j; for (j = 0; j <= k; j++) p[j] = j; for (i = 1; i <= m; i++) { c = [i]; for (j = 1; j <= k; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[k]; }
  function ok(h, r) {
    if (!h || !r) return false; if (h === r) return true;
    var L = Math.max(h.length, r.length), d = lev(h, r), md = mode();
    if (L <= 2) return false;
    var th = md === 'strict' ? 0.75 : md === 'mid' ? 0.62 : 0.5;
    return 1 - d / L >= th;
  }
  /* الدمج والفصل أشدّ : كلمتان سُمعتا كلمة واحدة (أو العكس) تُقبلان بتشابه 80% فأكثر */
  function ok2(h, r) { if (!h || !r) return false; var L = Math.max(h.length, r.length); return 1 - lev(h, r) / L >= 0.8; }
  function tokens(t) { return String(t || '').split(/\s+/).map(nz).filter(Boolean); }

  /* ===== محاذاة كاملة : تطابق، أو استبدال، أو كلمة متروكة، أو كلمة زائدة، أو كلمتان في المصحف سُمعتا كلمة واحدة، أو العكس ===== */
  function align(R, H) {
    var a = R.length, b = H.length, INF = 1e9, D = [], B = [], i, j, v;
    for (i = 0; i <= a; i++) { D[i] = new Array(b + 1).fill(INF); B[i] = new Array(b + 1).fill(null); }
    D[0][0] = 0;
    function up(ii, jj, c, t) { if (ii <= a && jj <= b && v + c < D[ii][jj]) { D[ii][jj] = v + c; B[ii][jj] = [i, j, t]; } }
    for (i = 0; i <= a; i++) for (j = 0; j <= b; j++) {
      v = D[i][j]; if (v >= INF) continue;
      if (i < a && j < b) { var g = ok(H[j], R[i]); up(i + 1, j + 1, g ? 0 : 1.6, g ? 'm' : 's'); }
      if (i < a) up(i + 1, j, 1, 'd');
      if (j < b) up(i, j + 1, 1, 'x');
      if (i + 1 < a && j < b && ok2(H[j], R[i] + R[i + 1])) up(i + 2, j + 1, 0.1, 'm2');
      if (i < a && j + 1 < b && ok2(H[j] + H[j + 1], R[i])) up(i + 1, j + 2, 0.1, 'mh');
    }
    /* ما لم يصل إليه القارئ بعد لا يُحسب : أفضل نهاية بعد استهلاك كل ما سُمع */
    var best = 0, bc = INF;
    for (i = 0; i <= a; i++) { var c0 = D[i][b]; if (c0 < bc - 1e-9 || (Math.abs(c0 - bc) < 1e-9 && i > best)) { bc = c0; best = i; } }
    var match = {}, lastM = -1, lastHm = -1; i = best; j = b;
    while (i > 0 || j > 0) {
      var s = B[i][j]; if (!s) break;
      if (s[2] === 'm') { match[s[0]] = 1; lastM = Math.max(lastM, s[0]); lastHm = Math.max(lastHm, s[1]); }
      else if (s[2] === 'm2') { match[s[0]] = 1; match[s[0] + 1] = 1; lastM = Math.max(lastM, s[0] + 1); lastHm = Math.max(lastHm, s[1]); }
      else if (s[2] === 'mh') { match[s[0]] = 1; lastM = Math.max(lastM, s[0]); lastHm = Math.max(lastHm, s[1] + 1); }
      i = s[0]; j = s[1];
    }
    return { match: match, lastM: lastM, trailX: b - 1 - lastHm };
  }

  /* ===== التنبيهات : صوت يعمل ولو كان الهاتف صامتا (عنصر صوت، وجلسة الصوت «تشغيل وتسجيل»)، ووميض الشاشة، والاهتزاز ===== */
  var SND = {};
  function wavURL(seq) {
    var sr = 22050, dur = 0, k; seq.forEach(function (s) { dur = Math.max(dur, s[1] + s[2]); }); var N = Math.ceil((dur + 0.05) * sr);
    var buf = new ArrayBuffer(44 + N * 2), v = new DataView(buf);
    function w(o, s) { for (var x = 0; x < s.length; x++) v.setUint8(o + x, s.charCodeAt(x)); }
    w(0, 'RIFF'); v.setUint32(4, 36 + N * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, N * 2, true);
    for (k = 0; k < N; k++) { var t = k / sr, x = 0; seq.forEach(function (s) { var u = t - s[1]; if (u >= 0 && u < s[2]) x += Math.sin(2 * Math.PI * s[0] * u) * Math.min(1, u / 0.01) * Math.min(1, (s[2] - u) / 0.04) * s[3]; }); v.setInt16(44 + k * 2, Math.max(-1, Math.min(1, x)) * 32000, true); }
    return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  }
  function prepAlerts() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch (e) { }
    if (!SND.err) {
      SND.err = new Audio(wavURL([[440, 0, 0.2, 0.9], [330, 0.24, 0.32, 0.9]]));
      SND.aya = new Audio(wavURL([[880, 0, 0.12, 0.35]]));
      SND.done = new Audio(wavURL([[660, 0, 0.16, 0.6], [880, 0.17, 0.16, 0.6], [1175, 0.34, 0.32, 0.6]]));
    }
    /* فتح الصوت داخل لمسة المستخدم (شرط Safari) */
    Object.keys(SND).forEach(function (k) { var a = SND[k]; try { a.muted = true; var p = a.play(); if (p && p.then) p.then(function () { a.pause(); a.currentTime = 0; a.muted = false; }).catch(function () { a.muted = false; }); else { a.pause(); a.muted = false; } } catch (e) { } });
  }
  function play(k) { if (AD && AD.silent) return; if (!ANDROID && on && !useQ()) chimeAt = Date.now(); var a = SND[k]; if (!a) return; try { a.muted = false; a.currentTime = 0; var p = a.play(); if (p && p.catch) p.catch(function () { }); } catch (e) { } }
  function screenFlash() { var f = $('ltFlash'); if (!f) { f = document.createElement('div'); f.id = 'ltFlash'; f.className = 'lt-flash'; document.body.appendChild(f); } f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  function haptic() {
    try { if (navigator.vibrate && navigator.vibrate([80, 60, 80])) return; } catch (e) { }
    try { var l = $('ltHap'); if (!l) { l = document.createElement('label'); l.id = 'ltHap'; l.setAttribute('aria-hidden', 'true'); l.style.cssText = 'position:fixed;left:-200px;top:0;width:1px;height:1px;overflow:hidden;opacity:0'; var i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; l.appendChild(i); document.body.appendChild(l); } l.click(); setTimeout(function () { l.click(); }, 150); } catch (e) { }
  }
  /* v2.30.0 — أُلغي وميض فلاش الكاميرا بطلب Pr Ahmed (الفلاش في الخلف لا يُرى)؛ يكفي وميض الشاشة الأحمر */
  function alertErr() { if (AD && AD.silent) return; play('err'); screenFlash(); haptic(); }

  /* ===== العرض ===== */
  function el(i) { var r = ref[i]; return r && r.el && r.el.isConnected ? r.el : null; }
  function paint(i, s) {
    if (stt[i] === s) return; stt[i] = s; var e = el(i); if (!e) return;
    e.classList.remove('t-miss', 't-hint', 't-soft');
    if (s >= 1) e.classList.add('rev');
    if (s === 2) e.classList.add('t-soft'); else if (s === 3) e.classList.add('t-miss'); else if (s === 4) e.classList.add('t-hint');
    if (AD && AD.onPaint) AD.onPaint(e, s);
  }
  function follow(i) {
    var e = el(Math.max(0, Math.min(n - 1, i))), b = AD && AD.body(); if (!e || !b) return;
    if (AD.follow && AD.follow(e) === true) return;
    var br = b.getBoundingClientRect(), y = e.getBoundingClientRect().top - br.top + b.scrollTop, target = Math.max(0, y - b.clientHeight * 0.33);
    if (Math.abs(target - b.scrollTop) > 6) b.scrollTo({ top: target, behavior: 'smooth' });
  }
  /* لمس كلمة بالإصبع أثناء التسميع : تظهر هي وما قبلها، ويُكمل التسميع من بعدها */
  function jumpEl(e) {
    if (!on || !e) return; var i = e._li; if (i == null || i < q) return;
    for (var x = q; x <= i; x++) if (stt[x] === 0) paint(x, 1);
    q = i + 1; qS = q; hypOff = tokens(T).length; status(); if (q >= n) finish(true);
  }

  /* ===== التحديث : تُعاد المحاذاة كاملة في كل مرة؛ ولا يُحكم بالترك إلا بعد سماع كلمتين بعدها واستقرار النص.
     الكلمة المعلَّمة إذا سُمعت بعد تصحيح الخدمة تُرفع عنها العلامة ===== */
  function update(settle) {
    if (AD && AD.hold && AD.hold()) return; /* v2.31.0 — وضع الصلاة : لا متابعة أثناء الانتظار */
    var H = tokens(T).slice(hypOff, CAP == null ? undefined : Math.max(hypOff, CAP)); if (!H.length || q >= n) return;
    var W = Math.min(n, qS + Math.ceil(H.length * 1.5) + 8), R = [], i;
    for (i = qS; i < W; i++) R.push(ref[i].s);
    var A = align(R, H), L = A.lastM >= 0 ? qS + A.lastM : qS - 1;
    var altW = []; ALTS.forEach(function (t) { altW = altW.concat(tokens(t)); });
    if (mode() === 'easy' || (AD && AD.noJudge)) byLetters(R, H, A); /* v2.35.0 */
    trailN = A.trailX; if (A.lastM >= 0) gotM = true;
    if (locate(H, A)) { trailN = 0; gotM = true; return; }
    var q0 = q;
    for (i = qS; i <= L; i++) {
      var hit = A.match[i - qS] || altW.some(function (w) { return ok(w, ref[i].s); });
      if (hit && stt[i] !== 4) paint(i, 1);
    }
    if (L + 1 > q) q = L + 1;
    var alarm = false;
    if (settle && !(AD && AD.noJudge)) {
      var lim = L - 2, runs = [], cur = null, md = mode();
      for (i = qS; i <= lim; i++) {
        if (stt[i] === 0 || stt[i] === 2 || stt[i] === 3) { if (cur && cur.e === i - 1) cur.e = i; else { cur = { b: i, e: i }; runs.push(cur); } }
        else cur = null;
      }
      runs.forEach(function (r) {
        var len = r.e - r.b + 1, red = md === 'strict' || len >= 2 || (md === 'mid' && ref[r.b].s.length >= 3);
        for (var x = r.b; x <= r.e; x++) { if (red) paint(x, 3); else if (stt[x] === 0) paint(x, 2); }
        if (red && !beeped[r.b]) { beeped[r.b] = 1; alarm = true; }
      });
      /* قراءة لا تطابق : 3 كلمات مسموعة بعد آخر كلمة مطابقة لا تطابق شيئا ← تظهر الكلمة المطلوبة بالبرتقالي */
      if (A.trailX >= 3 && q < n && repeated(H.slice(-A.trailX))) { qS = q; hypOff += H.length; } /* v2.34.0 — أعاد كلمات قرأها قبل قليل : ليس خطأ */
      else if (A.trailX >= 3 && q < n) { paint(q, 4); alarm = true; q++; qS = q; hypOff += H.length; }
      if (alarm) alertErr();
      else for (i = q0; i < q - 1; i++) if (ref[i + 1] && ref[i + 1].k !== ref[i].k) { play('aya'); break; }
    }
    follow(q - 1); status();
    if (q >= n) finish(true);
  }

  /* v2.35.0 — حين لا تطابق الكلماتُ كلماتِ المصحف (تدمج الخدمة كلمتين أو تقطّع واحدة أو تخطئ حروفا) : تُقارن الحروف متصلة.
     فإن شابه المسموع كله ما بعد الموضع بنسبة 62% فأكثر عُدّ قراءةً له. في «متوسّط» و«دقيق» لا يُعمل به */
  function byLetters(R, H, A) {
    var hits = Object.keys(A.match).length; if (H.length < 2 || (hits / H.length >= 0.6 && A.trailX < 2)) return;
    var h = H.join(''), T = '', ends = [], i, j; if (h.length < 9 || h.length > 140) return;
    for (i = 0; i < R.length; i++) { T += R[i]; ends.push(T.length); }
    var m = h.length, nn = Math.min(T.length, m + 24), p = [], c; for (j = 0; j <= nn; j++) p[j] = j;
    for (i = 1; i <= m; i++) { c = [i]; for (j = 1; j <= nn; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (h[i - 1] === T[j - 1] ? 0 : 1)); p = c; }
    var b = 0; for (j = 1; j <= nn; j++) if (p[j] <= p[b]) b = j;
    if (1 - p[b] / Math.max(m, b) < 0.62) return;
    var L = -1; for (i = 0; i < R.length; i++) if (ends[i] <= b + 1) L = i; if (L < 0 || L < A.lastM) return;
    for (i = 0; i <= L; i++) A.match[i] = 1; A.lastM = L; A.trailX = 0;
  }
  /* v2.35.0 — هل يقرأ من موضع آخر ؟ في أول التسميع يُنتقل فورا؛ وبعد أن يستقرّ في موضعه لا يُنتقل إلا إن طالت القراءة في غيره،
     حتى لا يُحسب الخلط بين آيتين متشابهتين انتقالا (وهو خطأ حفظ يُنبَّه إليه) */
  function locate(H, A) {
    if (!AD || !AD.jump || !window.__FIND) return false;
    var hits = Object.keys(A.match).length, fitHere = hits / H.length;
    if (H.length < 3 || fitHere >= 0.55) { if (hits >= 5) settledAt = true; return false; }
    var tail = settledAt ? H.slice(-Math.max(0, A.trailX)) : H, F = window.__FIND, J = F.judge(F.find(tail)); var x = J.best;
    /* آية مكرّرة : إن كان أحد مواضعها فيما هو معروض أمامه فهو المقصود */
    if (J.state === 'many') { var here = J.list.filter(function (y) { return ref.some(function (r) { return r.k === y.endK; }); }); if (!here.length || settledAt) return false; var at = function (y) { for (var z = 0; z < n; z++) if (ref[z].k === y.endK) return z >= q ? z : z + 1e6; }; here.sort(function (a, b) { return at(a) - at(b); }); x = here[0]; } /* وإلا فأقربها بعده */
    else if (J.state !== 'one') return false;
    if (settledAt && (x.len < 32 || x.sim < 0.68)) return false;
    var c = -1, to = -1; for (var i = 0; i < n; i++) if (ref[i].k === x.endK) { c++; to = i; if (c >= x.endI) break; }
    if (to >= 0 && Math.abs(to - q) < 10) return false; /* قريب : تكفي المتابعة العادية */
    log('jump', x.endK + ' ' + x.sim.toFixed(2)); settledAt = true;
    if (to >= 0) { q = qS = Math.min(n, to + 1); hypOff = tokens(T).length; follow(q - 1); for (i = Math.max(0, to - (tail.length - 1)); i <= to; i++) paint(i, 1); status(); chip('✓ ' + F.label(x)); if (q >= n) finish(true); return true; }
    AD.jump(x); return true;
  }
  /* v2.36.0 — مع المحرّك القرآني : موضع كلمة في القائمة، وقربها من القارئ، وتعليم ما أكّد المحرّك أنه تُرك أو بُدّل */
  function idxQ(k, i) { var c = -1; for (var x = 0; x < n; x++) if (ref[x].k === k && ++c === i) return x; return -1; }
  function nearQ(w) { var x = idxQ(w.k, w.i); return x >= 0 && x >= q - 3 && x <= q + 25; }
  function markQ(k, i, w, cls) {
    if (!on || !AD || AD.noJudge || AD.silent) return; var x = idxQ(k, i); if (x < 0 || x >= q || stt[x] > 1) return;
    var md = mode(), alarm = true;
    if (cls === 'omitted_word') { var nb = stt[x - 1] === 2 || stt[x + 1] === 2; if (md === 'easy' && !nb) { paint(x, 2); alarm = false; } else { paint(x, 3); if (stt[x - 1] === 2) paint(x - 1, 3); if (stt[x + 1] === 2) paint(x + 1, 3); } }
    else if (cls === 'wrong_word') paint(x, 4); else if (cls === 'skipped_passage') paint(x, 3); else return;
    if (alarm && !beeped[x]) { beeped[x] = 1; alertErr(); } status();
  }
  function repeated(H) {
    var R = [], i; for (i = Math.max(0, q - H.length - 12); i < q; i++) R.push(ref[i].s); if (R.length < 3) return false;
    var A = align(R, H), m = Object.keys(A.match).length; return m >= 3 && m >= H.length * 0.6;
  }
  function status() { HZ.status(AD === HZ && on); if (AD && AD !== HZ && AD.status) AD.status(on, Math.min(q, n), n); }
  /* خيار الدقّة : تُرسم في أي مكان (أدوات الحفظ، ونافذة البدء في المصحف) */
  function optsHTML() {
    return engHTML() + '<label>الدقّة <select class="field lt-mode"><option value="easy">متسامح</option><option value="mid">متوسّط</option><option value="strict">دقيق</option></select></label>' +
      '';
  }
  function engHTML() {
    if (!QE() || !QE().supported()) return ''; var w = wantQ() || !SR;
    return '<div class="qe-pick"><b>محرّك التعرّف</b><div class="d-seg"><button type="button" data-eng="q"' + (w ? ' class="on"' : '') + '>قرآني، داخل الهاتف</button><button type="button" data-eng="b"' + (w ? '' : ' class="on"') + (SR ? '' : ' disabled') + '>خدمة الهاتف</button></div><p class="note">القرآني: مدرَّب على التلاوة، ولا يُرسل صوتك (نحو 55 ميغابايت مرة واحدة). وخدمة الهاتف: عربية عامة، وتُرسل الصوت إلى Apple أو Google.</p></div>';
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-eng]'); if (!b) return; QE().use(b.getAttribute('data-eng') === 'q'); b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); if ($('afSt') && !$('modal').hidden) window.__FIND.sheet(); /* «اتلُ آية» : يعيد الاستماع بالمحرّك المختار */ });
  function bindOpts(box) {
    var m = box.querySelector('.lt-mode'); if (!m) return;
    m.value = mode(); m.onchange = function () { MK.LS.set('mk_lt_mode', this.value); };
  }
  function btn() { status(); }

  /* ===== v2.34.0 — سجل تقني قصير (في الذاكرة فقط، لا يُرسل ولا يُحفظ) : ينسخه المستخدم بنفسه إن لم يعمل التسميع ===== */
  function log(t, d) { LOG.push(((Date.now() - logT) / 1000).toFixed(1) + ' ' + t + (d ? ' ' + d : '')); if (LOG.length > 220) LOG.splice(20, 1); }
  function report() { return 'MAMINA-Khatma ' + (MK.VERSION || '') + '\n' + navigator.userAgent + '\n' + (standalone() ? 'installed' : 'browser') + ' | lang ' + LANGS[langI] + ' | online ' + navigator.onLine + ' | ' + (AD ? AD.id || '?' : '-') + ' q' + q + '/' + n + '\n' + LOG.join('\n'); }
  function copyReport() {
    var t = report(), ok1 = function () { toast('نُسخ التقرير: ألصقه في رسالة'); };
    var alt = function () { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok1(); } catch (e) { toast('تعذّر النسخ', 'error'); } a.remove(); };
    try { navigator.clipboard.writeText(t).then(ok1, alt); } catch (e) { alt(); }
  }
  function reportBtn() { return '<button class="btn ghost" data-ltrep="1" style="width:100%;margin-top:8px">نسخ تقرير تقني للمطوّر</button><p class="note">فيه ما سمعته الخدمة ونوع الهاتف والمتصفح. لا يُرسل وحده.</p>'; }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-ltrep]')) copyReport(); });

  /* ===== سطر الحالة أثناء التسميع : يستمع، سمعتُ، أو سبب التعذّر ===== */
  function chip(t, bad) {
    var c = $('ltChip'); if (!on || (AD && AD.silent)) { if (c) c.hidden = true; return; }
    if (!c) { c = document.createElement('div'); c.id = 'ltChip'; c.className = 'lt-chip'; c.setAttribute('aria-live', 'off'); document.body.appendChild(c); }
    c.hidden = false; c.classList.toggle('bad', !!bad); c.textContent = t;
  }

  /* ===== v2.34.0 — جمع نتائج الخدمة في نص واحد.
     Safari والحاسوب : كل نتيجة جزء مستقل يُضاف إلى ما قبله.
     Chrome على أندرويد : يرسل كل مسودّة نتيجةً «نهائية» جديدة بثقة صفر، تعيد الكلام من أوله
     («إن»، «إن الذين»، «إن الذين كفروا»)؛ فجمعها كلها كان يكرّر الكلمات ويفسد المطابقة. هنا تحلّ المسودّة محل سابقتها ===== */
  function begins(a, b) { /* هل يبدأ b بكلمات a (بتسامح) ؟ : نسبة ما طابق من a */
    var m = 0, L = Math.min(a.length, b.length); if (!L) return 0;
    for (var i = 0; i < L; i++) { var x = a[i], y = b[i]; if (x === y || (Math.max(x.length, y.length) > 2 && 1 - lev(x, y) / Math.max(x.length, y.length) >= 0.6) || (i === a.length - 1 && y.indexOf(x) === 0)) m++; }
    return m / a.length;
  }
  function fold(res) {
    var segs = [], i;
    for (i = 0; i < res.length; i++) if (!res[i].isFinal) sawInt = true;
    for (i = 0; i < res.length; i++) {
      var r = res[i], t = r[0] ? r[0].transcript : '', G = [], c = r[0] && r[0].confidence; if (!String(t).trim()) continue;
      for (var g = 0; g < (r.length || 1); g++) if (r[g] && r[g].transcript) G.push(r[g].transcript);
      var x = { t: t, G: G, tk: ANDROID ? tokens(t) : null, settled: !!r.isFinal && (!ANDROID || sawInt || c > 0), fin: !!r.isFinal }, p = segs[segs.length - 1];
      if (ANDROID && p && p.fin && x.fin && x.tk.length) {
        var b = begins(p.tk, x.tk), longer = x.tk.length >= p.tk.length, drop;
        if (!p.settled) drop = x.settled ? b >= 0.34 || x.tk.length === p.tk.length : b >= 0.5 || (longer && b >= 0.34); /* مسودّة ← مسودّة أحدث أو النص المؤكَّد */
        else drop = (x.tk.length > p.tk.length && p.tk.length > 1 && b >= 0.99) || (x.tk.length === p.tk.length && p.tk.length > 2 && b >= 0.99);
        if (drop) { segs[segs.length - 1] = x; continue; }
      }
      segs.push(x);
    }
    return segs;
  }

  function fatal(title, msg) {
    if (AD && AD.onError && AD.onError(title, restarts) === true) return;
    stop(true); MK.openModal('🎙 توقّف التسميع', '<p>' + msg + '</p>' + reportBtn());
  }
  /* v2.35.0 — إملاء عام (لميزة «اتلُ آية») : cb(النص المتراكم، مؤكَّد)، st(الحالة، رسالة). يعيد دالة الإيقاف */
  function dictate(cb, st) {
    if (on) stop(true); if (useQ()) { QE().setSlow(1); QE().setNear(null); QE().setMark(null); QE().setLog(log); QE().setLost(function (end) { if (live2 && !end) st('lost'); }); QE().setSilent(null); QE().prepare(); } var live2 = true, sid = 0, r = null, acc = '', cur = '', fails = 0; LOG = []; logT = Date.now(); langI = 0;
    function go() {
      if (!live2) return; sid++; r = new (engine())(); var me = r; r.lang = LANGS[langI]; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1; sawInt = false;
      r.onstart = r.onaudiostart = function () { if (live2 && me === r) st('on'); };
      r.onresult = function (ev) { if (!live2 || me !== r) return; fails = 0; var S = fold(ev.results); if (!S.length) return; cur = S.map(function (x) { return x.t; }).join(' '); log('res', cur.slice(-70)); cb(acc + ' ' + cur, S[S.length - 1].settled, cur, sid); };
      r.onerror = function (ev) {
        var c = ev && ev.error; log('error', c); if (c === 'no-speech' || c === 'aborted') return;
        if (c === 'language-not-supported' && langI < LANGS.length - 1) { langI++; return; }
        if (c === 'network' && ++fails < 3) return;
        live2 = false; st('err', c === 'network' ? 'لا اتصال بخدمة الصوت. تحقّق من الإنترنت.' : c === 'audio-capture' ? 'الميكروفون مشغول بتطبيق آخر.' : /not-allowed/.test(c) ? 'لم يُسمح بالميكروفون أو بالتعرّف على الكلام. على الآيفون افتح التطبيق في Safari وفعّل «الإملاء».' : 'تعذّر الاستماع (' + c + ').');
      };
      r.onend = function () { if (!live2 || me !== r) return; acc = (acc + ' ' + cur).split(/\s+/).slice(-14).join(' '); cur = ''; setTimeout(go, 150); };
      try { r.start(); } catch (e) { if (++fails < 4) setTimeout(go, 500); else st('err', 'تعذّر تشغيل الاستماع.'); }
    }
    go(); return function () { live2 = false; try { r.onend = null; r.abort(); } catch (e) { } };
  }
  function renew(wait) { /* جلسة استماع جديدة من حيث وقف القارئ */
    if (!on) return; update(true); if (!on) return; heardPush(); T = ''; ALTS = []; qS = q; hypOff = 0; lastHeard = ''; live = false; sawInt = false; chimeAt = 0;
    if (AD && AD.onReset) AD.onReset();
    if (++restarts > (useQ() ? 5000 : 400) && !(AD && AD.keepAlive)) { stop(); return; }
    launch(wait, 0);
  }
  function launch(wait, tries) {
    setTimeout(function () {
      if (!on) return;
      try { rec = newRec(); rec.start(); log('start', LANGS[langI]); }
      catch (e) { log('start-throw', String(e && e.name || e)); if (AD && AD.onNeedTap) { AD.onNeedTap(); return; } if (tries < 4) launch(500 * (tries + 1), tries + 1); else fatal('start-failed', 'تعذّر تشغيل الاستماع. أوقف أي تطبيق آخر يستعمل الميكروفون، ثم أعد المحاولة.'); }
    }, wait == null ? 120 : wait);
  }
  function newRec() {
    var r = new (engine())(), had = false, err = ''; r.lang = LANGS[langI]; r.continuous = true; r.interimResults = true; r.maxAlternatives = 5; sawInt = false;
    r.onstart = r.onaudiostart = function (e) { if (r !== rec) return; log(e && e.type || 'listening'); if (lostF) { lostF = false; chip('● عاد الاستماع… أكمل القراءة'); } else if (!gotAny && empty < 3) chip('● يستمع… اقرأ'); if (AD && AD.onListen) AD.onListen(); }; /* v2.31.1 — حالة الاستماع الحقيقية */
    r.onspeechstart = function () { log('speech'); };
    r.onresult = function (ev) {
      if (r !== rec) return;
      var segs = fold(ev.results), L = ev.results[ev.results.length - 1]; if (!segs.length) return;
      var last = segs[segs.length - 1], alts = [], fin = last.settled;
      log('res', '#' + (ev.results.length - 1) + (L.isFinal ? 'F' : 'i') + (L[0] && L[0].confidence != null ? Math.round(L[0].confidence * 100) : '') + ' ' + String(L[0] && L[0].transcript || '').slice(-70));
      segs.forEach(function (x) { alts = alts.concat(x.G.slice(1)); });
      had = gotAny = true; empty = 0; netTry = 0; lastRes = Date.now(); chimeAt = 0;
      T = segs.map(function (x) { return x.t; }).join(' '); ALTS = alts; lastChg = Date.now(); live = true;
      if (AD && AD.onRaw) { AD.onRaw(tokens(T), fin, T, segs.map(function (x) { return x.G; })); if (!on) return; } /* v2.31.0 — الأوامر الصوتية (وضع الصلاة) */
      update(fin); if (fin) heardPush();
      /* v2.35.0 — يُعرض نص المصحف المطابق لا ما كتبته الخدمة العامة؛ وما لم يطابق يُعرض كما سُمع */
      if (on) chip(q > 0 && gotM && trailN < 2 ? '✓ ' + ref.slice(Math.max(0, q - 4), q).map(function (x) { return x.w; }).join(' ') : 'لم يطابق بعد: ' + T.trim().split(/\s+/).slice(-4).join(' '));
    };
    r.onerror = function (ev) {
      if (r !== rec) return;
      var c = err = ev && ev.error; log('error', c);
      if (c === 'no-speech' || c === 'aborted') return;
      /* v2.34.0 — لغة غير متاحة في هذا الهاتف : تُجرَّب العربية بصيغة أخرى قبل الاعتذار */
      if ((c === 'language-not-supported') && langI < LANGS.length - 1) { langI++; return; }
      /* انقطاع عابر للشبكة : يُعاد الاتصال ثلاث مرات قبل الإيقاف */
      if (c === 'network' && navigator.onLine !== false && netTry < 3) { netTry++; chip('انقطع الاتصال بخدمة الصوت… يعيد المحاولة', true); return; }
      if (AD && AD.onError && AD.onError(c, restarts) === true) return; /* v2.31.1 — وضع الصلاة يعرض الخطأ على شاشته */
      if ((c === 'not-allowed' || c === 'service-not-allowed') && AD && AD.keepAlive && restarts > 0) { live = false; if (AD.onNeedTap) AD.onNeedTap(); return; }
      if (c === 'not-allowed' || c === 'service-not-allowed') { stop(true); notAvail(c === 'service-not-allowed' || (standalone() && !ANDROID) ? 'svc' : 'perm'); return; }
      if (c === 'network') { fatal(c, 'التسميع المباشر يحتاج إلى الإنترنت، ولم نصل إلى خدمة الصوت. تحقّق من الاتصال ثم أعد المحاولة.'); return; }
      if (c === 'audio-capture') { fatal(c, 'لم يصل صوت من الميكروفون. قد يستعمله تطبيق آخر (مكالمة أو تسجيل). أغلقه ثم أعد المحاولة.'); return; }
      if (c === 'language-not-supported') { fatal(c, 'التعرّف على العربية غير متاح في هذا الهاتف.' + (ANDROID ? ' حدّث تطبيق Google و«خدمات الكلام من Google» من متجر Play، وأضف العربية إلى لغات الإدخال الصوتي، ثم أعد المحاولة.' : '')); return; }
    };
    r.onend = function () {
      if (!on || r !== rec) return; log('end');
      if (!had) { empty++; if (empty >= 3) chip(gotAny ? 'لا أسمع القراءة… ارفع صوتك قليلا أو قرّب الهاتف' : 'لم يصل كلام بعد… ارفع صوتك أو قرّب الهاتف', true); }
      renew(err === 'network' ? 1200 * netTry : empty > 6 ? 900 : 120);
    };
    return r;
  }
  function heardPush() { var t = T.trim(); if (!t || t === lastHeard) return; if (lastHeard && heard.length) heard[heard.length - 1] = t; else heard.push(t); lastHeard = t; }
  function notAvail(why) {
    var url = location.origin;
    MK.openModal('🎙 التسميع المباشر',
      '<p>' + (why === 'perm' ? 'لم يُسمح باستخدام الميكروفون أو بالتعرّف على الكلام. اسمح بهما من إعدادات الهاتف ثم أعد المحاولة.' :
        'خدمة التعرّف على الكلام غير متاحة هنا' + (standalone() ? ' داخل التطبيق المثبّت على الشاشة الرئيسية' : ' في هذا المتصفح') + '.') + '</p>' +
      (ANDROID ? '<p class="note">على أندرويد: استعمل متصفح Chrome محدّثا. اسمح بالميكروفون للموقع (المس الرمز الذي يسبق العنوان ← الأذونات)، ولتطبيق Chrome في إعدادات الهاتف. وتأكّد أن تطبيق Google و«خدمات الكلام من Google» مفعّلان ومحدّثان.</p>' :
        '<p class="note">على الآيفون: افتح التطبيق في Safari نفسه (لا من الأيقونة)، وتأكّد أن «الإملاء» مفعّل في: الإعدادات ← عام ← لوحة المفاتيح.</p>') +
      '<button class="btn primary" id="ltCopy" style="width:100%">📋 انسخ رابط التطبيق لفتحه في ' + (ANDROID ? 'Chrome' : 'Safari') + '</button>' + reportBtn() +
      (QE() && QE().supported() && !QE().want() ? '<button class="btn primary" id="ltUseQ" style="width:100%;margin-top:8px">استعمل المحرّك القرآني داخل الهاتف</button>' : '') +
      '<p class="note">ويبقى «التسميع» العادي (داخل الهاتف، بعد انتهاء القراءة) متاحا في كل الأحوال.</p>');
    if ($('ltUseQ')) $('ltUseQ').onclick = function () { QE().use(true); ensure(function () { toast('المحرّك جاهز: ابدأ التسميع'); }); };
    $('ltCopy').onclick = function () { try { navigator.clipboard.writeText(url).then(function () { toast('نُسخ الرابط: افتح ' + (ANDROID ? 'Chrome' : 'Safari') + ' والصقه'); }); } catch (e) { toast(url); } };
  }
  function consent(go) {
    if (wantQ() || MK.LS.get('mk_lt_ok') === '1') { go(); return; }
    MK.openModal('🎙 التسميع المباشر (تجريبي)',
      '<p>اجلس أمام الهاتف واقرأ المقطع من حفظك دون أن تلمسه. الآيات مستورة، وتظهر كلمةً كلمة كلما تعرّف عليها التطبيق، ويتحرك النص مع قراءتك.</p>' +
      '<ul class="ab-list"><li>عند الخطأ: نغمتا تنبيه، ووميض أحمر للشاشة، واهتزاز حيث يسمح الهاتف. وتظهر الكلمة المطلوبة <b style="color:#b42318">بالأحمر</b> (متروكة) أو <b style="color:#a76b00">بالبرتقالي</b> (قراءة لا تطابق).</li><li>الكلمة الواحدة التي لم تسمعها الخدمة بين كلمات مسموعة تظهر <b style="color:#7b8580">بالرمادي</b> دون تنبيه (في الدقّة «متسامح»).</li><li>نغمة خفيفة عند تمام كل آية، وثلاث نغمات عند تمام المقطع.</li></ul>' +
      '<p class="note"><b>الخصوصية:</b> يعمل بخدمة التعرّف على الكلام في المتصفح، فيحتاج إلى الإنترنت ويُرسَل صوتك أثناء التسميع إلى خدمة Apple (أو Google على أندرويد) لتحويله إلى نص. لا يحفظ التطبيق الصوت. أما «التسميع» العادي فيبقى داخل الهاتف دون إرسال.</p>' +
      '<p class="note">تجريبي: التعرّف مبنيّ على العربية العامة لا على رواية ورش، فقد يعدّ صوابا خطأ أو يفوته خطأ.</p>' +
      '<button class="btn primary" id="ltGo" style="width:100%">موافق، ابدأ</button>');
    $('ltGo').onclick = function () { MK.LS.set('mk_lt_ok', '1'); MK.closeModal(); go(); };
  }
  /* ===== محوّل شاشة الحفظ ===== */
  var HZ = {
    id: 'hifz',
    body: function () { return $('hrBody'); },
    setup: function () {
      var H = window.__HIFZ;
      return H.tsView(true).then(function () {
        var b = $('hrBody'), list = TS().buildRef(H.cur()).map(function (x) { return { k: x.k, w: x.w, el: b.querySelector('[data-k="' + x.k + '"] .w[data-i="' + x.i + '"]') }; });
        b.querySelectorAll('.w.t-miss,.w.t-sub,.w.t-hint,.w.t-soft').forEach(function (x) { x.classList.remove('t-miss', 't-sub', 't-hint', 't-soft'); });
        H.setHidden(true); b.classList.add('live'); if ($('hrReHide')) $('hrReHide').hidden = true; b.querySelectorAll('.rev').forEach(function (x) { x.classList.remove('rev'); }); b.scrollTop = 0;
        H.setFs(true);
        return { list: list, from: 0 };
      });
    },
    teardown: function () { var b = $('hrBody'); if (b) b.classList.remove('live'); },
    summary: function (html) { var H = window.__HIFZ; if (H) { H.setHidden(false); H.setFs(false); } var p = $('hdTsP'); if (p) p.innerHTML = html; },
    status: function (act) {
      var b = $('hdLt'); if (!b) return;
      b.classList.toggle('rec-on', act); b.innerHTML = act ? '■ إيقاف التسميع المباشر <small>' + Math.min(q, n) + '/' + n + '</small>' : '<svg class="ico"><use href="#i-mic"/></svg> التسميع المباشر';
      var e = $('hrEdge'); if (e) e.classList.toggle('lt-on', act);
      var o = $('hdLtO'); if (!o && b.parentNode) { o = document.createElement('div'); o.id = 'hdLtO'; o.className = 'hd-row lt-opts'; b.parentNode.insertAdjacentElement('afterend', o); }
      if (o && !o.firstChild) { o.innerHTML = optsHTML(); bindOpts(o); }
    }
  };
  function start(A) {
    AD = A || HZ;
    if (!TS()) return; LOG = []; logT = Date.now(); gotAny = false; settledAt = false; gotM = false; trailN = 0; if (AD.jump && window.__FIND) window.__FIND.ready().catch(function () { }); empty = 0; netTry = 0; chimeAt = 0;
    if (!supported()) { log('no-api'); notAvail('svc'); return; }
    if (wantQ() && !QE().ready()) { ensure(function () { start(A); }); return; }
    if (useQ()) { log('engine', 'quran'); QE().setSlow(AD.slow || 1); QE().setReading(AD.reading || null); QE().setLog(log); QE().setNear(nearQ); QE().setMark(markQ); QE().setLost(function (end) { if (!on) return; if (!end) { lostF = true; chip('انقطع الميكروفون… يعيد الاستماع', true); if (AD && AD.onLost) AD.onLost(); } }); QE().setSilent(function (end) { if (!on) return; if (AD && AD.onSilent) { AD.onSilent(end); return; } if (!end) { chip('لا يصل صوت بعد… يجرّب طريقة أخرى', true); return; } stop(true); MK.openModal('🎙 لا يصل صوت', '<p>' + window.__MIC.help() + '</p>' + reportBtn()); }); QE().prepare(); }
    prepAlerts(); /* داخل اللمسة */
    if (TS().cancel) try { TS().cancel(); } catch (e) { }
    var r0; try { r0 = newRec(); } catch (e) { notAvail('svc'); return; }
    Promise.resolve(AD.setup()).then(function (S) {
      if (!S) return;
      /* v2.36.1 — «۞» وما لا حروف فيه يُحذف من الكلمات : البداية هي أول كلمة باقية عند الموضع أو بعده (كان رقم العلامة القديم يؤخر البداية حتى 16 كلمة) */
      var all = S.list.filter(function (x) { return x.el; }), fi = -1;
      if (S.fromEl) all.some(function (x, i) { if (x.el === S.fromEl) { fi = i; return true; } return false; });
      ref = all.map(function (x, i) { x.s = nz(x.w); x.o = i; x.el._li = null; return x; }).filter(function (x) { return x.s; });
      ref.forEach(function (x, i) { x.el._li = i; }); n = ref.length;
      var from = Math.max(0, Math.min(n, S.from || 0));
      if (fi >= 0) { from = n; for (var w0 = 0; w0 < n; w0++) if (ref[w0].o >= fi) { from = w0; break; } }
      if (!n || from >= n) { toast('لا توجد كلمات مستورة بعد هذا الموضع', 'error'); if (AD.teardown) AD.teardown(); return; }
      q = from; qS = from; hypOff = 0; T = ''; ALTS = []; restarts = 0; beeped = {}; heard = []; lastHeard = ''; t0 = Date.now();
      stt = ref.map(function (x, i) { return i < from ? 1 : 0; });
      on = true; status(); follow(from);
      try { rec = r0; chip('يشغّل الميكروفون…'); rec.start(); log('start', LANGS[langI]); } catch (e) { log('start-throw', String(e && e.name || e)); if (AD && AD.onError && AD.onError('start-failed', 0) === true) return; on = false; status(); notAvail('svc'); return; }
      clearInterval(tick); tick = setInterval(function () { if (on && T && Date.now() - lastChg > STABLE) { lastChg = Infinity; update(true); }
        /* v2.34.0 — في Safari قد تصمت الخدمة دون إشعار بعد أن يعزف التطبيق نغمة : إن مضت 7 ثوانٍ بعدها دون كلام جُدّد الاستماع */
        if (on && chimeAt && Date.now() - chimeAt > 7000) { chimeAt = 0; log('watchdog'); var o = rec; rec = null; try { o.onend = null; o.abort(); } catch (e) { } renew(); }
      }, 300);
      if (AD.startToast !== null) toast(AD.startToast || 'اقرأ من حفظك… تظهر الكلمات مع قراءتك');
    });
  }
  function stop(silent) {
    var was = on; on = false; clearInterval(tick);
    if (rec) { try { rec.onend = null; rec.abort(); } catch (e) { } rec = null; }
    if (!useQ()) try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch (e) { } /* وللمحرّك القرآني : يعيدها mic.js بعد إغلاق الميكروفون */
    if (AD && AD.teardown) AD.teardown();
    if ($('ltChip')) $('ltChip').hidden = true;
    status();
    if (was && !silent) summary(false);
  }
  function finish(done) { if (!on) return; stop(true); if (done) play('done'); summary(done); }
  function counts() { var c = { red: 0, grey: 0, hint: 0 }; stt.forEach(function (s) { if (s === 3) c.red++; else if (s === 2) c.grey++; else if (s === 4) c.hint++; }); return c; }
  function summaryHTML(done) {
    var c = counts(), e = c.red + c.hint, s = Math.round((Date.now() - t0) / 1000), unit = AD.unit || (AD === HZ ? 'المقطع' : 'الورد المعروض');
    return '<div class="ts-panel"><p class="ts-sum">' + (done ? (e ? '✓ أتممت ' + unit + '، مع ' + e + ' تنبيه' : '✓ أتممت ' + unit + ' دون تنبيه') : 'توقّف التسميع المباشر عند الكلمة ' + Math.min(q, n) + ' من ' + n) +
      ' — ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + '</p>' +
      (c.red ? '<p class="note">بالأحمر: كلمات بدت متروكة (' + c.red + ').</p>' : '') + (c.hint ? '<p class="note">بالبرتقالي: مواضع لم تطابق فيها القراءة، فأُظهرت الكلمة المطلوبة (' + c.hint + ').</p>' : '') +
      (c.grey ? '<p class="note">بالرمادي: كلمات مفردة لم تسمعها الخدمة، دون تنبيه (' + c.grey + ').</p>' : '') +
      '<details><summary class="note">ما سمعه التطبيق</summary><p class="ts-heard">' + esc(heard.join(' … ') || '—') + '</p>' + reportBtn() + '</details>' +
      (gotAny ? '' : '<p class="note"><b>' + (useQ() ? 'لم تُعرف أي كلمة.' : 'لم تصل أي كلمة من خدمة الصوت.') + '</b> تحقّق من إذن الميكروفون والإنترنت.' + (ANDROID ? ' وعلى أندرويد استعمل Chrome.' : '') + '</p>' + reportBtn()) +
      '<p class="note">تنبيه آلي تجريبي، لا يحكم على التجويد.</p></div>';
  }
  function summary(done) { if (AD && AD.summary) AD.summary(summaryHTML(done), done); }
  /* toggle() لشاشة الحفظ؛ toggle(محوّل) للمصحف. البدء يكون داخل لمسة المستخدم (شرط الصوت والتعرّف في Safari) */
  function toggle(A) { if (on) { stop(); return; } var X = A || HZ; consent(function () { ensure(function () { start(X); }); }); }
  /* v2.36.1 — لا يبقى الميكروفون مفتوحا بعد مغادرة الشاشة : التسميع يتوقف إذا خرج المستخدم من التطبيق (وضع الصلاة يستأنف وحده عند العودة) */
  document.addEventListener('visibilitychange', function () { if (document.hidden && on && !(AD && AD.keepAlive)) stop(); });
  window.__LIVETS = { reportBtn: reportBtn, log: log, logStart: function (t) { LOG = []; logT = Date.now(); log(t); if (QE()) QE().setLog(log); },  _dbg: { nz: nz, ok: ok, align: align, fold: fold }, report: report, dictate: dictate, ensure: ensure, engHTML: engHTML, wantQ: wantQ, tokens: tokens, toggle: toggle, start: start, stop: stop, btn: btn, supported: supported, jumpEl: jumpEl, isOn: function () { return on; }, adapter: function () { return AD; },
    /* v2.31.0 — لوضع الصلاة : إسقاط ما سُمع قبل الآن من المحاذاة، والموضع، وإعادة الاستماع بلمسة */
    resync: function () { hypOff = tokens(T).length; qS = q; }, pos: function () { return q; }, ref: function (i) { return ref[i]; }, count: function () { return n; },
    setPos: function (i) { q = qS = Math.max(0, Math.min(n, i)); hypOff = tokens(T).length; }, listening: function () { return on && live; },
    restartRec: function () { if (!on) return; try { if (rec) { rec.onend = null; rec.abort(); } } catch (e) { } T = ''; ALTS = []; hypOff = 0; qS = q; if (AD && AD.onReset) AD.onReset(); sawInt = false; try { rec = newRec(); rec.start(); log('restart'); } catch (e) { } },
    follow: function (i) { follow(i); }, prep: prepAlerts,
    alignTo: function (cap) { var h = AD && AD.hold; if (AD) AD.hold = null; CAP = cap; try { update(true); } finally { CAP = null; if (AD) AD.hold = h; } },
    optsHTML: optsHTML, bindOpts: bindOpts, consented: function () { return MK.LS.get('mk_lt_ok') === '1'; }, setConsent: function () { MK.LS.set('mk_lt_ok', '1'); }, notAvail: notAvail, _state: function () { var c = counts(); return { on: on, q: q, n: n, red: c.red, grey: c.grey, hint: c.hint, T: T }; } };
})();
