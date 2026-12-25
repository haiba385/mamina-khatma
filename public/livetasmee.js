/* MAMINA-Khatma — التسميع المباشر (v2.29.0، تجريبي)
   تجلس أمام الهاتف وتقرأ من حفظك دون لمس : الآيات مستورة بالعرض العادي، وتظهر كلمةً كلمة كلما تعرّف عليها،
   ويتحرك النص مع قراءتك. عند الخطأ (كلمة متروكة أو قراءة لا تطابق) : نغمة تنبيه واهتزاز، وتظهر الكلمة المطلوبة ملوّنة.
   التعرّف بخدمة التعرّف على الكلام في المتصفح (Web Speech API) : يحتاج إلى الإنترنت، ويُرسَل الصوت إلى خدمة Apple أو Google.
   لا يحفظ التطبيق الصوت. التسميع غير المباشر (داخل الهاتف) يبقى كما هو. */
(function () {
  var MK = window.__MK; if (!MK) return;
  var $ = function (id) { return document.getElementById(id); };
  var toast = MK.toast, esc = MK.esc;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var on = false, rec = null, ref = [], q = 0, P = 0, T = '', lastChg = 0, tick = null, errs = { miss: 0, hint: 0 }, unm = 0, t0 = 0, restarts = 0, words = [];
  var LANG = 'ar-SA', STABLE = 900;
  function TS() { return window.__TASMEE; }
  function sk(w) { return TS() ? TS().sk(w) : String(w); }
  function sim(a, b) { return TS() ? TS().sim(a, b) : (a === b ? 1 : 0); }
  function ok(h, r) { var L = r.length; if (L <= 2) return h === r; return sim(h, r) >= (L === 3 ? 0.66 : 0.6); }
  function supported() { return !!SR; }
  function standalone() { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } }

  /* ===== الأصوات : نغمة خفيفة عند تمام الآية، ونغمتان منخفضتان عند الخطأ ===== */
  var AC = null;
  function tone(seq) {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
      var t = AC.currentTime;
      seq.forEach(function (n) { var o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = n[0]; g.gain.setValueAtTime(0.0001, t + n[1]); g.gain.exponentialRampToValueAtTime(n[3] || 0.25, t + n[1] + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + n[1] + n[2]); o.connect(g); g.connect(AC.destination); o.start(t + n[1]); o.stop(t + n[1] + n[2] + 0.05); });
    } catch (e) { }
  }
  function beepErr() { tone([[330, 0, 0.22, 0.35], [262, 0.26, 0.3, 0.35]]); try { if (navigator.vibrate) navigator.vibrate([60, 60, 60]); } catch (e) { } }
  function beepAya() { tone([[880, 0, 0.12, 0.12]]); }
  function beepDone() { tone([[660, 0, 0.15, 0.2], [880, 0.16, 0.15, 0.2], [1175, 0.32, 0.3, 0.2]]); }

  function el(i) { var r = ref[i]; var b = $('hrBody'); return r && b ? b.querySelector('[data-k="' + r.k + '"] .w[data-i="' + r.i + '"]') : null; }
  function show(i, cls) { var e = el(i); if (!e) return; e.classList.add('rev'); if (cls) e.classList.add(cls); }
  /* يتحرك النص مع القراءة : آخر كلمة ظاهرة في الثلث الأعلى من الشاشة */
  function follow(i) {
    var e = el(Math.max(0, i)), b = $('hrBody'); if (!e || !b) return;
    var br = b.getBoundingClientRect(), y = e.getBoundingClientRect().top - br.top + b.scrollTop, target = Math.max(0, y - b.clientHeight * 0.33);
    if (Math.abs(target - b.scrollTop) > 6) b.scrollTo({ top: target, behavior: 'smooth' });
  }
  /* مطابقة جشعة إلى الأمام : كل كلمة مسموعة تُقارن بالكلمة المنتظرة وما بعدها بقليل (3 كلمات) */
  function walk(hyp, from, commit) {
    var i = from, miss = [], u = commit ? unm : 0, hints = [];
    for (var x = 0; x < hyp.length && i < ref.length; x++) {
      var h = hyp[x], d = -1;
      for (var j = 0; j <= 3 && i + j < ref.length; j++) { if (ok(h, ref[i + j].s)) { d = j; break; } }
      if (d < 0 && i + 1 < ref.length && sim(h, ref[i].s + ref[i + 1].s) >= 0.7) { show(i); i++; d = 0; }
      if (d >= 0) { for (var m = i; m < i + d; m++) if (ref[m].s.length >= 3) miss.push(m); else show(m); show(i + d); i += d + 1; u = 0; }
      else { u++; if (commit && u >= 3) { hints.push(i); u = 0; } }
    }
    if (commit) unm = u;
    return { i: i, miss: miss, hints: hints };
  }
  function tokens(t) { return String(t || '').split(/\s+/).map(sk).filter(Boolean); }
  function commit() {
    words = tokens(T); if (P > words.length) P = words.length;
    if (P === words.length) return;
    var q0 = q, r = walk(words.slice(P), q, true); P = words.length;
    r.miss.forEach(function (m) { show(m, 't-miss'); errs.miss++; });
    r.hints.forEach(function (m) { show(m, 't-hint'); errs.hint++; });
    if (r.miss.length || r.hints.length) beepErr();
    if (r.hints.length) r.i = Math.max(r.i, r.hints[r.hints.length - 1] + 1);
    for (var a = q0; a < r.i; a++) if (ref[a + 1] && ref[a + 1].k !== ref[a].k && !(r.miss.length || r.hints.length)) { beepAya(); break; }
    q = r.i; follow(q - 1); status();
    if (q >= ref.length) finish(true);
  }
  function tentative() { var w = tokens(T); if (w.length > P) { var r = walk(w.slice(P), q, false); follow(r.i - 1); } }
  function status() {
    var b = $('hdLt'); if (b) { b.classList.toggle('rec-on', on); b.innerHTML = on ? '■ إيقاف التسميع المباشر <small>' + q + '/' + ref.length + '</small>' : '<svg class="ico"><use href="#i-mic"/></svg> التسميع المباشر'; }
    var e = $('hrEdge'); if (e) e.classList.toggle('lt-on', on);
  }
  function btn() { status(); }

  function newRec() {
    var r = new SR(); r.lang = LANG; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    r.onresult = function (ev) { var s = ''; for (var i = 0; i < ev.results.length; i++) s += ' ' + ev.results[i][0].transcript; T = s; lastChg = Date.now(); tentative(); var fin = ev.results[ev.results.length - 1].isFinal; if (fin) commit(); };
    r.onerror = function (ev) {
      var c = ev && ev.error;
      if (c === 'no-speech' || c === 'aborted') return;
      if (c === 'not-allowed' || c === 'service-not-allowed') { stop(true); notAvail(c === 'service-not-allowed' || standalone() ? 'svc' : 'perm'); return; }
      if (c === 'network') { stop(true); toast('التسميع المباشر يحتاج إلى الإنترنت', 'error'); return; }
      if (c === 'language-not-supported') { stop(true); toast('التعرّف على العربية غير متاح على هذا الجهاز', 'error'); return; }
    };
    r.onend = function () { if (!on) return; commit(); T = ''; P = 0; if (++restarts > 400) { stop(); return; } setTimeout(function () { if (on) try { rec = newRec(); rec.start(); } catch (e) { } }, 120); };
    return r;
  }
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
      '<ul class="ab-list"><li>عند الخطأ (كلمة متروكة، أو قراءة لا تطابق): نغمتا تنبيه واهتزاز، وتظهر الكلمة المطلوبة <b style="color:#b42318">بالأحمر</b> أو <b style="color:#a76b00">بالبرتقالي</b>.</li><li>نغمة خفيفة عند تمام كل آية، وثلاث نغمات عند تمام المقطع.</li></ul>' +
      '<p class="note"><b>الخصوصية:</b> يعمل بخدمة التعرّف على الكلام في المتصفح، فيحتاج إلى الإنترنت ويُرسَل صوتك أثناء التسميع إلى خدمة Apple (أو Google على أندرويد) لتحويله إلى نص. لا يحفظ التطبيق الصوت. أما «التسميع» العادي فيبقى داخل الهاتف دون إرسال.</p>' +
      '<p class="note">تجريبي: التعرّف مبنيّ على العربية العامة لا على رواية ورش، فقد يعدّ صوابا خطأ أو يفوته خطأ.</p>' +
      '<button class="btn primary" id="ltGo" style="width:100%">موافق، ابدأ</button>');
    $('ltGo').onclick = function () { MK.LS.set('mk_lt_ok', '1'); MK.closeModal(); go(); };
  }
  function start() {
    var H = window.__HIFZ; if (!H || !TS()) return;
    if (!supported()) { notAvail('svc'); return; }
    if (window.__TASMEE.cancel) try { window.__TASMEE.cancel(); } catch (e) { }
    H.tsView(true).then(function () {
      ref = TS().buildRef(H.cur()); if (!ref.length) { toast('لا توجد آيات في هذا المقطع', 'error'); return; }
      q = 0; P = 0; T = ''; unm = 0; restarts = 0; errs = { miss: 0, hint: 0 }; t0 = Date.now();
      var b = $('hrBody'); b.querySelectorAll('.w.t-miss,.w.t-sub,.w.t-hint').forEach(function (x) { x.classList.remove('t-miss', 't-sub', 't-hint'); });
      H.setHidden(true); b.classList.add('live'); if ($('hrReHide')) $('hrReHide').hidden = true; b.querySelectorAll('.rev').forEach(function (x) { x.classList.remove('rev'); }); b.scrollTop = 0;
      on = true; status(); H.setFs(true);
      try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { }
      try { rec = newRec(); rec.start(); } catch (e) { on = false; status(); notAvail('svc'); return; }
      clearInterval(tick); tick = setInterval(function () { if (on && T && Date.now() - lastChg > STABLE) commit(); }, 300);
      toast('اقرأ من حفظك… تظهر الكلمات مع قراءتك');
    });
  }
  function stop(silent) {
    var was = on; on = false; clearInterval(tick);
    if (rec) { try { rec.onend = null; rec.abort(); } catch (e) { } rec = null; }
    var b = $('hrBody'); if (b) b.classList.remove('live');
    status();
    if (was && !silent) summary(false);
  }
  function finish(done) { if (!on) return; stop(true); if (done) beepDone(); summary(done); }
  function summary(done) {
    var H = window.__HIFZ; if (H) { H.setHidden(false); H.setFs(false); }
    var n = ref.length, e = errs.miss + errs.hint, s = Math.round((Date.now() - t0) / 1000);
    var p = $('hdTsP'); if (!p) return;
    p.innerHTML = '<div class="ts-panel"><p class="ts-sum">' + (done ? (e ? '✓ أتممت المقطع، مع ' + e + ' تنبيه' : '✓ أتممت المقطع دون تنبيه') : 'توقّف التسميع المباشر عند الكلمة ' + q + ' من ' + n) +
      ' — ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + '</p>' +
      (errs.miss ? '<p class="note">بالأحمر: كلمات بدت متروكة (' + errs.miss + ').</p>' : '') + (errs.hint ? '<p class="note">بالبرتقالي: مواضع لم تطابق فيها القراءة، فأُظهرت الكلمة المطلوبة (' + errs.hint + ').</p>' : '') +
      '<p class="note">تنبيه آلي تجريبي، لا يحكم على التجويد.</p></div>';
  }
  function toggle() { if (on) stop(); else consent(start); }
  window.__LIVETS = { toggle: toggle, stop: stop, btn: btn, supported: supported, _state: function () { return { on: on, q: q, n: ref.length, errs: errs, T: T, P: P }; }, _feed: function (t, fin) { T = t; lastChg = Date.now(); tentative(); if (fin) commit(); } };
})();
