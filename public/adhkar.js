/* MAMINA-Khatma v2.7.0 — الأذكار (الصباح والمساء، الدعاء الجامع، الأدعية المأثورة) مع التلاوة الصوتية، المسبحة
   Source des textes : حصن المسلم (د. سعيد بن علي بن وهف القحطاني),
   transcription JSON Abdellah SELLAM (MIT), asellam/HisnElMuslim@872764c. */
'use strict';
(function () {
  var MK = window.__MK; if (!MK) return;
  var LS = MK.LS, esc = MK.esc, toast = MK.toast;
  var $ = function (id) { return document.getElementById(id); };
  var MORNING = 26, EVENING = 27;
  var data = null, dataP = null;

  function loadData() {
    if (data) return Promise.resolve(data);
    if (!dataP) dataP = fetch('/data/adhkar.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { /* v2.30.0 — الآيات داخل الأذكار بين القوسين المزخرفين ﴿ ﴾ بدل { } */ (j.chapters || []).forEach(function (c) { (c.i || []).forEach(function (it) { if (it.x) it.x = it.x.replace(/\{\s*/g, '\uFD3F').replace(/\s*\}/g, '\uFD3E'); }); }); data = j; return j; }).catch(function (e) { dataP = null; throw e; });
    return dataP;
  }
  function textHTML(t) {
    return esc(t).replace(/\n{2,}/g, '<br><br>').replace(/\n/g, '<br>');
  }
  function norm(t) {
    return String(t).replace(/[ً-ْٰـۖ-ۭ]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  }
  /* اهتزاز : Android عبر navigator.vibrate ؛ iPhone (Safari 17.4+/iOS 18) عبر نقر مفتاح <input switch> مخفي يحرّك محرك اللمس */
  var hapLab = null;
  function iosTap() {
    try {
      if (!hapLab) { hapLab = document.createElement('label'); hapLab.setAttribute('aria-hidden', 'true'); hapLab.style.cssText = 'position:fixed;left:-200px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
        var i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; hapLab.appendChild(i); document.body.appendChild(hapLab); }
      hapLab.click();
    } catch (e) { }
  }
  var deferHap = false, pendingHap = null;
  function vib(p) {
    try { if (navigator.vibrate && navigator.vibrate(p)) return; } catch (e) { }
    if (deferHap) { pendingHap = p; return; }
    var n = Array.isArray(p) ? Math.ceil(p.length / 2) : 1; iosTap();
    for (var k = 1; k < n; k++) setTimeout(iosTap, k * 140);
  }
  /* تنبيه صوتي قصير (نقرة دف ثم جرس) عند بلوغ الهدف — يعمل على كل الهواتف */
  var actx = null;
  function unlockAudio() { try { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; if (!actx) actx = new AC(); if (actx.state === 'suspended') actx.resume(); var b = actx.createBuffer(1, 1, 22050), src = actx.createBufferSource(); src.buffer = b; src.connect(actx.destination); src.start(0); } catch (e) { } }
  ['touchend', 'click'].forEach(function (ev) { document.addEventListener(ev, function once() { unlockAudio(); document.removeEventListener(ev, once, true); }, true); });
  function chime() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!actx) actx = new AC(); if (actx.state === 'suspended') actx.resume();
      var t = actx.currentTime;
      function tone(f, start, dur, vol, type) { var o = actx.createOscillator(), g = actx.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t + start); g.gain.setValueAtTime(0.0001, t + start); g.gain.exponentialRampToValueAtTime(vol, t + start + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur); o.connect(g); g.connect(actx.destination); o.start(t + start); o.stop(t + start + dur + 0.05); }
      tone(110, 0, 0.18, 0.5, 'triangle'); tone(70, 0, 0.22, 0.4, 'sine');
      tone(880, 0.16, 0.9, 0.22); tone(1320, 0.16, 0.7, 0.08);
    } catch (e) { }
  }
  function plural(n) { return n === 1 ? 'مرة واحدة' : n === 2 ? 'مرتان' : (n <= 10 ? n + ' مرات' : n + ' مرة'); }

  /* ================= navigation ================= */
  var SUB = { ward: 'ختمة القرآن الكريم', mushaf: 'المصحف · رواية ورش عن نافع', hifz: 'الحفظ والمراجعة', adhkar: 'الأذكار والأدعية المأثورة', tasbih: 'المسبحة' };
  var current = 'ward';
  function show(tab) {
    if (tab === 'duas') { seg = 'd'; tab = 'adhkar'; }
    if (!SUB[tab]) tab = 'ward';
    current = tab;
    document.body.setAttribute('data-tab', tab);
    ['ward', 'mushaf', 'hifz', 'adhkar', 'tasbih'].forEach(function (t) { $('v-' + t).hidden = t !== tab; });
    if (tab === 'hifz' && window.__HIFZ) window.__HIFZ.render();
    document.querySelectorAll('#tabbar .tab').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === tab); });
    $('hdrSub').textContent = SUB[tab];
    window.scrollTo(0, 0);
    if ($('adkCur')) $('adkCur').hidden = !(tab === 'adhkar' && (ACTIVE != null || PAUSE));
    try { adkFs(); } catch (e) { }
    if (tab === 'adhkar') renderAdhkar();
    if (tab === 'mushaf') MK.showMushaf($('mushafBox'));
    if (tab === 'tasbih') renderTasbih();
    if (tab !== 'tasbih') closeOver();
    if ($('tsbPause')) $('tsbPause').hidden = !(tab === 'tasbih' && TSB_PAUSE === curItem().id);
    if (tab === 'ward') renderQuick();
    if (!/iPhone|iPad|iPod/.test(navigator.userAgent) && !(/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) /* v2.40.1 — على آيفون يعيد تغيير العنوان طلب إذن الميكروفون (WebKit 215884) */
    try { history.replaceState(history.state, '', location.pathname + location.search + (tab === 'ward' ? '' : '#' + tab)); } catch (e) { }
  }
  document.querySelectorAll('#tabbar .tab').forEach(function (b) { b.onclick = function () { show(b.getAttribute('data-tab')); }; });
  document.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { show(b.getAttribute('data-go')); }; });

  /* ================= أذكار الصباح والمساء ================= */
  var adk = LS.json('mk_adhkar', null);
  function adkState() {
    /* v2.33.0 — يوم الأذكار يبدأ الثالثة ليلا لا منتصف الليل : فلا يُمحى عدّ أذكار المساء لمن أكملها بعد 12 (وأذكار المساء تبقى معروضة حتى الثالثة) */
    var today = MK.localISO(new Date(Date.now() - 3 * 36e5));
    if (!adk || typeof adk !== 'object' || adk.d !== today) { adk = { d: today, m: {}, e: {}, j: {} }; saveAdk(); }
    ['m', 'e', 'j'].forEach(function (x) { if (!adk[x] || typeof adk[x] !== 'object') adk[x] = {}; });
    return adk;
  }
  function saveAdk() { LS.set('mk_adhkar', JSON.stringify(adk)); }
  /* Heure du ‘asr (ombre = longueur de l'objet + ombre de midi), calculée pour Nouakchott. */
  function asrTime(d) {
    var lat = 18.0858, lng = -15.9785, rad = Math.PI / 180;
    var start = new Date(d.getFullYear(), 0, 0), n = Math.floor((d - start) / 864e5);
    var g = 2 * Math.PI / 365 * (n - 1);
    var eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    var dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    var noonUTC = 720 - 4 * lng - eq; /* minutes UTC */
    var alt = Math.atan(1 / (1 + Math.tan(Math.abs(lat * rad - dec))));
    var cosH = (Math.sin(alt) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
    var H = Math.acos(Math.max(-1, Math.min(1, cosH))) / rad;
    var t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0) + (noonUTC + 4 * H) * 6e4);
    return t;
  }
  function autoSeg() { var now = new Date(), h = now.getHours(); if (h < 3) return 'e'; var asr = window.__PT ? window.__PT.asr(now) : asrTime(now); return now < asr ? 'm' : 'e'; }
  window.__ASR = asrTime;
  var seg = null;
  var jamiCh = null;
  /* v2.13.0 — أذكار خاصة يضيفها المستخدم : {id, x, c, pos, seg: m | e | me | j}. يُحفظ تقدّم كل ذكر بمفتاح ثابت
     (رقمه في حصن المسلم، أو u+id للذكر الخاص) حتى لا يختلّ العدّ إذا أُضيف ذكر أو حُذف. */
  var own = LS.json('mk_adk_custom', []); if (!Array.isArray(own)) own = [];
  function saveOwn() { LS.set('mk_adk_custom', JSON.stringify(own)); }
  function ownFor(s) { return own.filter(function (o) { return o.seg === s || (o.seg === 'me' && (s === 'm' || s === 'e')); }).sort(function (a, b) { return (a.pos - b.pos) || (a.id - b.id); }); }
  function chapterOf(s) {
    var base;
    if (s === 'j') { if (!jamiCh) jamiCh = { t: 'دعاء جامع', i: data.jami.map(function (r) { var it = data.chapters[r[0]].i[r[1]]; return { x: it.x, c: 1, r: it.r, a: it.a }; }) }; base = jamiCh; }
    else base = data.chapters[s === 'm' ? MORNING : EVENING];
    var list = base.i.map(function (it, k) { return { x: it.x, c: it.c, r: it.r, a: it.a, key: k }; });
    ownFor(s).forEach(function (o) { var at = Math.max(0, Math.min(list.length, (parseInt(o.pos, 10) || list.length + 1) - 1)); list.splice(at, 0, { x: o.x, c: Math.max(1, parseInt(o.c, 10) || 1), r: '', a: null, key: 'u' + o.id, own: o.id }); });
    return { t: base.t, i: list };
  }
  function adkProgress(s) {
    var st = adkState()[s], ch = chapterOf(s), done = 0, skip = 0;
    ch.i.forEach(function (it) { if ((st[it.key] || 0) >= it.c) done++; else if (isDeferred(st, it)) skip++; });
    return { done: done, skip: skip, total: ch.i.length };
  }
  /* v2.18.0 — قراءة متتالية : الأذكار أو أدعية الباب نصا متصلا بملء الشاشة، بلا مصدر ولا عدّاد ولا أزرار ؛
     يبقى عدد التكرار صغيرا بعد الذكر، وبين الذكرين زخرفة خفيفة ؛ زر الحافة يُظهر الشريط (العنوان، حجم الخط، الإغلاق) */
  var CNT = { 2: 'مرتين', 3: 'ثلاثا', 4: 'أربعا', 5: 'خمسا', 6: 'ستا', 7: 'سبعا', 8: 'ثماني مرات', 9: 'تسعا', 10: 'عشرا', 100: 'مائة مرة' };
  function cntWord(c) { return c > 1 ? (CNT[c] || c + ' مرة') : ''; }
  var crFs = parseInt(LS.get('mk_crfs'), 10) || 22;
  /* v2.31.0 — «القراءة المتتالية» أداة لاختبار حفظ الأذكار والأدعية (طلب 25/12/2026) :
     شريط سفلي كشريط المصحف : «إخفاء» (المس الكلمة فيظهر ما قبلها)، و«تسميع» (التسميع المباشر بالمحرّك نفسه)،
     و«الحركة» (تحريك تلقائي بسرعة تُضبط)، و«Aa» (الخط والسرعة). كل ذكر يُعرض مرة واحدة ومعه عدده، ولا يُسمَّع العدد */
  var crSpd = parseInt(LS.get('mk_crspd'), 10) || 3, crAuto = null, crTitle = '';
  function crBodyEl() { return $('crBody'); }
  function crWords() { return [].slice.call(crBodyEl().querySelectorAll('.cr-p .mw')); }
  function crWordify() {
    crBodyEl().querySelectorAll('.cr-p').forEach(function (p, pi) {
      var walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT, null), nodes = [], t;
      while ((t = walk.nextNode())) if (!t.parentNode.closest('.cr-n')) nodes.push(t);
      nodes.forEach(function (tn) {
        var parts = tn.nodeValue.split(/(\s+)/), fr = document.createDocumentFragment();
        parts.forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w) || !/[\u0621-\u064A]/.test(w)) { fr.appendChild(document.createTextNode(w)); return; }
          var sp = document.createElement('span'); sp.className = 'mw'; sp.setAttribute('data-k', String(pi)); sp.textContent = w; fr.appendChild(sp);
        });
        tn.parentNode.replaceChild(fr, tn);
      });
    });
  }
  function crSetHide(on) {
    var b = crBodyEl(); b.classList.toggle('masked', on); b.querySelectorAll('.mw.rev').forEach(function (x) { x.classList.remove('rev'); });
    $('crHide').classList.toggle('on', on);
  }
  function crAutoStop() { if (crAuto) { cancelAnimationFrame(crAuto.raf); crAuto = null; } var bt = $('crMove'); if (bt) bt.classList.remove('on'); }
  function crAutoStart() {
    crAutoStop(); var b = crBodyEl(), last = 0, acc = 0; crAuto = {};
    var step = function (t) {
      if (!crAuto) return;
      if (last) { acc += (t - last) / 1000 * (8 + crSpd * 7); var px = Math.floor(acc); if (px) { acc -= px; b.scrollTop += px; } }
      last = t;
      if (b.scrollTop + b.clientHeight >= b.scrollHeight - 2) { crAutoStop(); toast('انتهت القراءة'); return; }
      crAuto.raf = requestAnimationFrame(step);
    };
    crAuto.raf = requestAnimationFrame(step); $('crMove').classList.add('on');
  }
  var CONT_LT = {
    id: 'adhkar', unit: 'القراءة',
    body: function () { return crBodyEl(); },
    setup: function () {
      crAutoStop(); if (!crBodyEl().classList.contains('masked')) crSetHide(true);
      var list = crWords().map(function (e) { return { el: e, w: e.textContent, k: e.getAttribute('data-k') }; }), fromEl = null;
      for (var i = 0; i < list.length; i++) if (!list[i].el.classList.contains('rev')) { fromEl = list[i].el; break; }
      crBodyEl().classList.add('live');
      return { list: list, fromEl: fromEl };
    },
    teardown: function () { crBodyEl().classList.remove('live'); },
    status: function (act, q, n) { var bt = $('crLive'); if (!bt) return; bt.classList.toggle('on', act); bt.querySelector('.d-l').textContent = act ? 'إيقاف' : 'تسميع'; },
    summary: function (html) {
      MK.openModal('🎙 نتيجة التسميع المباشر', html + '<div class="hd-row" style="margin-top:10px"><button class="btn primary sm" id="crLtAgain">🎙 أكمل من حيث وقفت</button><button class="btn sm" id="crLtShow">إظهار النص</button><button class="btn sm" id="crLtRe">ابدأ من الأول</button></div>');
      $('crLtAgain').onclick = function () { MK.closeModal(); window.__LIVETS.start(CONT_LT); };
      $('crLtShow').onclick = function () { MK.closeModal(); crSetHide(false); };
      $('crLtRe').onclick = function () { MK.closeModal(); crSetHide(true); crBodyEl().scrollTop = 0; window.__LIVETS.start(CONT_LT); };
    }
  };
  function crLiveSheet() {
    var L = window.__LIVETS; if (!L) return;
    if (L.isOn()) { L.stop(); return; }
    if (!L.supported()) { L.notAvail('svc'); return; }
    MK.openModal('🎙 تسميع «' + crTitle + '»',
      '<p>يُستر النص، ثم اقرأ من حفظك دون لمس الهاتف: تظهر كل كلمة حين تقرؤها، ويتحرك النص معك. كل ذكر مرة واحدة، والعدد المكتوب بجانبه لا يُقرأ.</p>' +
      '<ul class="ab-list"><li>عند الخطأ: نغمتا تنبيه، ووميض أحمر، واهتزاز حيث يسمح الهاتف؛ والكلمة المطلوبة بالأحمر أو بالبرتقالي.</li><li>إن نسيت: المس الكلمة التي وصلت إليها، فيظهر ما قبلها ويُكمل التسميع من بعدها.</li><li>للإيقاف: زرّ «إيقاف» في الشريط السفلي.</li></ul>' +
      '<div class="lt-opts" id="crLtO">' + L.optsHTML() + '</div>' +
      (L.consented() ? '' : '<p class="note"><b>الخصوصية (مع خدمة الهاتف وحدها):</b> تحتاج إلى الإنترنت، ويُرسَل صوتك أثناء التسميع إلى Apple أو Google لتحويله إلى نص. لا يحفظ التطبيق الصوت. أما المحرّك القرآني فلا يُرسل شيئا.</p>') +
      '<button class="btn primary" id="crLtGo" style="width:100%;margin-top:10px">▶ ابدأ' + (L.consented() ? '' : ' (موافق)') + '</button>');
    L.bindOpts($('crLtO'));
    $('crLtGo').onclick = function () { if (!L.wantQ()) L.setConsent(); MK.closeModal(); L.start(CONT_LT); };
  }
  function crAaSheet() {
    MK.openModal('Aa — القراءة',
      '<div class="d-row"><span>حجم الخط</span><span class="d-step"><button class="btn sm" id="crAaS">−</button><b id="crAaF">' + crFs + '</b><button class="btn sm" id="crAaB">+</button></span></div>' +
      '<div class="d-row"><span>سرعة الحركة</span><span class="d-step"><button class="btn sm" id="crAaV0">−</button><b id="crAaV">' + crSpd + '</b><button class="btn sm" id="crAaV1">+</button></span></div>' +
      '<p class="note">«الحركة» في الشريط السفلي تحرّك النص وحدها بهذه السرعة؛ المسها مرة أخرى للإيقاف. وفي «تسميع» يتحرك النص مع قراءتك.</p>');
    $('crAaS').onclick = function () { $('crS').click(); $('crAaF').textContent = crFs; };
    $('crAaB').onclick = function () { $('crB').click(); $('crAaF').textContent = crFs; };
    var sp = function (d) { crSpd = Math.max(1, Math.min(10, crSpd + d)); LS.set('mk_crspd', String(crSpd)); $('crAaV').textContent = crSpd; };
    $('crAaV0').onclick = function () { sp(-1); }; $('crAaV1').onclick = function () { sp(1); };
  }
  function crClose() {
    var el = $('cRead'); if (window.__LIVETS && window.__LIVETS.isOn() && window.__LIVETS.adapter() === CONT_LT) window.__LIVETS.stop(true);
    crAutoStop(); el.hidden = true; document.body.style.overflow = ''; document.body.classList.remove('cr-open'); if (crWake) { try { crWake.release(); } catch (e) { } crWake = null; }
  }
  function contOpen(title, items) {
    var el = $('cRead');
    if (!el) {
      el = document.createElement('div'); el.className = 'creader'; el.id = 'cRead'; el.hidden = true;
      var fb = function (id, ic, l) { return '<button class="rf-btn" id="' + id + '"><svg class="ico"><use href="#' + ic + '"/></svg><span class="d-l">' + l + '</span></button>'; };
      el.innerHTML = '<div class="cr-bar" id="crBar"><button class="icon-btn dark" id="crX" aria-label="إغلاق"><svg class="ico"><use href="#i-x"/></svg></button><b id="crT"></b><button class="icon-btn dark" id="crS" aria-label="تصغير الخط" hidden>ا-</button><button class="icon-btn dark" id="crB" aria-label="تكبير الخط" hidden>ا+</button><button class="icon-btn dark d-aa" id="crAa" aria-label="الخط والسرعة">Aa</button></div>' +
        '<div class="cr-body" id="crBody"></div>' +
        '<div class="r-foot cr-foot" id="crFoot">' + fb('crHide', 'i-eye', 'إخفاء') + fb('crLive', 'i-mic', 'تسميع') + fb('crMove', 'i-scroll', 'الحركة') + fb('crTop', 'i-undo', 'من الأول') + '</div>' +
        '<div class="cr-tip" id="crTip" hidden></div>' +
        '<button class="fs-edge" id="crEdge" aria-label="إظهار الشريط"><span>⚙</span></button>';
      document.body.appendChild(el);
      var size = function (d) { crFs = Math.max(16, Math.min(40, crFs + d)); LS.set('mk_crfs', String(crFs)); $('crBody').style.fontSize = crFs + 'px'; };
      $('crX').onclick = crClose;
      $('crS').onclick = function () { size(-2); }; $('crB').onclick = function () { size(2); };
      $('crAa').onclick = crAaSheet;
      $('crEdge').onclick = function () { var o = el.classList.toggle('crb'); $('crEdge').classList.toggle('open', o); };
      $('crHide').onclick = function () {
        if (window.__LIVETS && window.__LIVETS.isOn() && window.__LIVETS.adapter() === CONT_LT) window.__LIVETS.stop(true);
        var on = !crBodyEl().classList.contains('masked'); crSetHide(on);
        toast(on ? 'اقرأ من حفظك، ثم المس الكلمة التي وصلت إليها فيظهر كل ما قبلها' : 'النص ظاهر');
      };
      $('crLive').onclick = crLiveSheet;
      $('crMove').onclick = function () { if (crAuto) crAutoStop(); else { if (window.__LIVETS && window.__LIVETS.isOn()) { toast('الحركة تعمل وحدها في التسميع'); return; } crAutoStart(); } };
      $('crTop').onclick = function () { crAutoStop(); if (window.__LIVETS && window.__LIVETS.isOn() && window.__LIVETS.adapter() === CONT_LT) window.__LIVETS.stop(true); crBodyEl().querySelectorAll('.mw.rev,.mw.t-miss,.mw.t-hint,.mw.t-soft').forEach(function (x) { x.classList.remove('rev', 't-miss', 't-hint', 't-soft'); }); crBodyEl().scrollTop = 0; };
      /* الإصبع : في الإخفاء يُظهر الكلمة الملموسة وما قبلها؛ وفي التسميع يُكمل من بعدها */
      $('crBody').addEventListener('click', function (e) {
        var w = e.target.closest('.mw'); if (crAuto) { crAutoStop(); return; } if (!w || !crBodyEl().classList.contains('masked')) return;
        if (window.__LIVETS && window.__LIVETS.isOn() && window.__LIVETS.adapter() === CONT_LT) { window.__LIVETS.jumpEl(w); return; }
        var L = crWords(), i = L.indexOf(w); for (var x = 0; x <= i; x++) L[x].classList.add('rev');
      });
      $('crBody').addEventListener('touchstart', function () { if (crAuto) crAutoStop(); }, { passive: true });
    }
    crTitle = title; crAutoStop();
    $('crT').textContent = title;
    $('crBody').style.fontSize = crFs + 'px';
    $('crBody').innerHTML = items.map(function (it) { var w = cntWord(it.c); return '<p class="cr-p">' + textHTML(it.x) + (w ? ' <span class="cr-n">(' + w + ')</span>' : '') + '</p>'; }).join('<div class="cr-orn" aria-hidden="true">۞</div>');
    crWordify(); crSetHide(false);
    el.classList.add('crb'); $('crEdge').classList.add('open');
    el.hidden = false; el.scrollTop = 0; $('crBody').scrollTop = 0; document.body.style.overflow = 'hidden'; document.body.classList.add('cr-open');
    if (LS.get('mk_cr_tip') !== '1') {
      var tip = $('crTip'); tip.innerHTML = '<b>جديد:</b> اختبر حفظك هنا — «إخفاء» ثم المس الكلمة، أو «تسميع» واقرأ من حفظك، أو «الحركة» ليتحرك النص وحده. <button class="btn sm" id="crTipOk">فهمت</button>';
      tip.hidden = false; $('crTipOk').onclick = function () { tip.hidden = true; LS.set('mk_cr_tip', '1'); };
    }
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { crWake = w; }, function () { }); } catch (e) { }
  }
  var crWake = null;
  window.__CONT = { open: contOpen, word: cntWord, adapter: function () { return CONT_LT; }, close: crClose };
  function renderAdhkar() {
    if (!seg) seg = autoSeg();
    document.querySelectorAll('[data-adk]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-adk') === seg); });
    $('adkPane').hidden = seg === 'd'; $('duaPane').hidden = seg !== 'd';
    if (seg === 'd') { renderDuas(); return; }
    $('adkNote').textContent = seg === 'j' ? 'دعاء جامع مؤلَّف من أدعية نبوية ثابتة، مرتبة فقرة بعد فقرة. المس الفقرة بعد قراءتها ليُحفظ موضعك. وللاستماع والمصدر (من «حصن المسلم») والتراجع: اضغط مطوّلا على ⋯.' : 'المس بطاقة الذكر لعدّه. يُحفظ موضعك تلقائيا، ويبدأ العدّ من جديد كل يوم. وللاستماع والتراجع والتخطي والمصدر: اضغط مطوّلا على ⋯.';
    loadData().then(function () {
      var ch = chapterOf(seg), st = adkState()[seg];
      var h = '';
      /* v2.26.0 — المؤجّلة (المتخطّاة من أذكار المئة) تُعرض أولا بترتيبها الأصلي حتى تُؤدّى أو يدخل وقت الجلسة التالية */
      var card = function (it, k) {
        var n = Math.min(st[it.key] || 0, it.c), done = n >= it.c, sk = !done && isDeferred(st, it);
        return '<article class="dk' + (done ? ' done' : '') + (sk ? ' defer' : '') + (k === ACTIVE && !done ? ' dk-active' : '') + (it.own ? ' dk-own' : '') + '" data-k="' + k + '">' +
          '<div class="dk-top"><span class="dk-no">' + (k + 1) + '</span>' + (seg === 'j' && !it.own ? '' : '<span class="dk-cnt">' + plural(it.c) + '</span>') +
          (it.own ? '<span class="dk-tag">ذكر خاص</span>' : '') + (sk ? '<span class="dk-tag">مؤجّل</span>' : '') +
          /* v2.33.0 — نقطة واحدة للخيارات : لمسة قصيرة عليها تُحسب عدّة كبقية البطاقة، والضغط المستمر يفتح القائمة */
          '<button class="dk-more" data-more="' + k + '" aria-haspopup="dialog" aria-label="خيارات الذكر ' + (k + 1) + ' — اضغط مطوّلا"><svg viewBox="0 0 44 44" aria-hidden="true"><circle class="mr" cx="22" cy="22" r="18"/><circle class="md" cx="14" cy="22" r="2.4"/><circle class="md" cx="22" cy="22" r="2.4"/><circle class="md" cx="30" cy="22" r="2.4"/></svg></button></div>' +
          '<div class="dk-text">' + textHTML(it.x) + '</div>' +
          '<div class="dk-foot"><div class="dk-pills">' + pills(n, it.c) + '</div></div>' +
          '</article>';
      };
      var defs = [], rest = [];
      ch.i.forEach(function (it, k) { var done = (st[it.key] || 0) >= it.c; (!done && isDeferred(st, it) ? defs : rest).push([it, k]); });
      if (defs.length) h += '<div class="dk-defhead"><svg class="ico"><use href="#i-hourglass"/></svg> مؤجّلة — أدِّها حين تتيسّر</div>' + defs.map(function (x) { return card(x[0], x[1]); }).join('') + '<div class="dk-defhead rest">بقية الأذكار</div>';
      rest.forEach(function (x) { h += card(x[0], x[1]); });
      h += '<button class="card add-own" id="adkAdd">＋ إضافة ذكر خاص إلى ' + (seg === 'm' ? 'أذكار الصباح' : seg === 'e' ? 'أذكار المساء' : 'الدعاء الجامع') + '</button>';
      $('adkList').innerHTML = h;
      updAdkHead();
    }).catch(function () { $('adkList').innerHTML = '<div class="loading">تعذّر تحميل الأذكار. تحقق من الاتصال؛ بعد أول تحميل تعمل دون اتصال.</div>'; });
  }
  function pills(n, c) {
    if (c > 12) return '<span class="dk-num">' + n + ' / ' + c + '</span>';
    var s = ''; for (var i = 0; i < c; i++) s += '<i class="' + (i < n ? 'on' : '') + '"></i>'; return s;
  }
  function updAdkHead() {
    var p = adkProgress(seg);
    $('adkBar').style.width = Math.round(p.done / p.total * 100) + '%';
    $('adkCount').textContent = (p.done === p.total ? '✓ اكتمل ' : 'أتممت ') + p.done + ' من ' + p.total + (seg === 'j' ? ' فقرة' : ' ذكرا') + (p.skip ? ' · مؤجّلة ' + p.skip : '');
  }
  /* v2.26.0 — المؤجَّل صالح ما دامت الجلسة التي أُجِّل فيها قائمة (الصباح أو المساء بحسب الوقت) */
  function isDeferred(st, it) { var v = st['skip:' + it.key]; if (!v) return false; if (v === 1 || v === true) return true; return seg === 'j' || autoSeg() === v; }
  /* v2.26.0 — الذكر الجاري : بعد لمس ذكر تُحسب له كل لمسة في أي مكان من صفحة الأذكار حتى يكتمل، ثم ينتقل إلى التالي */
  var ACTIVE = null, quietUntil = 0;
  /* v2.27.0 — الوقفة : بعد اكتمال ذكر عدده 11 فأكثر لا تُحسب أي لمسة حتى يُضغط «▶ الذكر التالي» */
  var PAUSE = null, PAUSE_MIN = 11;
  /* الذكر التالي : أول ذكر غير مكتمل بعد الحالي في الترتيب العادي، ثم ما قبله، ثم المؤجّلة */
  function nextOpen(fromK) {
    var all = [].slice.call($('adkList').querySelectorAll('.dk'));
    var normal = all.filter(function (x) { return !x.classList.contains('defer'); });
    var open = function (x) { return !x.classList.contains('done'); };
    var kOf = function (x) { return +x.getAttribute('data-k'); };
    var after = normal.filter(function (x) { return open(x) && (fromK == null || kOf(x) > fromK); })[0];
    var before = normal.filter(function (x) { return open(x) && fromK != null && kOf(x) < fromK; })[0];
    var defs = all.filter(function (x) { return x.classList.contains('defer') && open(x); })[0];
    return after || before || defs || null;
  }
  function setActive(k) {
    ACTIVE = k; PAUSE = null;
    $('adkList').querySelectorAll('.dk-active').forEach(function (x) { x.classList.remove('dk-active'); });
    var el = k == null ? null : $('adkList').querySelector('.dk[data-k="' + k + '"]');
    if (el) el.classList.add('dk-active');
    var b = $('adkCur');
    if (!b) { b = document.createElement('div'); b.id = 'adkCur'; b.className = 'adk-cur'; b.innerHTML = '<span id="adkCurT"></span><button id="adkCurX">اختر ذكرا آخر</button>'; document.body.appendChild(b); $('adkCurX').onclick = function (e) {
        e.stopPropagation();
        if (PAUSE) { if (Date.now() < quietUntil) return; var nk = PAUSE.next; setActive(nk); var el2 = nk == null ? null : $('adkList').querySelector('.dk[data-k="' + nk + '"]'); if (el2) el2.scrollIntoView({ behavior: 'smooth', block: 'center' }); quietUntil = Date.now() + 350; return; }
        setActive(null); toast('المس الذكر الذي تريد أن تعدّه');
      }; }
    b.classList.remove('paused');
    b.hidden = k == null || document.body.getAttribute('data-tab') !== 'adhkar';
    $('adkCurX').textContent = 'اختر ذكرا آخر';
    if (k != null) $('adkCurT').textContent = 'العدّ للذكر ' + (k + 1) + ' — المس أي مكان';
    adkFs();
  }
  function showPause(doneK, next) {
    setActive(null);
    PAUSE = { done: doneK, next: next ? +next.getAttribute('data-k') : null };
    var b = $('adkCur'); b.classList.add('paused'); b.hidden = document.body.getAttribute('data-tab') !== 'adhkar';
    $('adkCurT').textContent = '✓ اكتمل الذكر ' + (doneK + 1) + ' — توقّف العدّ';
    $('adkCurX').textContent = '▶ الذكر التالي (' + (PAUSE.next + 1) + ')';
    adkFs();
  }
  /* v2.29.0 — الإخفاء هو الأصل في الأذكار أثناء العدّ : يُخفى شريط «العدّ للذكر» وشريط التبويبات، ويبقى لسان صغير على اليسار
     (لمسه لا يُحسب في العدّ) ومؤشر عدّ صغير. تبقى الوقفة الذهبية ظاهرة دائما، ويعود الإخفاء وحده بعد 10 ثوانٍ. */
  var aEdge = null, aMini = null, aAH = null;
  function adkFsUI() {
    if (aEdge) return;
    aEdge = document.createElement('button'); aEdge.id = 'adkEdge'; aEdge.className = 'fs-edge adk-edge'; aEdge.setAttribute('aria-label', 'إظهار شريط العدّ والتبويبات'); aEdge.hidden = true; aEdge.innerHTML = '<span>⚙</span>';
    aMini = document.createElement('div'); aMini.id = 'adkMini'; aMini.className = 'adk-mini'; aMini.hidden = true; aMini.setAttribute('aria-live', 'polite');
    document.body.appendChild(aEdge); document.body.appendChild(aMini);
    ['pointerdown', 'click'].forEach(function (ev) { aEdge.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    aEdge.addEventListener('click', function () { var on = document.body.classList.toggle('adk-fs'); aEdge.classList.toggle('open', !on); if (on) aAH.cancel(); else aAH.arm(); });
    aAH = MK.autoHide ? MK.autoHide({
      el: document.body,
      shown: function () { return counting() && !document.body.classList.contains('adk-fs'); },
      hide: function () { document.body.classList.add('adk-fs'); aEdge.classList.remove('open'); },
      ignore: function (t) { return !(t.closest && t.closest('#tabbar,#adkCur,#adkEdge')); }
    }) : { arm: function () { }, cancel: function () { } };
  }
  function counting() { return document.body.getAttribute('data-tab') === 'adhkar' && (ACTIVE != null || !!PAUSE) && seg !== 'd'; }
  function adkFs() {
    adkFsUI();
    var on = counting();
    aEdge.hidden = !on; if (!on) { document.body.classList.remove('adk-fs'); aEdge.classList.remove('open'); aMini.hidden = true; aAH.cancel(); return; }
    if (!document.body.classList.contains('adk-fs') && !aEdge.classList.contains('open')) document.body.classList.add('adk-fs');
    var it = ACTIVE != null ? chapterOf(seg).i[ACTIVE] : null, st = adkState()[seg] || {};
    aMini.hidden = !it; if (it) aMini.textContent = (st[it.key] || 0) + '/' + it.c;
  }
  function nudgePause() { var b = $('adkCur'); if (!b) return; b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); }
  function tapDhikr(k, delta) {
    var ch = chapterOf(seg), it = ch.i[k], st = adkState()[seg];
    var n = Math.max(0, Math.min(it.c, (st[it.key] || 0) + delta));
    if (n === (st[it.key] || 0)) return;
    if (delta < 0 && PAUSE && PAUSE.done === k) setActive(k);
    var was = (st[it.key] || 0) >= it.c;
    st[it.key] = n; saveAdk();
    var el = $('adkList').querySelector('.dk[data-k="' + k + '"]');
    var done = n >= it.c;
    if (done && !was && MK.act) MK.act('a', 1);
    el.classList.toggle('done', done);
    el.querySelector('.dk-pills').innerHTML = pills(n, it.c);
    updAdkHead(); adkFs();
    if (delta > 0) {
      vib(15);
      if (done) {
        vib([30, 40, 30]);
        quietUntil = Date.now() + 600; /* لمسة زائدة بعد الاكتمال لا تُحسب للذكر التالي */
        if (st['skip:' + it.key]) { delete st['skip:' + it.key]; saveAdk(); var y0 = window.scrollY; renderAdhkar(); window.scrollTo(0, y0); }
        var next = nextOpen(k);
        if (next && it.c >= PAUSE_MIN) { showPause(k, next); }
        else if (next) { setActive(+next.getAttribute('data-k')); setTimeout(function () { next.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 250); }
        else { setActive(null); toast(seg === 'm' ? 'تمّت أذكار الصباح — تقبّل الله' : seg === 'e' ? 'تمّت أذكار المساء — تقبّل الله' : 'تمّ الدعاء — تقبّل الله'); }
      }
    }
  }
  function deferDhikr(kk, on) {
    var it0 = chapterOf(seg).i[kk], st0 = adkState()[seg];
    if (on) st0['skip:' + it0.key] = seg === 'j' ? 1 : autoSeg(); else delete st0['skip:' + it0.key];
    if (ACTIVE === kk) setActive(null);
    saveAdk(); renderAdhkar();
    if (on) { setTimeout(function () { var nx = nextOpen(kk); if (nx && nx.getAttribute('data-k') != kk) { setActive(+nx.getAttribute('data-k')); nx.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, 200); toast('أُجِّل هذا الذكر إلى أعلى القائمة حتى تؤديه'); }
  }
  /* v2.33.0 (N28) — قائمة خيارات الذكر : استماع، تراجع، تخطٍّ، تعديل الذكر الخاص، المصدر. لا يظهر فيها إلا ما ينطبق */
  function dkSheet(k) {
    var it = chapterOf(seg).i[k]; if (!it) return;
    var st = adkState()[seg], n = Math.min(st[it.key] || 0, it.c), done = n >= it.c, sk = !done && isDeferred(st, it), h = '';
    function b(id, ic, t, sub) { return '<button class="dks-b" id="' + id + '"><span class="dks-i">' + ic + '</span><span><b>' + t + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span></button>'; }
    if (it.a) h += b('dksPlay', '<svg class="ico"><use href="#i-play"/></svg>', 'استماع', 'لإيقافه: زرّ الإيقاف في شريط الصوت');
    if (n > 0) h += b('dksUndo', '↶', 'تراجع عن عدّة واحدة', 'العدّ الآن ' + n + ' من ' + it.c);
    if (it.c >= 100 && !done) h += sk ? b('dksBack', '⤺', 'إعادة إلى مكانه', '') : b('dksSkip', '⤼', 'تخطٍّ الآن', 'يُؤجَّل إلى أعلى القائمة حتى تؤديه');
    if (it.own) h += b('dksEdit', '✎', 'تعديل الذكر الخاص', '');
    if (it.r) h += '<details class="dks-ref"><summary><span class="dks-i"><svg class="ico"><use href="#i-book"/></svg></span><b>المصدر</b></summary><p>' + textHTML(it.r) + '</p></details>';
    MK.openModal('خيارات الذكر ' + (k + 1), '<div class="dks">' + (h || '<p class="note">لا خيارات لهذا الذكر.</p>') + '</div>');
    var on = function (id, fn) { if ($(id)) $(id).onclick = fn; };
    on('dksPlay', function () { MK.closeModal(); playAdk(k, false); });
    on('dksUndo', function () { tapDhikr(k, -1); dkSheet(k); });
    on('dksSkip', function () { MK.closeModal(); deferDhikr(k, true); });
    on('dksBack', function () { MK.closeModal(); deferDhikr(k, false); });
    on('dksEdit', function () { MK.closeModal(); ownModal(it.own); });
  }
  window.__DK = { sheet: dkSheet };
  (function () {
    var HOLD = 480, T = null, btn = null, x0 = 0, y0 = 0, eat = 0;
    function off() { clearTimeout(T); T = null; if (btn) btn.classList.remove('hold'); btn = null; }
    $('adkList').addEventListener('pointerdown', function (e) {
      var m = e.target.closest('.dk-more'); off(); eat = 0; if (!m || (e.button && e.button !== 0)) return;
      btn = m; x0 = e.clientX; y0 = e.clientY; m.classList.add('hold');
      T = setTimeout(function () { var k = +m.getAttribute('data-more'); off(); eat = Infinity; vib(20); dkSheet(k); }, HOLD);
    });
    document.addEventListener('pointermove', function (e) { if (btn && Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 14) off(); }, { passive: true });
    /* رفع الإصبع بعد فتح القائمة لا يُحسب عدّة ولا يغلقها */
    ['pointerup', 'pointercancel'].forEach(function (ev) { document.addEventListener(ev, function () { off(); if (eat === Infinity) eat = Date.now() + 400; }, true); });
    window.addEventListener('click', function (e) {
      if (eat && Date.now() < eat) { eat = 0; e.preventDefault(); e.stopImmediatePropagation(); return; }
      var m = e.detail === 0 && e.target.closest && e.target.closest('.dk-more'); /* لوحة المفاتيح وقارئ الشاشة : لا ضغط مستمر فيهما */
      if (m && e.isTrusted) { e.preventDefault(); e.stopImmediatePropagation(); dkSheet(+m.getAttribute('data-more')); }
    }, true);
    $('adkList').addEventListener('contextmenu', function (e) { if (e.target.closest('.dk-more')) e.preventDefault(); });
  })();
  $('adkList').addEventListener('click', function (e) {
    if (e.target.closest('#adkAdd')) { ownModal(null); return; }
    var c = e.target.closest('.dk');
    if (PAUSE) { nudgePause(); return; }
    if (ACTIVE == null) { if (c && !c.classList.contains('done')) { setActive(+c.getAttribute('data-k')); tapDhikr(ACTIVE, 1); } return; }
    /* مع ذكر جارٍ يتولى المعالج العام العدّ (أي لمسة في أي مكان) */
  });
  /* أي لمسة في صفحة الأذكار تُحسب للذكر الجاري، ما عدا الأزرار والروابط والقوائم وشريط التبويب والنوافذ */
  document.addEventListener('click', function (e) {
    if (PAUSE && document.body.getAttribute('data-tab') === 'adhkar' && !e.target.closest('button, a, input, select, textarea, summary, details, label, #tabbar, header, .modal, #adkSeg, [data-adk], .dk')) { nudgePause(); return; }
    if (ACTIVE == null || document.body.getAttribute('data-tab') !== 'adhkar' || seg === 'd') return;
    if (!$('modal').hidden) return;
    if (!e.target.closest('.dk-more') && e.target.closest('button, a, input, select, textarea, summary, details, label, #tabbar, header, .adk-cur, .modal, #adkSeg, [data-adk]')) return;
    if (Date.now() < quietUntil) return;
    var it = chapterOf(seg).i[ACTIVE]; if (!it) { setActive(null); return; }
    /* v2.36.3 — أثناء العدّ بالصوت : لمس بطاقة أخرى يختارها ولا يُحسب على الجاري */
    var c = e.target.closest('.dk'); if (window.__DV && window.__DV.isOn() && c && !c.classList.contains('done') && +c.getAttribute('data-k') !== ACTIVE) { setActive(+c.getAttribute('data-k')); return; }
    tapDhikr(ACTIVE, 1);
  }, true);
  /* v2.26.0 — دوران الهاتف : يُهمل اللمس قليلا أثناءه، ويبقى الذكر الجاري أمامك */
  (function () {
    var lastW = innerWidth, lastH = innerHeight;
    function rot() {
      var land = innerWidth > innerHeight, was = lastW > lastH; lastW = innerWidth; lastH = innerHeight;
      if (land === was) return;
      quietUntil = Date.now() + 700; window.__TSB_QUIET = quietUntil;
      if (ACTIVE != null && document.body.getAttribute('data-tab') === 'adhkar') setTimeout(function () { var el = $('adkList').querySelector('.dk[data-k="' + ACTIVE + '"]'); if (el) el.scrollIntoView({ block: 'center' }); }, 350);
    }
    window.addEventListener('orientationchange', rot); window.addEventListener('resize', rot);
  })();
  function ownModal(id) {
    var o = null; own.forEach(function (x) { if (x.id === id) o = x; });
    var tg = o ? o.seg : seg, ch = chapterOf(seg), max = ch.i.length + (o ? 0 : 1);
    var pos = 0; if (o) ch.i.forEach(function (it, k) { if (it.own === o.id) pos = k + 1; }); else pos = max;
    var T = [['m', 'الصباح'], ['e', 'المساء'], ['me', 'الصباح والمساء'], ['j', 'الدعاء الجامع']];
    MK.openModal(o ? 'تعديل ذكر خاص' : 'إضافة ذكر خاص',
      '<label class="note">نص الذكر</label><textarea class="field own-x" id="owX" placeholder="اكتب الذكر كما تريد أن يظهر">' + esc(o ? o.x : '') + '</textarea>' +
      '<div class="row"><label>عدد التكرار</label><input class="field" style="width:110px" type="number" min="1" max="100000" inputmode="numeric" id="owC" value="' + (o ? o.c : 1) + '"></div>' +
      '<div class="row"><label>ترتيبه في القائمة</label><input class="field" style="width:110px" type="number" min="1" max="' + max + '" inputmode="numeric" id="owP" value="' + pos + '"></div>' +
      '<p class="note">1 = أول ذكر، 2 = الثاني… والحد الأقصى ' + max + ' (آخر القائمة).</p>' +
      '<div class="row"><label>يظهر في</label><div class="chips" id="owT">' + T.map(function (t) { return '<button class="chip' + (tg === t[0] ? ' on' : '') + '" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="reader-nav">' + (o ? '<button class="btn ghost" id="owDel">حذف</button>' : '<button class="btn ghost" id="owNo">إلغاء</button>') + '<button class="btn primary" id="owOk">حفظ</button></div>');
    $('owT').onclick = function (e) { var c = e.target.closest('[data-t]'); if (!c) return; tg = c.getAttribute('data-t'); $('owT').querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === c); }); };
    if ($('owNo')) $('owNo').onclick = MK.closeModal;
    if ($('owDel')) $('owDel').onclick = function () { MK.guard(function () { MK.confirmBox('حذف هذا الذكر الخاص؟', function () { own = own.filter(function (x) { return x.id !== o.id; }); saveOwn(); renderAdhkar(); toast('حُذف الذكر'); }, 'حذف'); }); };
    $('owOk').onclick = function () {
      var x = $('owX').value.trim(), c = Math.max(1, Math.min(100000, parseInt($('owC').value, 10) || 1)), p = Math.max(1, parseInt($('owP').value, 10) || max);
      if (!x) { toast('اكتب نص الذكر', 'error'); return; }
      /* le rang est relatif à la liste où il s'affiche : on le convertit en rang dans la liste de حصن المسلم + أذكار خاصة سابقة */
      if (o) { o.x = x; o.c = c; o.seg = tg; o.pos = p; } else { o = { id: Date.now(), x: x, c: c, pos: p, seg: tg }; own.push(o); }
      /* place exacte : les autres أذكار خاصة au même rang passent après celui-ci */
      own.forEach(function (y) { if (y !== o && y.seg === o.seg && y.pos >= p) y.pos = y.pos + 1; });
      saveOwn(); MK.closeModal(); if (tg !== seg && !(tg === 'me' && (seg === 'm' || seg === 'e'))) seg = tg === 'me' ? 'm' : tg; renderAdhkar(); toast('حُفظ الذكر');
    };
  }
  $('adkCont').onclick = function () { loadData().then(function () { var ch = chapterOf(seg); contOpen(seg === 'm' ? 'أذكار الصباح' : seg === 'e' ? 'أذكار المساء' : (ch.t || 'الدعاء الجامع'), ch.i); }); };
  document.querySelectorAll('[data-adk]').forEach(function (b) { b.onclick = function () { seg = b.getAttribute('data-adk'); setActive(null); renderAdhkar(); }; });
  $('adkReset').onclick = function () { MK.confirmBox('إعادة ' + (seg === 'm' ? 'أذكار الصباح' : seg === 'e' ? 'أذكار المساء' : 'الدعاء الجامع') + ' من البداية؟', function () { adkState()[seg] = {}; saveAdk(); renderAdhkar(); }, 'إعادة'); };

  /* ================= الأدعية المأثورة ================= */
  var fav = LS.json('mk_dua_fav', []); if (!Array.isArray(fav)) fav = [];
  var dprog = LS.json('mk_dua_prog', null);
  var CHIPS = [['★ المفضلة', '*fav'], ['الصلاة', 'الصلاة|التشهد|الركوع|السجود|الاستفتاح|السلام'], ['النوم', 'النوم|نام|تقلب|الفزع'], ['المسجد والأذان', 'المسجد|الأذان'], ['السفر', 'السفر|المسافر|الركوب|القرية'], ['الهم والكرب', 'الهم|الكرب|الحزن|العدو|السلطان|الدين'], ['المريض والميت', 'المريض|الميت|الجنازة|التعزية|القبر'], ['الطعام', 'الطعام|الصائم|الأكل|أفطر'], ['المطر والريح', 'المطر|الريح|الرعد|الاستسقاء|الهلال']];
  var duaFilter = '', duaChip = '';
  function saveFav() { LS.set('mk_dua_fav', JSON.stringify(fav)); }
  function renderDuas() {
    $('duaChips').innerHTML = CHIPS.map(function (c) { return '<button class="chip' + (duaChip === c[1] ? ' on' : '') + '" data-chip="' + esc(c[1]) + '">' + esc(c[0]) + '</button>'; }).join('');
    loadData().then(function () {
      var q = norm(duaFilter.trim()), h = '', shown = 0;
      if (!q && !duaChip) {
        h += '<button class="card goto-adk" data-go2="j"><svg class="ico"><use href="#i-hands"/></svg> دعاء جامع من الأدعية المأثورة</button>';
        h += '<button class="card goto-adk" data-go2="m"><svg class="ico"><use href="#i-sun"/></svg> أذكار الصباح والمساء مع العدّاد</button>';
        if (dprog && data.chapters[dprog.c]) h += '<button class="link resume-dua" data-open="' + dprog.c + '">↩ متابعة: ' + esc(data.chapters[dprog.c].t) + '</button>';
      }
      data.chapters.forEach(function (ch, ci) {
        if (ci === MORNING || ci === EVENING) return;
        var items = ch.i.map(function (it, ii) { return ii; });
        if (duaChip === '*fav') items = items.filter(function (ii) { return fav.indexOf(ci + ':' + ii) > -1; });
        else if (duaChip) { var re = new RegExp(norm(duaChip)); if (!re.test(norm(ch.t))) return; }
        if (q) {
          var tm = norm(ch.t).indexOf(q) > -1;
          if (!tm) items = items.filter(function (ii) { return norm(ch.i[ii].x).indexOf(q) > -1; });
        }
        if (!items.length) return;
        shown++;
        var open = !!q || duaChip === '*fav';
        h += '<details class="card dua-ch" data-ci="' + ci + '"' + (open ? ' open' : '') + '><summary><span>' + esc(ch.t) + '</span><small>' + items.length + '</small></summary>' +
          (items.length > 1 ? '<button class="pill-btn cr-open" data-cont="' + ci + '" data-items="' + items.join(',') + '"><svg class="ico"><use href="#i-list"/></svg> قراءة متتالية</button>' : '') +
          items.map(function (ii) { return duaItem(ci, ii); }).join('') + '</details>';
      });
      if (!shown) h += '<p class="note center">' + (duaChip === '*fav' ? 'لا توجد أدعية في المفضلة بعد. اضغط ☆ بجانب أي دعاء لإضافته.' : 'لا نتائج.') + '</p>';
      h += '<p class="note center">المصدر: حصن المسلم من أذكار الكتاب والسنة — د. سعيد بن علي بن وهف القحطاني.</p>';
      $('duaList').innerHTML = h;
    }).catch(function () { $('duaList').innerHTML = '<div class="loading">تعذّر تحميل الأدعية. تحقق من الاتصال.</div>'; });
  }
  function duaItem(ci, ii) {
    var it = data.chapters[ci].i[ii], key = ci + ':' + ii, f = fav.indexOf(key) > -1;
    return '<div class="dua">' +
      '<div class="dk-text">' + textHTML(it.x) + '</div>' +
      '<div class="dua-foot">' + (it.c > 1 ? '<span class="dk-cnt">' + plural(it.c) + '</span>' : '<span></span>') +
      '<span class="dua-act">' + (it.a ? '<button data-dplay="' + key + '" aria-label="استماع"><svg class="ico"><use href="#i-play"/></svg></button>' : '') + '<button data-copy="' + key + '" aria-label="نسخ">نسخ</button><button class="star' + (f ? ' on' : '') + '" data-fav="' + key + '" aria-label="المفضلة">' + (f ? '★' : '☆') + '</button></span></div>' +
      (it.r ? '<details class="dk-ref"><summary>المصدر</summary>' + textHTML(it.r) + '</details>' : '') + '</div>';
  }
  $('duaSearch').addEventListener('input', function (e) { duaFilter = e.target.value; clearTimeout(this._t); this._t = setTimeout(renderDuas, 180); });
  $('duaChips').addEventListener('click', function (e) { var c = e.target.closest('[data-chip]'); if (!c) return; var v = c.getAttribute('data-chip'); duaChip = duaChip === v ? '' : v; renderDuas(); });
  $('duaList').addEventListener('click', function (e) {
    var cr = e.target.closest('[data-cont]'); if (cr) { var c = data.chapters[+cr.getAttribute('data-cont')]; contOpen(c.t, cr.getAttribute('data-items').split(',').map(function (ii) { return c.i[+ii]; })); return; }
    var dp = e.target.closest('[data-dplay]'); if (dp) { var pp = dp.getAttribute('data-dplay').split(':'), di = data.chapters[+pp[0]].i[+pp[1]]; playList([{ a: di.a, t: data.chapters[+pp[0]].t, el: dp.closest('.dua') }], 0); return; }
    var g = e.target.closest('[data-go2]'); if (g) { seg = g.getAttribute('data-go2') === 'j' ? 'j' : autoSeg(); show('adhkar'); return; }
    var o = e.target.closest('[data-open]'); if (o) { var d = $('duaList').querySelector('.dua-ch[data-ci="' + o.getAttribute('data-open') + '"]'); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } return; }
    var fb = e.target.closest('[data-fav]'); if (fb) {
      var k = fb.getAttribute('data-fav'), i = fav.indexOf(k);
      if (i > -1) fav.splice(i, 1); else fav.unshift(k);
      saveFav(); fb.classList.toggle('on', i < 0); fb.textContent = i < 0 ? '★' : '☆';
      toast(i < 0 ? 'أضيف إلى المفضلة' : 'أزيل من المفضلة'); return;
    }
    var cp = e.target.closest('[data-copy]'); if (cp) {
      var p = cp.getAttribute('data-copy').split(':'), it = data.chapters[+p[0]].i[+p[1]];
      var txt = it.x + (it.r ? '\n\n' + it.r : '');
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { toast('نُسخ الدعاء'); }, function () { toast('تعذّر النسخ', 'error'); });
    }
  });
  $('duaList').addEventListener('toggle', function (e) {
    var d = e.target; if (d.classList && d.classList.contains('dua-ch') && d.open) { dprog = { c: +d.getAttribute('data-ci'), t: Date.now() }; LS.set('mk_dua_prog', JSON.stringify(dprog)); }
  }, true);

  /* ================= المسبحة ================= */
  var DEF = [
    { id: 'subhan', t: 'سُبْحَانَ اللَّهِ', g: 33 },
    { id: 'hamd', t: 'الْحَمْدُ لِلَّهِ', g: 33 },
    { id: 'akbar', t: 'اللَّهُ أَكْبَرُ', g: 33 },
    { id: 'tahlil', t: 'لَا إِلَهَ إِلَّا اللَّهُ', g: 100 },
    { id: 'istighfar', t: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', g: 100 },
    { id: 'subhanbihamdih', t: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ', g: 100 },
    { id: 'hawqala', t: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', g: 100 },
    { id: 'salat', t: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ', g: 100 }
  ];
  /* v2.36.1 — النقاط تنبّه إلى أن للذكر تتمة : العدّ بالصوت يحسب الذكر كاملا */
  function shortT(s) { var a = String(s).split('،'); return a.length > 1 ? a[0] + '…' : a[0]; }
  var T = LS.json('mk_tasbih', null);
  if (!T || !Array.isArray(T.list)) T = { list: DEF.slice(), cur: 'subhan', n: {}, tot: {}, day: { d: '', n: 0 } };
  function saveT() { LS.set('mk_tasbih', JSON.stringify(T)); }
  /* المجموع التراكمي طويل المدى لكل ذكر : هدف بعيد (مثلا 100000)، سجل يومي، وإضافة يدوية لما ذُكر خارج التطبيق */
  if (!T.lg) T.lg = {}; if (!T.hist) T.hist = {}; if (!T.lgf) T.lgf = {};
  function logAdd(id, n, d) { d = d || MK.localISO(); var h = T.hist[id] = T.hist[id] || {}; h[d] = Math.max(0, (h[d] || 0) + n); if (!h[d]) delete h[d]; if (n > 0 && (!T.lgf[id] || d < T.lgf[id])) T.lgf[id] = d; }
  function fmt(n) { return Number(n || 0).toLocaleString('en-US'); }
  function renderLong() {
    var box = $('tsbLong'); if (!box) return;
    var it = curItem(), tot = T.tot[it.id] || 0, g = T.lg[it.id] || 0, h = T.hist[it.id] || {}, days = Object.keys(h).sort();
    var first = T.lgf[it.id] || days[0], nd = first ? Math.max(1, Math.round((new Date(MK.localISO() + 'T12:00:00') - new Date(first + 'T12:00:00')) / 864e5) + 1) : 0;
    var avg = nd ? Math.round(tot / nd) : 0, pct = g ? Math.min(100, tot / g * 100) : 0, left = Math.max(0, g - tot);
    var eta = g && avg && left ? Math.ceil(left / avg) : 0;
    box.innerHTML = '<div class="tl-head"><b>المجموع التراكمي</b><span>' + esc(shortT(it.t)) + '</span></div>' +
      '<div class="tl-num"><b>' + fmt(tot) + '</b>' + (g ? '<span>من ' + fmt(g) + '</span>' : '') + '</div>' +
      (g ? '<div class="tl-bar"><i style="width:' + pct.toFixed(2) + '%"></i></div><div class="tl-meta"><span>\u2066' + (pct < 10 ? pct.toFixed(1) : Math.floor(pct)) + '%\u2069</span><span>' + (left ? 'بقي ' + fmt(left) : '✓ بلغت هدفك، تقبّل الله') + '</span></div>' : '<p class="note">حدّد هدفا بعيدا (مثلا 100000) لتتابع تقدّمك عبر الأيام والأسابيع.</p>') +
      (first ? '<div class="tl-stats"><span>منذ <b>' + esc(first.split('-').reverse().join('/')) + '</b></span><span>أيام الذكر: <b>' + days.length + '</b></span><span>المعدل: <b>' + fmt(avg) + '</b>/يوم</span>' + (eta ? '<span>المدة المتوقعة: <b>' + fmt(eta) + '</b> يوما</span>' : '') + '</div>' : '') +
      '<div class="tl-act"><button class="btn primary sm" id="tlAdd">＋ أضف عددا يدويا</button><button class="btn ghost sm" id="tlGoal">' + (g ? 'تعديل الهدف البعيد' : 'الهدف البعيد') + '</button><button class="btn ghost sm" id="tlHist">السجل</button></div>';
    $('tlAdd').onclick = addManual; $('tlGoal').onclick = goalModal; $('tlHist').onclick = histModal;
  }
  function addManual() {
    var it = curItem();
    MK.openModal('إضافة عدد يدويا', '<p class="note">' + esc(it.t) + '</p><p class="note">سجّل ما ذكرته خارج التطبيق (بالأصابع أو بمسبحة أخرى)، فيُضاف إلى المجموع التراكمي.</p>' +
      '<div class="chips" id="maQ">' + [33, 100, 500, 1000, 5000].map(function (v) { return '<button class="chip" data-v="' + v + '">' + fmt(v) + '</button>'; }).join('') + '</div>' +
      '<input class="field" id="maN" type="number" inputmode="numeric" min="1" placeholder="العدد">' +
      '<label class="note">التاريخ</label><input class="field" id="maD" type="date" value="' + MK.localISO() + '" max="' + MK.localISO() + '">' +
      '<div class="reader-nav"><button class="btn ghost" id="maSub">طرح (تصحيح)</button><button class="btn primary" id="maOk">إضافة</button></div>');
    $('maQ').onclick = function (e) { var c = e.target.closest('[data-v]'); if (c) $('maN').value = c.getAttribute('data-v'); };
    function apply(sign) {
      var n = parseInt($('maN').value, 10), d = $('maD').value || MK.localISO(); if (!(n > 0)) { toast('اكتب عددا صحيحا'); return; }
      function go() { var v = sign * n; if (sign < 0) v = -Math.min(n, T.tot[it.id] || 0); T.tot[it.id] = Math.max(0, (T.tot[it.id] || 0) + v); logAdd(it.id, v, d); if (d === MK.localISO()) today().n = Math.max(0, today().n + v); saveT(); MK.closeModal(); updTsb(); toast((sign > 0 ? 'أُضيف ' : 'طُرح ') + fmt(Math.abs(v)) + ' — المجموع ' + fmt(T.tot[it.id])); }
      if (sign < 0 && MK.guard) MK.guard(go); else go();
    }
    $('maOk').onclick = function () { apply(1); }; $('maSub').onclick = function () { apply(-1); };
  }
  function goalModal() {
    var it = curItem(), g = T.lg[it.id] || 0;
    MK.openModal('الهدف البعيد', '<p class="note">' + esc(it.t) + '</p><div class="chips" id="lgQ">' + [1000, 10000, 33000, 100000, 1000000, 0].map(function (v) { return '<button class="chip' + (g === v ? ' on' : '') + '" data-v="' + v + '">' + (v ? fmt(v) : 'بلا هدف') + '</button>'; }).join('') + '</div>' +
      '<div class="row"><label>عدد آخر</label><div class="stepper"><input class="field" style="width:120px;margin:0" type="number" inputmode="numeric" min="1" id="lgN"><button id="lgOk">✓</button></div></div>');
    function set(v) { if (v) T.lg[it.id] = v; else delete T.lg[it.id]; saveT(); MK.closeModal(); updTsb(); }
    $('lgQ').onclick = function (e) { var c = e.target.closest('[data-v]'); if (c) set(+c.getAttribute('data-v')); };
    $('lgOk').onclick = function () { var v = parseInt($('lgN').value, 10); if (v > 0) set(v); };
  }
  function histModal() {
    var it = curItem(), h = T.hist[it.id] || {}, ks = Object.keys(h).sort().reverse();
    MK.openModal('سجل الذكر', '<p class="note">' + esc(it.t) + '</p>' + (ks.length ? '<div class="tl-hist">' + ks.slice(0, 120).map(function (k) { return '<div><span>' + esc(k.split('-').reverse().join('/')) + '</span><b>' + fmt(h[k]) + '</b></div>'; }).join('') + '</div>' : '<p class="note">لا سجل بعد.</p>') +
      '<p class="note">المجموع الكلي: <b>' + fmt(T.tot[it.id] || 0) + '</b>' + ((T.tot[it.id] || 0) > ks.reduce(function (s, k) { return s + h[k]; }, 0) ? ' (يشمل ما سُجّل قبل بدء السجل اليومي)' : '') + '</p>');
  }
  function curItem() { for (var i = 0; i < T.list.length; i++) if (T.list[i].id === T.cur) return T.list[i]; T.cur = T.list[0].id; return T.list[0]; }
  function today() { var d = MK.localISO(); if (!T.day || T.day.d !== d) T.day = { d: d, n: 0 }; return T.day; }
  var CIRC = 2 * Math.PI * 96;
  function renderTasbih() {
    var it = curItem(), n = T.n[it.id] || 0;
    layoutTsb();
    $('tsbDhikrs').innerHTML = T.list.map(function (x) { return '<button class="chip' + (x.id === T.cur ? ' on' : '') + '" data-dh="' + esc(x.id) + '">' + esc(shortT(x.t)) + ((T.n[x.id] || 0) ? ' <small>' + T.n[x.id] + '</small>' : '') + '</button>'; }).join('');
    $('tsbText').textContent = it.t;
    updTsb();
    var on = $('tsbDhikrs').querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  function updTsb() {
    var it = curItem(), n = T.n[it.id] || 0, g = it.g || 0;
    $('tsbNum').textContent = n;
    $('tsbOf').textContent = g ? (n >= g ? '✓ ' : '') + 'من ' + g + (n > g ? ' · الدورة ' + (Math.floor(n / g) + 1) : '') : 'بلا هدف';
    var frac = g ? ((n % g) / g || (n > 0 && n % g === 0 ? 1 : 0)) : 0;
    $('tsbRing').style.strokeDasharray = CIRC;
    $('tsbRing').style.strokeDashoffset = CIRC * (1 - frac);
    $('tsbTap').classList.toggle('full', g > 0 && n > 0 && n % g === 0);
    $('tsbStats').innerHTML = '<span>اليوم: <b>' + today().n + '</b></span><span>مجموع هذا الذكر: <b>' + (T.tot[it.id] || 0) + '</b></span>';
    var chip = $('tsbDhikrs').querySelector('[data-dh="' + it.id + '"]'); if (chip) chip.innerHTML = esc(shortT(it.t)) + (n ? ' <small>' + n + '</small>' : '');
    if (!$('tsbOver').hidden) { $('tsoNum').textContent = n; $('tsoOf').textContent = $('tsbOf').textContent; $('tsoText').textContent = it.t; }
    if ($('tsbPause')) $('tsbPause').hidden = !(TSB_PAUSE === it.id && document.body.getAttribute('data-tab') === 'tasbih');
    renderQuick(); renderLong();
  }
  /* v2.27.0 — الوقفة في المسبحة : عند بلوغ هدف عدده 11 فأكثر لا تُحسب اللمسات حتى «▶ متابعة» */
  var TSB_PAUSE = null;
  function tsbPauseEl() {
    var b = $('tsbPause');
    if (!b) {
      b = document.createElement('div'); b.id = 'tsbPause'; b.className = 'adk-cur paused tsb-pause'; b.hidden = true;
      b.innerHTML = '<span id="tsbPauseT"></span><button id="tsbPauseGo">▶ متابعة</button>'; document.body.appendChild(b);
      $('tsbPauseGo').onclick = function (e) { e.stopPropagation(); if (Date.now() < (window.__TSB_QUIET || 0)) return; TSB_PAUSE = null; b.hidden = true; window.__TSB_QUIET = Date.now() + 350; };
      ['pointerdown', 'click'].forEach(function (ev) { b.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    }
    return b;
  }
  function tsbNudge() { var b = $('tsbPause'); if (!b) return; b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); }
  function tap() {
    if (moving) return;
    var it = curItem(), g = it.g || 0;
    if (TSB_PAUSE === it.id) { tsbNudge(); return; }
    T.n[it.id] = (T.n[it.id] || 0) + 1; T.tot[it.id] = (T.tot[it.id] || 0) + 1; today().n++; logAdd(it.id, 1);
    saveT(); updTsb();
    if (g && T.n[it.id] % g === 0) {
      if (T.hap !== false) vib([80, 60, 80, 60, 140]); if (T.snd !== false) chime();
      if (g >= 11 && !(window.__DV && window.__DV.isOn())) { TSB_PAUSE = it.id; window.__TSB_QUIET = Date.now() + 600; var pb = tsbPauseEl(); $('tsbPauseT').textContent = '✓ اكتمل ' + g + ' — توقّف العدّ'; pb.hidden = false; }
      else toast('اكتمل ' + g + ' — ' + shortT(it.t));
    } else if (T.hap !== false && T.tick !== false) vib(12);
    var b = $('tsbTap'); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse');
  }
  /* v2.36.0 — العدّ بالصوت في المسبحة : الذكر الجاري أولا، ثم بقية القائمة */
  var DVT = {
    light: true, /* v2.37.0 — المسبحة بصوت المستخدم وحده، دون محرّك */
    items: function () { var c = curItem(); return [c].concat(T.list.filter(function (x) { return x !== c; })).map(function (x) { return { key: x.id, text: x.t }; }); },
    count: function (n) { while (n-- > 0) tap(); }, change: function (k) { T.cur = k; saveT(); renderTasbih(); },
    label: function () { return curItem().t; },
    state: function (on) { $('tsbVoice').classList.toggle('on', on); $('tsbVoice').lastChild.textContent = on ? ' إيقاف العدّ بالصوت' : ' عدّ بالصوت'; }
  };
  $('tsbVoice').onclick = function () { if (TSB_PAUSE) { TSB_PAUSE = null; if ($('tsbPause')) $('tsbPause').hidden = true; } window.__DV.toggle(DVT); };
  $('tsbVoiceO').onclick = function () { window.__DV.stop(); window.__DV.options(DVT); };
  /* وفي أذكار الصباح والمساء والدعاء الجامع : الذكر الجاري، ثم الذكران المفتوحان بعده */
  function dvNexts() { var k0 = ACTIVE, out = [], ch = chapterOf(seg), st = adkState()[seg]; ch.i.forEach(function (it, k) { if (out.length < 2 && (k0 == null || k > k0) && (st[it.key] || 0) < it.c && !isDeferred(st, it)) out.push(k); }); return out; }
  var DVA = {
    items: function () { if (seg === 'd' || !data) return []; if (ACTIVE == null) { var nx = PAUSE && PAUSE.next != null ? PAUSE.next : (nextOpen(null) ? +nextOpen(null).getAttribute('data-k') : null); if (nx == null) { setTimeout(function () { window.__DV.stop(); }, 0); return []; } setActive(nx); DVA.show(); }
      var ch = chapterOf(seg); var nx2 = dvNexts(), st2 = adkState()[seg], far = []; ch.i.forEach(function (it, k) { if (k !== ACTIVE && nx2.indexOf(k) < 0 && (st2[it.key] || 0) < it.c) far.push(k); }); /* v2.36.3 — ومن قال ذكرا أبعد عُرف كذلك */
      return [ACTIVE].concat(nx2, far).map(function (k, i) { return { key: seg + k, text: ch.i[k].x, k: k, far: i > nx2.length }; }); },
    show: function () { var el = $('adkList').querySelector('.dk[data-k="' + ACTIVE + '"]'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
    count: function (n) { while (n-- > 0 && ACTIVE != null) tapDhikr(ACTIVE, 1); }, change: function (key) { setActive(+key.slice(1)); DVA.show(); },
    label: function () { return ACTIVE == null ? '' : 'الذكر ' + (ACTIVE + 1); },
    state: function (on) { $('adkVoice').classList.toggle('on', on); $('adkVoice').lastChild.textContent = on ? ' إيقاف العدّ' : ' عدّ بالصوت'; }
  };
  $('adkVoice').onclick = function () { window.__DV.toggle(DVA); };
  document.addEventListener('click', function (e) { if (window.__DV && window.__DV.isOn() && e.target.closest('[data-adk], #tabbar .tab, #adkPlayAll, #adkCont, [data-go]')) window.__DV.stop(); }, true);
  $('tsbTap').addEventListener('click', function (e) { if (Date.now() < (window.__TSB_QUIET || 0)) return; tap(e); });
  $('tsbUndo').onclick = function () { var it = curItem(); if (TSB_PAUSE === it.id) { TSB_PAUSE = null; if ($('tsbPause')) $('tsbPause').hidden = true; } if ((T.n[it.id] || 0) > 0) { T.n[it.id]--; T.tot[it.id] = Math.max(0, (T.tot[it.id] || 1) - 1); today().n = Math.max(0, today().n - 1); logAdd(it.id, -1); saveT(); updTsb(); } };
  $('tsbReset').onclick = function () { var it = curItem(); MK.confirmBox('تصفير عدّاد «' + shortT(it.t) + '»؟ (يبقى المجموع محفوظا)', function () { T.n[it.id] = 0; if (TSB_PAUSE === it.id) { TSB_PAUSE = null; if ($('tsbPause')) $('tsbPause').hidden = true; } saveT(); updTsb(); }, 'تصفير'); };
  $('tsbTarget').onclick = function () {
    var it = curItem();
    MK.openModal('هدف التسبيح', '<p class="note">' + esc(it.t) + '</p><div class="chips">' + [33, 34, 99, 100, 1000, 0].map(function (v) { return '<button class="chip' + ((it.g || 0) === v ? ' on' : '') + '" data-g="' + v + '">' + (v || 'بلا هدف') + '</button>'; }).join('') + '</div>' +
      '<div class="row"><label>عدد آخر</label><div class="stepper"><input class="field" style="width:100px;margin:0" type="number" inputmode="numeric" min="1" id="tgN"><button id="tgOk">✓</button></div></div>' +
      (it.custom ? '<button class="btn ghost" id="tgDel">حذف هذا الذكر</button>' : ''));
    var b = $('mBody');
    b.querySelectorAll('[data-g]').forEach(function (x) { x.onclick = function () { it.g = parseInt(x.getAttribute('data-g'), 10); saveT(); MK.closeModal(); updTsb(); }; });
    $('tgOk').onclick = function () { var v = parseInt($('tgN').value, 10); if (v > 0) { it.g = v; saveT(); MK.closeModal(); updTsb(); } };
    if ($('tgDel')) $('tgDel').onclick = function () { T.list = T.list.filter(function (x) { return x.id !== it.id; }); T.cur = T.list[0].id; saveT(); MK.closeModal(); renderTasbih(); };
  };
  $('tsbDhikrs').addEventListener('click', function (e) { var c = e.target.closest('[data-dh]'); if (!c) return; T.cur = c.getAttribute('data-dh'); saveT(); renderTasbih(); });
  $('tsbAdd').onclick = function () {
    MK.openModal('إضافة ذكر', '<input class="field" id="adT" placeholder="نص الذكر"><input class="field" id="adG" type="number" inputmode="numeric" placeholder="الهدف (مثلا 100)"><button class="btn primary" style="width:100%" id="adOk">إضافة</button>');
    $('adOk').onclick = function () {
      var t = $('adT').value.trim(), g = parseInt($('adG').value, 10) || 0; if (!t) { toast('اكتب نص الذكر', 'error'); return; }
      var id = 'c' + Date.now(); T.list.push({ id: id, t: t, g: g, custom: true }); T.cur = id; saveT(); MK.closeModal(); renderTasbih();
    };
  };

  /* ---- المسبحة : الحجم، التحريك، وضع ملء الشاشة ---- */
  var moving = false, SZ = { s: 180, m: 240, l: 300 };
  function layoutTsb() {
    var b = $('tsbTap'), w = SZ[T.sz || 'm'];
    b.style.width = w + 'px';
    document.querySelectorAll('#tsbSize [data-sz]').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-sz') === (T.sz || 'm')); });
    if (T.pos) {
      b.classList.add('floating');
      var x = Math.max(w / 2 + 4, Math.min(innerWidth - w / 2 - 4, T.pos.x * innerWidth)), y = Math.max(w / 2 + 8, Math.min(innerHeight - w / 2 - 72, T.pos.y * innerHeight));
      b.style.left = (x - w / 2) + 'px'; b.style.top = (y - w / 2) + 'px';
    } else { b.classList.remove('floating'); b.style.left = b.style.top = ''; }
    $('tsbTap').parentNode.classList.toggle('has-float', !!T.pos);
  }
  window.addEventListener('resize', function () { if (current === 'tasbih') layoutTsb(); });
  function renderAlert() {
    var box = $('tsbAlert'); if (!box) return;
    var o = [['hap', 'اهتزاز عند الهدف'], ['snd', 'صوت عند الهدف'], ['tick', 'نقرة خفيفة مع كل تسبيحة']];
    box.innerHTML = o.map(function (x) { return '<button class="chip' + (T[x[0]] !== false ? ' on' : '') + '" data-al="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '<button class="chip" data-al="test">تجربة ▶</button>';
  }
  /* réglages de la misbaha : affichés dans « الإعدادات » (regroupement demandé par Pr Ahmed) */
  function mountSettings(box) {
    if (!box) return;
    box.innerHTML = '<div class="row"><label>حجم زر العدّ</label><div class="chips" id="tsbSize"><button class="chip" data-sz="s">صغير</button><button class="chip" data-sz="m">متوسط</button><button class="chip" data-sz="l">كبير</button></div></div>' +
      '<div class="row tsb-alert-row"><label>التنبيه</label><div class="chips" id="tsbAlert"></div></div>' +
      '<div class="row"><label>مكان الزر</label><button class="link sm" id="tsbPosReset">إرجاعه إلى مكانه</button></div>' +
      '<p class="note">لتحريك الزر: اضغط زر التحريك ✥ في المسبحة ثم اسحب الدائرة إلى المكان الذي يناسب إصبعك.</p>';
    renderAlert(); layoutTsb();
    $('tsbAlert').addEventListener('click', function (e) {
      var c = e.target.closest('[data-al]'); if (!c) return; var k = c.getAttribute('data-al');
      if (k === 'test') { if (T.hap !== false) vib([80, 60, 80, 60, 140]); if (T.snd !== false) chime(); return; }
      T[k] = T[k] === false; saveT(); renderAlert(); if (k !== 'snd' && T[k] !== false) vib(30);
    });
    $('tsbSize').addEventListener('click', function (e) { var c = e.target.closest('[data-sz]'); if (!c) return; T.sz = c.getAttribute('data-sz'); saveT(); layoutTsb(); });
    $('tsbPosReset').onclick = function () { T.pos = null; saveT(); layoutTsb(); toast('عاد الزر إلى مكانه'); };
  }
  window.__TSBSET = { mount: mountSettings };
  window.__HAP = vib;
  $('tsbMove').onclick = function () {
    moving = !moving; $('tsbMove').classList.toggle('on', moving); $('tsbTap').classList.toggle('moving', moving); document.body.classList.toggle('no-scroll', moving);
    if (moving) { if (!T.pos) { var r = $('tsbTap').getBoundingClientRect(); T.pos = { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight }; layoutTsb(); } toast('اسحب الدائرة إلى المكان المناسب ثم اضغط زر التحريك مرة أخرى'); }
    else { saveT(); toast('حُفظ مكان الزر'); }
  };
  (function () {
    var b = $('tsbTap'), drag = null;
    b.addEventListener('pointerdown', function (e) { if (!moving) return; e.preventDefault(); b.setPointerCapture(e.pointerId); drag = { dx: e.clientX - (T.pos.x * innerWidth), dy: e.clientY - (T.pos.y * innerHeight) }; });
    b.addEventListener('pointermove', function (e) { if (!moving || !drag) return; T.pos = { x: (e.clientX - drag.dx) / innerWidth, y: (e.clientY - drag.dy) / innerHeight }; layoutTsb(); });
    b.addEventListener('pointerup', function () { drag = null; });
    b.addEventListener('pointercancel', function () { drag = null; });
    b.addEventListener('touchmove', function (e) { if (moving) e.preventDefault(); }, { passive: false });
  })();
  function closeOver() { $('tsbOver').hidden = true; document.body.classList.remove('no-scroll'); }
  $('tsbFull').onclick = function () { $('tsbOver').hidden = false; document.body.classList.add('no-scroll'); updTsb(); };
  $('tsoClose').addEventListener('pointerdown', function (e) { e.stopPropagation(); });
  $('tsoClose').onclick = function (e) { e.stopPropagation(); closeOver(); };
  /* plein écran : le comptage se fait au toucher ; l'haptique iPhone exige un geste complet, elle part au relâchement */
  $('tsbOver').addEventListener('pointerup', function () { if (pendingHap) { var p = pendingHap; pendingHap = null; vib(p); } });
  $('tsbOver').addEventListener('pointerdown', function (e) { if (e.target.closest('#tsoClose')) return; e.preventDefault(); deferHap = true; tap(); deferHap = false; var o = $('tsbOver'); o.classList.remove('flash'); void o.offsetWidth; o.classList.add('flash'); });

  /* ---- التلاوة الصوتية (hisnmuslim.com — حمد الدريهم) ---- */
  var au = new Audio(); au.preload = 'none';
  var queue = [], qi = 0, curEl = null;
  function markPlaying(el) { if (curEl) curEl.classList.remove('playing'); curEl = el || null; if (curEl) { curEl.classList.add('playing'); curEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }
  function setIcon(p) { $('apToggle').querySelector('use').setAttribute('href', p ? '#i-pause' : '#i-play'); $('adkPlayAll').querySelector('use').setAttribute('href', p && queue.length > 1 ? '#i-pause' : '#i-play'); }
  function playCur() {
    if (qi >= queue.length) { stopAudio(); toast('انتهت التلاوة'); return; }
    var q = queue[qi];
    au.src = data.audio.base + q.a + '.mp3';
    markPlaying(typeof q.el === 'function' ? q.el() : q.el);
    $('aPlayer').hidden = false; $('apTitle').textContent = q.t + (queue.length > 1 ? ' (' + (qi + 1) + '/' + queue.length + ')' : '');
    try { if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: q.t, artist: 'حمد الدريهم', album: 'MAMINA-Khatma — الأذكار' }); } catch (e) { }
    au.play().then(function () { setIcon(true); }).catch(function (e) { if (e && e.name === 'AbortError') return; toast(navigator.onLine === false ? 'تعذّر تشغيل الصوت — لا يوجد اتصال بالإنترنت' : 'تعذّر تشغيل هذا التسجيل من مصدره', 'error'); stopAudio(); });
  }
  function playList(list, i) { if (!list.length) { toast('لا يوجد تسجيل صوتي لهذا الذكر', 'error'); return; } queue = list; qi = i || 0; playCur(); }
  function stopAudio() { au.pause(); queue = []; markPlaying(null); $('aPlayer').hidden = true; setIcon(false); }
  au.addEventListener('ended', function () { qi++; playCur(); });
  au.addEventListener('error', function () { if (queue.length) { toast('تعذّر تحميل التسجيل', 'error'); qi++; playCur(); } });
  $('apToggle').onclick = function () { if (au.paused) au.play().then(function () { setIcon(true); }); else { au.pause(); setIcon(false); } };
  $('apStop').onclick = stopAudio;
  function adkQueue() {
    var ch = chapterOf(seg), list = [], s = seg;
    ch.i.forEach(function (it, k) { if (it.a) list.push({ a: it.a, k: k, t: (s === 'm' ? 'أذكار الصباح' : s === 'e' ? 'أذكار المساء' : 'الدعاء الجامع') + ' — ' + (k + 1), el: function () { return $('adkList').querySelector('.dk[data-k="' + k + '"]'); } }); });
    return list;
  }
  function playAdk(k, all) {
    var list = adkQueue(), i = 0;
    for (var j = 0; j < list.length; j++) if (list[j].k === k) i = j;
    playList(all ? list : [list[i]], all ? i : 0);
  }
  $('adkPlayAll').onclick = function () {
    if (queue.length > 1 && !au.paused) { au.pause(); setIcon(false); return; }
    if (queue.length > 1 && au.paused && au.src) { au.play().then(function () { setIcon(true); }); return; }
    var list = adkQueue(), st = adkState()[seg], ch = chapterOf(seg), start = 0;
    for (var j = 0; j < list.length; j++) { var k = list[j].k; if ((st[ch.i[k].key] || 0) < ch.i[k].c) { start = j; break; } }
    playList(list, start);
  };
  document.addEventListener('click', function (e) { var t = e.target.closest('[data-adk]'); if (t) stopAudio(); }, true);

  /* ================= accueil : raccourcis ================= */
  function renderQuick() {
    var s = autoSeg();
    $('qAdhkarT').textContent = s === 'm' ? 'أذكار الصباح' : 'أذكار المساء';
    $('qAdhkar').querySelector('use').setAttribute('href', s === 'm' ? '#i-sun' : '#i-moon');
    if (data) { var p = adkProgress(s); $('qAdhkarS').textContent = p.done === p.total ? '✓ مكتملة اليوم' : p.done + ' / ' + p.total; }
    else $('qAdhkarS').textContent = 'ابدأ الآن';
    var it = curItem(); $('qTasbihS').textContent = shortT(it.t) + ' · ' + (T.n[it.id] || 0);
  }
  $('qAdhkar').onclick = function () { seg = autoSeg(); show('adhkar'); };

  $('btnMushaf').onclick = function () { show('mushaf'); };

  /* ================= démarrage ================= */
  /* v2.27.0 — بيانات الأذكار (157 ك.ب) تُحمَّل بعد ظهور الصفحة، لا معها؛ وتبويب الأذكار يحمّلها فورا إن فُتح قبل ذلك */
  setTimeout(function () { loadData().then(renderQuick).catch(function () { }); }, 1500);
  var h = (location.hash || '').replace('#', '');
  show(SUB[h] ? h : 'ward');
  /* v2.33.0 — من ترك التطبيق على أذكار المساء وعاد صباحا (أو العكس) تُعرض له أذكار وقته، بعد غياب 10 دقائق فأكثر */
  var hidAt = 0, hidSeg = null;
  document.addEventListener('visibilitychange', function () { if (document.hidden) { hidAt = Date.now(); hidSeg = autoSeg(); return; } var a = autoSeg(); if (hidSeg && a !== hidSeg && Date.now() - hidAt > 6e5 && (seg === 'm' || seg === 'e') && seg !== a && $('modal').hidden) { seg = a; if (ACTIVE != null || PAUSE) setActive(null); } });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { if (current === 'adhkar') renderAdhkar(); else renderQuick(); } });
})();
