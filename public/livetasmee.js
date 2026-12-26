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
  var LANG = 'ar-SA', STABLE = 900;
  var on = false, rec = null, ref = [], n = 0, q = 0, qS = 0, hypOff = 0, T = '', ALTS = [], lastChg = 0, tick = null, t0 = 0, restarts = 0;
  var stt = [], beeped = {}, heard = [], lastHeard = '', AD = null, live = false, CAP = null;
  /* stt[i] : 0 لم تُسمع، 1 سُمعت، 2 رمادي (كلمة واحدة لم تُسمع)، 3 أحمر (متروك)، 4 برتقالي (أُظهرت بعد قراءة لا تطابق) */
  function TS() { return window.__TASMEE; }
  function mode() { var m = MK.LS.get('mk_lt_mode'); return m === 'mid' || m === 'strict' ? m : 'easy'; }
  function supported() { return !!SR; }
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
  function play(k) { if (AD && AD.silent) return; var a = SND[k]; if (!a) return; try { a.muted = false; a.currentTime = 0; var p = a.play(); if (p && p.catch) p.catch(function () { }); } catch (e) { } }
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
      if (A.trailX >= 3 && q < n) { paint(q, 4); alarm = true; q++; qS = q; hypOff += H.length; }
      if (alarm) alertErr();
      else for (i = q0; i < q - 1; i++) if (ref[i + 1] && ref[i + 1].k !== ref[i].k) { play('aya'); break; }
    }
    follow(q - 1); status();
    if (q >= n) finish(true);
  }

  function status() { HZ.status(AD === HZ && on); if (AD && AD !== HZ && AD.status) AD.status(on, Math.min(q, n), n); }
  /* خيار الدقّة : تُرسم في أي مكان (أدوات الحفظ، ونافذة البدء في المصحف) */
  function optsHTML() {
    return '<label>الدقّة <select class="field lt-mode"><option value="easy">متسامح</option><option value="mid">متوسّط</option><option value="strict">دقيق</option></select></label>' +
      '';
  }
  function bindOpts(box) {
    var m = box.querySelector('.lt-mode'); if (!m) return;
    m.value = mode(); m.onchange = function () { MK.LS.set('mk_lt_mode', this.value); };
  }
  function btn() { status(); }

  function newRec() {
    var r = new SR(); r.lang = LANG; r.continuous = true; r.interimResults = true; r.maxAlternatives = 5;
    r.onstart = r.onaudiostart = function () { if (AD && AD.onListen) AD.onListen(); }; /* v2.31.1 — حالة الاستماع الحقيقية */
    r.onresult = function (ev) {
      var s = '', alts = [], fin = false, groups = [];
      for (var i = 0; i < ev.results.length; i++) { var R0 = ev.results[i], G = []; s += ' ' + R0[0].transcript; for (var g = 0; g < (R0.length || 1); g++) if (R0[g] && R0[g].transcript) G.push(R0[g].transcript); groups.push(G); for (var a = 1; a < (R0.length || 1); a++) if (R0[a] && R0[a].transcript) alts.push(R0[a].transcript); if (i === ev.results.length - 1) fin = !!R0.isFinal; }
      T = s; ALTS = alts; lastChg = Date.now(); live = true;
      if (AD && AD.onRaw) { AD.onRaw(tokens(T), fin, T, groups); if (!on) return; } /* v2.31.0 — الأوامر الصوتية (وضع الصلاة) */
      update(fin); if (fin) heardPush();
    };
    r.onerror = function (ev) {
      var c = ev && ev.error;
      if (c === 'no-speech' || c === 'aborted') return;
      if (AD && AD.onError && AD.onError(c, restarts) === true) return; /* v2.31.1 — وضع الصلاة يعرض الخطأ على شاشته */
      if ((c === 'not-allowed' || c === 'service-not-allowed') && AD && AD.keepAlive && restarts > 0) { live = false; if (AD.onNeedTap) AD.onNeedTap(); return; }
      if (c === 'not-allowed' || c === 'service-not-allowed') { stop(true); notAvail(c === 'service-not-allowed' || standalone() ? 'svc' : 'perm'); return; }
      if (c === 'network') { stop(true); toast('التسميع المباشر يحتاج إلى الإنترنت', 'error'); return; }
      if (c === 'language-not-supported') { stop(true); toast('التعرّف على العربية غير متاح على هذا الجهاز', 'error'); return; }
    };
    r.onend = function () { if (!on) return; update(true); heardPush(); T = ''; ALTS = []; qS = q; hypOff = 0; lastHeard = ''; live = false; if (AD && AD.onReset) AD.onReset(); if (++restarts > 400 && !(AD && AD.keepAlive)) { stop(); return; } setTimeout(function () { if (on) try { rec = newRec(); rec.start(); } catch (e) { if (AD && AD.onNeedTap) AD.onNeedTap(); } }, 120); };
    return r;
  }
  function heardPush() { var t = T.trim(); if (!t || t === lastHeard) return; if (lastHeard && heard.length) heard[heard.length - 1] = t; else heard.push(t); lastHeard = t; }
  function notAvail(why) {
    var url = location.origin;
    MK.openModal('🎙 التسميع المباشر',
      '<p>' + (why === 'perm' ? 'لم يُسمح باستخدام الميكروفون أو بالتعرّف على الكلام. اسمح بهما من إعدادات الهاتف ثم أعد المحاولة.' :
        'خدمة التعرّف على الكلام غير متاحة هنا' + (standalone() ? ' داخل التطبيق المثبّت على الشاشة الرئيسية' : ' في هذا المتصفح') + '.') + '</p>' +
      '<p class="note">على الآيفون: افتح التطبيق في Safari نفسه (لا من الأيقونة)، وتأكّد أن «الإملاء» مفعّل في: الإعدادات ← عام ← لوحة المفاتيح. وعلى أندرويد: Chrome.</p>' +
      '<button class="btn primary" id="ltCopy" style="width:100%">📋 انسخ رابط التطبيق لفتحه في Safari</button>' +
      '<p class="note">ويبقى «التسميع» العادي (داخل الهاتف، بعد انتهاء القراءة) متاحا في كل الأحوال.</p>');
    $('ltCopy').onclick = function () { try { navigator.clipboard.writeText(url).then(function () { toast('نُسخ الرابط: افتح Safari والصقه'); }); } catch (e) { toast(url); } };
  }
  function consent(go) {
    if (MK.LS.get('mk_lt_ok') === '1') { go(); return; }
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
    if (!TS()) return;
    if (!supported()) { notAvail('svc'); return; }
    prepAlerts(); /* داخل اللمسة */
    if (TS().cancel) try { TS().cancel(); } catch (e) { }
    var r0; try { r0 = newRec(); } catch (e) { notAvail('svc'); return; }
    Promise.resolve(AD.setup()).then(function (S) {
      if (!S) return;
      ref = S.list.filter(function (x) { return x.el; }).map(function (x, i) { x.s = nz(x.w); x.el._li = i; return x; }).filter(function (x) { return x.s; });
      ref.forEach(function (x, i) { x.el._li = i; }); n = ref.length;
      var from = Math.max(0, Math.min(n, S.from || 0));
      if (S.fromEl && S.fromEl._li != null) from = S.fromEl._li;
      if (!n || from >= n) { toast('لا توجد كلمات مستورة بعد هذا الموضع', 'error'); if (AD.teardown) AD.teardown(); return; }
      q = from; qS = from; hypOff = 0; T = ''; ALTS = []; restarts = 0; beeped = {}; heard = []; lastHeard = ''; t0 = Date.now();
      stt = ref.map(function (x, i) { return i < from ? 1 : 0; });
      on = true; status(); follow(from);
      try { rec = r0; rec.start(); } catch (e) { if (AD && AD.onError && AD.onError('start-failed', 0) === true) return; on = false; status(); notAvail('svc'); return; }
      clearInterval(tick); tick = setInterval(function () { if (on && T && Date.now() - lastChg > STABLE) { lastChg = Infinity; update(true); } }, 300);
      if (AD.startToast !== null) toast(AD.startToast || 'اقرأ من حفظك… تظهر الكلمات مع قراءتك');
    });
  }
  function stop(silent) {
    var was = on; on = false; clearInterval(tick);
    if (rec) { try { rec.onend = null; rec.abort(); } catch (e) { } rec = null; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch (e) { }
    if (AD && AD.teardown) AD.teardown();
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
      '<details><summary class="note">ما سمعه التطبيق</summary><p class="ts-heard">' + esc(heard.join(' … ') || '—') + '</p></details>' +
      '<p class="note">تنبيه آلي تجريبي، لا يحكم على التجويد.</p></div>';
  }
  function summary(done) { if (AD && AD.summary) AD.summary(summaryHTML(done), done); }
  /* toggle() لشاشة الحفظ؛ toggle(محوّل) للمصحف. البدء يكون داخل لمسة المستخدم (شرط الصوت والتعرّف في Safari) */
  function toggle(A) { if (on) { stop(); return; } var X = A || HZ; consent(function () { start(X); }); }
  window.__LIVETS = { _dbg: { nz: nz, ok: ok, align: align }, tokens: tokens, toggle: toggle, start: start, stop: stop, btn: btn, supported: supported, jumpEl: jumpEl, isOn: function () { return on; }, adapter: function () { return AD; },
    /* v2.31.0 — لوضع الصلاة : إسقاط ما سُمع قبل الآن من المحاذاة، والموضع، وإعادة الاستماع بلمسة */
    resync: function () { hypOff = tokens(T).length; qS = q; }, pos: function () { return q; }, ref: function (i) { return ref[i]; }, count: function () { return n; },
    setPos: function (i) { q = qS = Math.max(0, Math.min(n, i)); hypOff = tokens(T).length; }, listening: function () { return on && live; },
    restartRec: function () { if (!on) return; try { if (rec) { rec.onend = null; rec.abort(); } } catch (e) { } T = ''; ALTS = []; hypOff = 0; qS = q; if (AD && AD.onReset) AD.onReset(); try { rec = newRec(); rec.start(); } catch (e) { } },
    follow: function (i) { follow(i); }, prep: prepAlerts,
    alignTo: function (cap) { var h = AD && AD.hold; if (AD) AD.hold = null; CAP = cap; try { update(true); } finally { CAP = null; if (AD) AD.hold = h; } },
    optsHTML: optsHTML, bindOpts: bindOpts, consented: function () { return MK.LS.get('mk_lt_ok') === '1'; }, setConsent: function () { MK.LS.set('mk_lt_ok', '1'); }, notAvail: notAvail, _state: function () { var c = counts(); return { on: on, q: q, n: n, red: c.red, grey: c.grey, hint: c.hint, T: T }; } };
})();
