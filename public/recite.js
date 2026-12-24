/* MAMINA-Khatma — الاستماع للتلاوة مع تظليل الآية (v2.25.0 ؛ v2.28.0 : نافذة التكرار للآية والمقطع والصفحة، والمهلة، والأصل 3)
   التلاوات وتوقيت الآيات : المكتبة الصوتية للقرآن الكريم mp3quran.net (واجهة ayat_timing v3) ؛ قرّاء رواية ورش فقط،
   وترقيم الآيات في التوقيت مطابق لعدّ ورش (تحقق 14/12/2026 : البقرة 285 آية عند الشيخ ياسين).
   v2.25.0 : زر 🎧 في الشريط ونافذة الآية، بدء فوري بالقارئ المحفوظ، شريط أوضح (⏮ ⏯ ⏭، تحميل، أعد المحاولة)،
   تكرار الآية، التوقف (نهاية الورد/السورة/متواصل)، السرعة، المتابعة مع «↩ إلى الآية المتلوّة»، أزرار شاشة القفل،
   والتلاوة توقف الحركة التلقائية. الحفظ دون اتصال في offline.js، ويُقرأ المحفوظ عبر عامل الخدمة. */
(function () {
  'use strict';
  var MK = window.__MK; if (!MK) return;
  var $ = function (id) { return document.getElementById(id); }, esc = MK.esc, toast = MK.toast, LS = MK.LS;
  var READS = [
    { id: 14, n: 'ياسين الجزائري', f: 'https://cdn.mp3quran.net/audio/yassen-jazairi/r1/' },
    { id: 52, n: 'عبد الباسط عبد الصمد (ورش)', f: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r2/' },
    { id: 120, n: 'محمود خليل الحصري (ورش)', f: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r3/' },
    { id: 80, n: 'عمر القزابري', f: 'https://cdn.mp3quran.net/audio/omar-kazabri/r1/' },
    { id: 16, n: 'العيون الكوشي', f: 'https://cdn.mp3quran.net/audio/laayoun-kouchi/r1/' },
    { id: 27, n: 'رشيد بلعالية', f: 'https://cdn.mp3quran.net/audio/rachid-belalia/r1/' },
    { id: 134, n: 'محمد سايد', f: 'https://cdn.mp3quran.net/audio/muhammad-saayed/r1/' },
    { id: 178, n: 'إبراهيم الدوسري (ورش)', f: 'https://cdn.mp3quran.net/audio/ibrahim-dosari/r1/' }
  ];
  var API = 'https://www.mp3quran.net/api/v3/ayat_timing';
  /* v2.28.0 — التكرار باختيار : ماذا يُكرَّر (الآية، أو مقطع من آية إلى آية، أو الصفحة)، وكم مرة، ومهلة اختيارية بين التكرارات.
     الأصل 3 مرات للآية لمن لم يختر؛ ومن اختار من قبل يبقى اختياره (mk_rc_rep). */
  var REP_N = [1, 2, 3, 5, 7, 10, 20, 0], GAPS = [0, 2, 5], STOPS = ['wird', 'sura', 'cont'], RATES = [0.75, 1, 1.25, 1.5];
  var STOP_LBL = { wird: 'حتى نهاية الورد', sura: 'حتى نهاية السورة', cont: 'متواصل' };
  var hold = null; /* بعد القفز أو التكرار تُثبَّت الآية قليلا، لأن التقديم في ملفات mp3 قد يقع قبل بدايتها بقليل */
  function seekAya(row, k) { hold = { a: k, until: Date.now() + 900 }; audio.currentTime = row[1] / 1000 + 0.15; }
  var cur = null, audio = null, TIM = {}, ROWS = null, PAGE = null, IDX = null, CNT = null, lastK = null, raf = null, follow = true, repLeft = 0;
  var U = null, uLeft = 0, gapT = null, gapFn = null, inGap = false;
  /* v2.28.0 — المتابعة السلسة (الأصل) : يتحرك النص حركة مستمرة مع وقت الترتيل، فيبقى موضع التلاوة في الثلث الأعلى من الشاشة.
     السرعة من توقيت الآيات نفسه، فتتبع القارئ وسرعة التلاوة. إن حرّك المستخدم الصفحة بيده توقفت، ثم تعود وحدها بعد 5 ثوانٍ. */
  var SM_ANCHOR = 0.33, SM_RESUME = 5000, smEls = null, smK = null, smLastT = 0, smTouch = 0;
  function smooth() { return LS.get('mk_rc_smooth') !== '0'; }
  function slideMode() { var r = $('reader'); return !!(r && r.classList.contains('slidev')); }
  function smStep(row, ms, t) {
    var body = $('rBody'); if (!body || !row || $('reader').hidden) return;
    var k = cur.s + ':' + row[0];
    if (smK !== k) { smK = k; smEls = body.querySelectorAll('.aya[data-k="' + k + '"]'); }
    if (!smEls || !smEls.length || !smEls[0].isConnected) { smK = null; return; }
    var br = body.getBoundingClientRect(), top = smEls[0].getBoundingClientRect().top - br.top + body.scrollTop, bot = smEls[smEls.length - 1].getBoundingClientRect().bottom - br.top + body.scrollTop;
    var f = row[2] > row[1] ? Math.max(0, Math.min(1, (ms - row[1]) / (row[2] - row[1]))) : 0;
    var y = top + f * Math.max(0, bot - top), target = Math.max(0, Math.min(body.scrollHeight - body.clientHeight, y - body.clientHeight * SM_ANCHOR));
    var dt = smLastT ? Math.min(0.1, (t - smLastT) / 1000) : 0.016; smLastT = t;
    var d = target - body.scrollTop; if (Math.abs(d) < 0.5) return;
    /* قفزة كبيرة (تكرار، أو آية بعيدة) تُقطع في نحو نصف ثانية، والحركة العادية تبقى ناعمة */
    body.scrollTop += d * Math.min(1, dt * (Math.abs(d) > body.clientHeight ? 8 : 3.2));
  }
  function smoothOn() { return smooth() && follow && !slideMode(); }
  function rd() { var id = +LS.get('mk_recite') || 14; return READS.filter(function (r) { return r.id === id; })[0] || READS[0]; }
  function rep() { var v = LS.get('mk_rc_rep'); if (v == null || v === '' || isNaN(+v)) return 3; return Math.max(0, +v); }
  function unit() { var u = LS.get('mk_rc_unit'); return u === 'range' || u === 'page' ? u : 'aya'; }
  function gap() { var g = +LS.get('mk_rc_gap'); return GAPS.indexOf(g) >= 0 ? g : 0; }
  function savedRange() { try { var r = JSON.parse(LS.get('mk_rc_range') || 'null'); return r && r.s && r.a1 && r.a2 ? r : null; } catch (e) { return null; } }
  /* تكرار الآية الواحدة لا يعمل إلا حين تكون الوحدة «الآية» */
  function ayaRep() { return U && U.type !== 'aya' ? 1 : rep(); }
  function leftOf(n) { return n === 0 ? Infinity : n - 1; }
  function stopMode() { return LS.get('mk_rc_stop') || 'wird'; }
  function rate() { return +LS.get('mk_rc_rate') || 1; }
  function ar(n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function pad(n) { return String(n).padStart(3, '0'); }
  function suraName(s) { return MK.S.meta ? MK.S.meta.suras[s] : s; }
  function rows() { return ROWS ? Promise.resolve(ROWS) : MK.loadAll().then(function (r) { ROWS = r; PAGE = {}; IDX = {}; CNT = {}; r.forEach(function (x, i) { var k = x[1] + ':' + x[2]; PAGE[k] = x[0]; if (IDX[k] == null) IDX[k] = i; CNT[x[1]] = Math.max(CNT[x[1]] || 0, x[2]); }); return r; }); }
  /* وحدة التكرار : { type, b: فهرس أول آية، e: فهرس آخر آية } في جدول الآيات */
  function makeUnit(s, a) {
    var u = unit(), k = s + ':' + a;
    if (u === 'page' && PAGE[k]) {
      var p = PAGE[k], b = null, e = null;
      for (var i = 0; i < ROWS.length; i++) if (ROWS[i][0] === p) { if (b == null) b = i; e = i; } else if (b != null) break;
      return b == null ? null : { type: 'page', b: b, e: e, p: p };
    }
    if (u === 'range') {
      var r = savedRange();
      if (r && r.s === s && a >= r.a1 && a <= r.a2 && IDX[s + ':' + r.a1] != null && IDX[s + ':' + r.a2] != null) return { type: 'range', b: IDX[s + ':' + r.a1], e: IDX[s + ':' + r.a2] };
      return null;
    }
    return null;
  }
  /* المهلة بين التكرارات : يُوقف الصوت ثم يُستأنف بعد المهلة */
  function again(fn) {
    var g = gap(), au = audio;
    if (!g || !au) { fn(); return; }
    inGap = true; gapFn = function () { inGap = false; gapFn = null; clearTimeout(gapT); fn(); if (audio === au) au.play().catch(function () { }); };
    au.pause(); clearTimeout(gapT); gapT = setTimeout(function () { if (gapFn) gapFn(); }, g * 1000);
    syncListen();
  }
  function rowT(a) { return cur && cur.t ? cur.t.filter(function (q) { return q[0] === a; })[0] : null; }
  /* نهاية المقطع أو الصفحة : يعود إلى أولها ما بقي تكرار، وإلا تنتهي التلاوة. يعيد true إن استمرّت */
  function unitEnd() {
    if (!U || !ROWS) return true;
    if (uLeft === Infinity || uLeft > 0) {
      if (uLeft !== Infinity) uLeft--;
      var st = ROWS[U.b], s0 = st[1], a0 = st[2];
      again(function () {
        if (cur && audio && cur.s === s0) { var row = rowT(a0); cur.a = a0; if (row) seekAya(row, a0); else audio.currentTime = 0; mark(s0 + ':' + a0); follow = true; if ($('rcFollow')) $('rcFollow').hidden = true; }
        else start(s0, a0, true);
      });
      return true;
    }
    toast(U.type === 'page' ? 'اكتمل تكرار الصفحة' : 'اكتمل تكرار المقطع'); stop(); return false;
  }
  function urlOf(R, s) { return R.f + pad(s) + '.mp3'; }
  function timingUrl(read, s) { return API + '?surah=' + s + '&read=' + read; }
  function timing(read, s) {
    var key = read + ':' + s; if (TIM[key]) return Promise.resolve(TIM[key]);
    return fetch(timingUrl(read, s)).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (j) {
      var t = (j || []).filter(function (x) { return x.ayah > 0; }).map(function (x) { return [x.ayah, x.start_time, x.end_time]; }); TIM[key] = t; return t;
    });
  }
  /* اختيار القارئ : من اسمه في الشريط، أو من «استمع للسورة» */
  function chooseReader(after) {
    var R = rd();
    MK.openModal('اختر القارئ', '<p class="note">قرّاء رواية ورش عن نافع. يُحفظ اختيارك، وتبدأ التلاوة به بعد ذلك مباشرة.</p>' +
      '<div class="chips rc-chips" id="rcChips">' + READS.map(function (r) { return '<button class="chip' + (r.id === R.id ? ' on' : '') + '" data-rc="' + r.id + '">' + esc(r.n) + '</button>'; }).join('') + '</div>' +
      '<p class="note">التلاوات وتوقيت الآيات من المكتبة الصوتية للقرآن الكريم (mp3quran.net). تحتاج إلى اتصال، إلا ما حفظته للاستماع دون اتصال.</p>');
    $('rcChips').onclick = function (e) { var c = e.target.closest('[data-rc]'); if (!c) return; LS.set('mk_recite', c.getAttribute('data-rc')); MK.closeModal(); if (after) after(); };
  }
  /* «استمع» : يبدأ فورا من الآية الظاهرة بالقارئ المحفوظ */
  function choose() { var top = MK.reader.top() || '1:1'; start(+top.split(':')[0], +top.split(':')[1]); }
  function toggle() { if (audio && cur) { if (audio.paused) audio.play().catch(function () { }); else audio.pause(); } else choose(); }
  function bar() {
    var b = $('rcBar');
    if (!b) {
      b = document.createElement('div'); b.id = 'rcBar'; b.className = 'rc-bar';
      b.innerHTML =
        '<div class="rc-row1"><button id="rcX" class="rc-x" aria-label="إيقاف التلاوة">✕</button>' +
        '<div class="rc-i"><button id="rcN" class="rc-n" aria-label="تغيير القارئ"></button><small id="rcA"></small></div>' +
        '<span class="rc-spin" aria-hidden="true"></span></div>' +
        '<div class="rc-row2"><button id="rcPrev" aria-label="الآية السابقة">⏭</button><button id="rcPP" class="rc-pp" aria-label="تشغيل أو إيقاف مؤقت">⏸</button><button id="rcNext" aria-label="الآية التالية">⏮</button>' +
        '<button id="rcRep" class="rc-opt" aria-label="التكرار: ماذا يُكرَّر وكم مرة"></button><button id="rcStop" class="rc-opt" aria-label="متى تتوقف التلاوة"></button><button id="rcRate" class="rc-opt" aria-label="سرعة التلاوة"></button></div>' +
        '<button id="rcRetry" class="rc-retry" hidden>⟳ تعذّر التحميل — أعد المحاولة</button>';
      $('reader').appendChild(b);
      var fb = document.createElement('button'); fb.id = 'rcFollow'; fb.className = 'rc-follow'; fb.hidden = true; fb.textContent = '↩ إلى الآية المتلوّة'; $('reader').appendChild(fb);
      fb.onclick = function () { follow = true; fb.hidden = true; if (lastK) { var k = lastK; lastK = null; mark(k); } };
      $('rcX').onclick = function () { stop(); };
      $('rcPP').onclick = function () { if (inGap && gapFn) { gapFn(); return; } if (!audio) { if (cur) start(cur.s, cur.a); return; } if (audio.paused) audio.play().catch(function () { }); else audio.pause(); };
      $('rcPrev').onclick = function () { jump(-1); };
      $('rcNext').onclick = function () { jump(1); };
      $('rcN').onclick = function () { var c = cur; chooseReader(function () { if (c) start(c.s, c.a); }); };
      $('rcRep').onclick = function () { repModal(); };
      $('rcStop').onclick = function () { var v = STOPS[(STOPS.indexOf(stopMode()) + 1) % STOPS.length]; LS.set('mk_rc_stop', v); opts(); toast('التلاوة: ' + STOP_LBL[v]); };
      $('rcRate').onclick = function () { var v = RATES[(RATES.indexOf(rate()) + 1) % RATES.length]; LS.set('mk_rc_rate', String(v)); if (audio) audio.playbackRate = v; opts(); };
      $('rcRetry').onclick = function () { if (cur) start(cur.s, cur.a); };
      /* المتابعة : إذا مرّر المستخدم بيده تتوقف المتابعة ويظهر زر العودة */
      ['touchmove', 'wheel'].forEach(function (ev) { $('rBody').addEventListener(ev, function () { if (cur && audio && (!audio.paused || inGap)) { smTouch = Date.now(); if (follow) { follow = false; $('rcFollow').hidden = false; } } }, { passive: true }); });
    }
    opts(); b.hidden = false; return b;
  }
  function repLabel() { var r = rep(), u = unit(); return r === 1 ? 'بلا تكرار' : ({ aya: '', range: 'مقطع ', page: 'صفحة ' })[u] + (r === 0 ? 'دائما' : '×' + r); }
  function opts() {
    var r = rep(); $('rcRep').innerHTML = '🔁 <small>' + repLabel() + '</small>'; $('rcRep').classList.toggle('on', r !== 1);
    $('rcStop').innerHTML = '⏹ <small>' + ({ wird: 'الورد', sura: 'السورة', cont: 'متواصل' })[stopMode()] + '</small>';
    $('rcRate').innerHTML = '<small>' + rate() + '×</small>';
  }
  function setLoading(on) { var b = $('rcBar'); if (b) b.classList.toggle('loading', !!on); }
  function start(s, a, keepUnit) {
    var U0 = U, L0 = uLeft;
    stop(true);
    try { if (MK.stopScroll) MK.stopScroll(); } catch (e) { }
    var R = rd(); cur = { s: s, a: a, r: R, t: null }; follow = true;
    if (keepUnit) { U = U0; uLeft = L0; } else { U = null; uLeft = leftOf(rep()); rows().then(function () { if (cur && cur.s === s) { U = makeUnit(s, a); if (U) repLeft = 0; if (!U && unit() === 'range') toast('بداية التلاوة خارج المقطع المختار، فيُكرَّر كل آية ' + (rep() === 0 ? 'دائما' : rep() + ' مرات')); } }); }
    repLeft = leftOf(ayaRep()) === Infinity ? 0 : leftOf(ayaRep());
    bar(); $('rcN').textContent = '🎙 ' + R.n; $('rcA').textContent = 'سورة ' + suraName(s) + ' · جارٍ التحميل…'; $('rcRetry').hidden = true; $('rcFollow').hidden = true; setLoading(true);
    rows();
    var au = audio = new Audio(urlOf(R, s)); audio.preload = 'auto'; audio.playbackRate = rate();
    audio.addEventListener('play', function () { if (audio === au) { $('rcPP').textContent = '⏸'; syncListen(); } });
    audio.addEventListener('pause', function () { if (audio === au && $('rcPP') && !inGap) { $('rcPP').textContent = '▶'; syncListen(); } });
    audio.addEventListener('waiting', function () { if (audio === au) setLoading(true); });
    audio.addEventListener('playing', function () { if (audio === au) setLoading(false); });
    audio.addEventListener('canplay', function () { if (audio === au) setLoading(false); });
    audio.addEventListener('ratechange', function () { });
    audio.addEventListener('ended', function () {
      if (audio !== au) return;
      /* v2.28.0 — نهاية ملف السورة داخل مقطع أو صفحة مكرَّرة */
      if (U && U.type !== 'aya' && cur && IDX) {
        var nx = IDX[(cur.s + 1) + ':1'];
        if (nx == null || nx > U.e) { unitEnd(); return; }
        start(cur.s + 1, 1, true); return;
      }
      var m = stopMode();
      if (m === 'cont' && cur && cur.s < 114) start(cur.s + 1, 1);
      else if (m === 'wird' && cur && cur.s < 114 && !pastWird(cur.s + 1 + ':1')) start(cur.s + 1, 1);
      else { toast(m === 'sura' ? 'انتهت السورة' : 'انتهت التلاوة'); stop(); }
    });
    audio.addEventListener('error', function () {
      if (audio !== au) return; setLoading(false);
      $('rcA').textContent = 'سورة ' + suraName(s); $('rcRetry').hidden = false; $('rcPP').textContent = '▶';
      cancelAnimationFrame(raf); audio = null;
    });
    timing(R.id, s).then(function (t) {
      if (!cur || audio !== au) return; cur.t = t;
      var seek = function () { var x = t.filter(function (q) { return q[0] === a; })[0]; if (x && a > 1) audio.currentTime = x[1] / 1000; };
      if (audio.readyState >= 1) seek(); else audio.addEventListener('loadedmetadata', seek, { once: true });
    }).catch(function () { if (cur) $('rcA').textContent = 'سورة ' + suraName(s) + ' · دون تظليل الآيات'; });
    audio.play().catch(function () { });
    media(R, s);
    loop(); syncListen();
  }
  /* هل تجاوزت الآية k نهاية الورد المفتوح؟ */
  function pastWird(k) {
    try { var end = MK.wirdEnd ? MK.wirdEnd() : null; if (!end || !PAGE) return false; var p = PAGE[k]; return p ? p > end : false; } catch (e) { return false; }
  }
  function jump(d) {
    if (!cur || !cur.t || !audio) return;
    var i = cur.t.findIndex(function (q) { return q[0] === cur.a; }), j = Math.max(0, Math.min(cur.t.length - 1, i + d));
    repLeft = ayaRep() ? ayaRep() - 1 : 0;
    cur.a = cur.t[j][0]; seekAya(cur.t[j], cur.t[j][0]); mark(cur.s + ':' + cur.a); follow = true; if ($('rcFollow')) $('rcFollow').hidden = true;
  }
  function loop() {
    cancelAnimationFrame(raf);
    var step = function () {
      if (!cur || !audio) return;
      if (cur.t && !audio.paused) {
        var ms = audio.currentTime * 1000, a = null, row = null;
        for (var i = 0; i < cur.t.length; i++) { if (ms >= cur.t[i][1] - 30) { a = cur.t[i][0]; row = cur.t[i]; } else break; }
        if (hold) { if (Date.now() < hold.until && a !== hold.a) { a = hold.a; row = cur.t.filter(function (q) { return q[0] === a; })[0] || row; } else if (Date.now() >= hold.until) hold = null; }
        /* تكرار الآية : عند بلوغ نهايتها يُعاد إلى بدايتها */
        if (row && cur.a === a && ms >= row[2] - 60) {
          var R0 = ayaRep();
          if (R0 === 0 || repLeft > 0) { if (R0 !== 0) repLeft--; var row0 = row, a0 = a; again(function () { seekAya(row0, a0); }); raf = requestAnimationFrame(step); return; }
        }
        if (a && a !== cur.a) {
          /* v2.28.0 — تجاوز نهاية المقطع أو الصفحة المكرَّرة */
          if (U && U.type !== 'aya' && IDX && IDX[cur.s + ':' + a] > U.e) { if (unitEnd()) raf = requestAnimationFrame(step); return; }
          /* التوقف عند نهاية الورد */
          if (stopMode() === 'wird' && pastWird(cur.s + ':' + a)) { toast('انتهى الورد — تقبّل الله'); stop(); return; }
          cur.a = a; repLeft = ayaRep() ? ayaRep() - 1 : 0; mark(cur.s + ':' + a);
        } else if (a && lastK !== cur.s + ':' + a) { cur.a = a; mark(cur.s + ':' + a); }
        if (smooth() && !follow && smTouch && Date.now() - smTouch > SM_RESUME) { follow = true; smTouch = 0; if ($('rcFollow')) $('rcFollow').hidden = true; }
        if (smoothOn()) { var rw = rowT(cur.a); if (rw) smStep(rw, ms, performance.now()); }
      } else smLastT = 0;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function mark(k) {
    lastK = k;
    var s = +k.split(':')[0], a = +k.split(':')[1];
    $('rcA').textContent = 'سورة ' + suraName(s) + ' · الآية ' + ar(a);
    try { if ('mediaSession' in navigator && navigator.mediaSession.metadata) navigator.mediaSession.metadata.title = 'سورة ' + suraName(s) + ' · الآية ' + ar(a); } catch (e) { }
    var body = $('rBody'); if (!body) return;
    body.querySelectorAll('.aya-play').forEach(function (x) { x.classList.remove('aya-play'); });
    if ($('reader').hidden) return;
    var els = body.querySelectorAll('.aya[data-k="' + k + '"]');
    if (!els.length) {
      if (!follow) return;
      rows().then(function (R) { for (var i = 0; i < R.length; i++) if (R[i][1] === s && R[i][2] === a) { MK.reader.go(k, R[i][0]); setTimeout(function () { if (lastK === k) { lastK = null; } }, 300); break; } });
      return;
    }
    els.forEach(function (x) { x.classList.add('aya-play'); });
    if (!follow) return;
    if (smooth() && !slideMode() && cur && cur.t) return;
    var r = els[0].getBoundingClientRect(), br = body.getBoundingClientRect();
    if (r.top < br.top + 30 || r.bottom > br.bottom - 140 || r.right < br.left || r.left > br.right) els[0].scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
  }
  function media(R, s) {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: 'سورة ' + suraName(s), artist: R.n, album: 'ختمة مامين', artwork: [{ src: '/icons/icon2-512.png', sizes: '512x512', type: 'image/png' }] });
      var ms = navigator.mediaSession;
      ms.setActionHandler('play', function () { if (audio) audio.play(); });
      ms.setActionHandler('pause', function () { if (audio) audio.pause(); });
      ms.setActionHandler('previoustrack', function () { jump(-1); });
      ms.setActionHandler('nexttrack', function () { jump(1); });
      try { ms.setActionHandler('stop', function () { stop(); }); } catch (e) { }
    } catch (e) { }
  }
  function syncListen() {
    var on = !!(audio && cur && (!audio.paused || inGap)), b = $('rListen'); if (b) b.classList.toggle('on', on);
    /* v2.28.0 — نقطة خضراء على لسان الحافة : التلاوة تعمل وشريطها مخفي */
    var e = $('rEdge'); if (e) e.classList.toggle('rc-on', on);
  }
  function stop(keepBar) {
    cancelAnimationFrame(raf); clearTimeout(gapT); inGap = false; gapFn = null;
    if (!keepBar) { U = null; uLeft = 0; }
    if (audio) { var a0 = audio; audio = null; try { a0.pause(); a0.removeAttribute('src'); a0.load(); } catch (e) { } }
    cur = keepBar ? cur : null; lastK = null; setLoading(false);
    var b = $('rBody'); if (b) b.querySelectorAll('.aya-play').forEach(function (x) { x.classList.remove('aya-play'); });
    if (!keepBar && $('rcBar')) $('rcBar').hidden = true;
    if ($('rcFollow')) $('rcFollow').hidden = true;
    syncListen();
  }
  /* v2.28.0 — نافذة اختيار التكرار */
  function repModal() {
    var top = cur ? cur.s + ':' + cur.a : ((MK.reader.top && MK.reader.top()) || '1:1');
    rows().then(function () {
      var s = +top.split(':')[0], a = +top.split(':')[1], n = CNT[s] || a, pg = PAGE[top], last = a;
      ROWS.forEach(function (x) { if (x[0] === pg && x[1] === s) last = Math.max(last, x[2]); });
      var rg = savedRange(), r1 = rg && rg.s === s ? rg.a1 : a, r2 = rg && rg.s === s ? rg.a2 : last;
      var u = unit(), r = rep(), g = gap(), custom = REP_N.indexOf(r) < 0;
      function chip(grp, v, t, on) { return '<button class="chip' + (on ? ' on' : '') + '" data-' + grp + '="' + v + '">' + t + '</button>'; }
      MK.openModal('🔁 التكرار',
        '<div class="rp"><div class="rp-sec">ماذا يُكرَّر؟</div><div class="chips" id="rpU">' +
        chip('u', 'aya', 'الآية', u === 'aya') + chip('u', 'range', 'مقطع من آية إلى آية', u === 'range') + chip('u', 'page', 'الصفحة كلها (ص ' + ar(pg) + ')', u === 'page') + '</div>' +
        '<div class="rp-rg" id="rpRg"' + (u === 'range' ? '' : ' hidden') + '><span>سورة ' + esc(suraName(s)) + ' : من الآية</span><input class="field" id="rpA1" type="number" inputmode="numeric" min="1" max="' + n + '" value="' + r1 + '"><span>إلى</span><input class="field" id="rpA2" type="number" inputmode="numeric" min="1" max="' + n + '" value="' + r2 + '"></div>' +
        '<div class="rp-sec">كم مرة؟</div><div class="chips" id="rpN">' + REP_N.map(function (v) { return chip('n', v, v === 1 ? 'مرة (بلا تكرار)' : v === 0 ? 'دائما' : '×' + v, v === r); }).join('') + '</div>' +
        '<div class="rp-own"><span>أو عدد تكتبه:</span><input class="field" id="rpC" type="number" inputmode="numeric" min="1" max="999" placeholder="مثلا 15" value="' + (custom ? r : '') + '"></div>' +
        '<div class="rp-sec">مهلة بين كل تكرار والذي يليه</div><div class="chips" id="rpG">' + chip('g', 0, 'بلا مهلة', g === 0) + chip('g', 2, 'ثانيتان', g === 2) + chip('g', 5, '5 ثوانٍ', g === 5) + '</div>' +
        '<button class="btn primary" id="rpOk" style="width:100%;margin-top:12px">▶ ابدأ التلاوة بهذا الاختيار</button>' +
        '<p class="note">يحفظ التطبيق اختيارك. المهلة تتيح لك أن تردّد خلف القارئ قبل أن يعيد. ويُلغى التكرار باختيار «مرة».</p></div>');
      var sel = { u: u, n: custom ? null : r, g: g };
      function pick(box, key) { $(box).onclick = function (e) { var c = e.target.closest('[data-' + key + ']'); if (!c) return; $(box).querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === c); }); var v = c.getAttribute('data-' + key); sel[key] = key === 'u' ? v : +v; if (key === 'u') $('rpRg').hidden = v !== 'range'; if (key === 'n') $('rpC').value = ''; }; }
      pick('rpU', 'u'); pick('rpN', 'n'); pick('rpG', 'g');
      $('rpC').oninput = function () { if (this.value) { sel.n = null; $('rpN').querySelectorAll('.chip').forEach(function (x) { x.classList.remove('on'); }); } };
      $('rpOk').onclick = function () {
        var nn = sel.n; if (nn == null) { nn = Math.round(+$('rpC').value); if (!(nn >= 1 && nn <= 999)) { toast('اكتب عدد التكرار من 1 إلى 999', 'error'); return; } }
        var from = s, fa = a;
        if (sel.u === 'range') {
          var x1 = Math.round(+$('rpA1').value), x2 = Math.round(+$('rpA2').value);
          if (!(x1 >= 1 && x2 >= x1 && x2 <= n)) { toast('سورة ' + suraName(s) + ' فيها ' + n + ' آية؛ اجعل البداية قبل النهاية', 'error'); return; }
          LS.set('mk_rc_range', JSON.stringify({ s: s, a1: x1, a2: x2 })); fa = x1;
        }
        LS.set('mk_rc_unit', sel.u); LS.set('mk_rc_rep', String(nn)); LS.set('mk_rc_gap', String(sel.g));
        MK.closeModal();
        if (sel.u === 'page') { var f = ROWS.filter(function (x) { return x[0] === pg; })[0]; if (f) { from = f[1]; fa = f[2]; } }
        if (sel.u === 'aya' && cur && audio) { U = null; repLeft = nn === 0 ? 0 : nn - 1; opts(); toast('تكرار كل آية: ' + (nn === 0 ? 'دائما' : nn === 1 ? 'بلا تكرار' : nn + ' مرات')); return; }
        start(from, fa);
        setTimeout(opts, 0);
      };
    });
  }
  /* التلاوة والحركة التلقائية لا تعملان معا : تشغيل الحركة يوقف التلاوة مؤقتا */
  function pauseForScroll() { if (audio && !audio.paused) audio.pause(); }
  function playing() { return !!(audio && cur && (!audio.paused || inGap)); }
  /* ⇊ أثناء التلاوة : يشغّل المتابعة السلسة أو يوقفها (بدل إيقاف التلاوة) */
  function toggleSmooth() { var on = !smooth(); LS.set('mk_rc_smooth', on ? '1' : '0'); follow = true; smTouch = 0; if ($('rcFollow')) $('rcFollow').hidden = true; toast(on ? 'المتابعة السلسة: يتحرك النص مع الترتيل' : 'المتابعة السلسة متوقفة: تنتقل الصفحة حين تقترب الآية من حافتها'); if (!on && lastK) { var k = lastK; lastK = null; mark(k); } return on; }
  MK.reader.closeHook = function () { stop(); };
  if ($('rListen')) $('rListen').onclick = function () { toggle(); };
  window.__RECITE = { choose: choose, chooseReader: chooseReader, start: start, stop: stop, toggle: toggle, pauseForScroll: pauseForScroll, playing: playing, toggleSmooth: toggleSmooth, smooth: smooth, reads: READS, urlOf: urlOf, timingUrl: timingUrl, _cur: function () { return cur; }, _audio: function () { return audio; }, _unit: function () { return U; }, repModal: repModal };
})();
