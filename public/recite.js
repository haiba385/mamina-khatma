/* MAMINA-Khatma — الاستماع للتلاوة مع تظليل الآية (v2.25.0)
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
  var REPS = [1, 3, 0], STOPS = ['wird', 'sura', 'cont'], RATES = [0.75, 1, 1.25, 1.5];
  var STOP_LBL = { wird: 'حتى نهاية الورد', sura: 'حتى نهاية السورة', cont: 'متواصل' };
  var hold = null; /* بعد القفز أو التكرار تُثبَّت الآية قليلا، لأن التقديم في ملفات mp3 قد يقع قبل بدايتها بقليل */
  function seekAya(row, k) { hold = { a: k, until: Date.now() + 900 }; audio.currentTime = row[1] / 1000 + 0.15; }
  var cur = null, audio = null, TIM = {}, ROWS = null, PAGE = null, lastK = null, raf = null, follow = true, repLeft = 0;
  function rd() { var id = +LS.get('mk_recite') || 14; return READS.filter(function (r) { return r.id === id; })[0] || READS[0]; }
  function rep() { var v = LS.get('mk_rc_rep'); return v == null ? 1 : +v; }
  function stopMode() { return LS.get('mk_rc_stop') || 'wird'; }
  function rate() { return +LS.get('mk_rc_rate') || 1; }
  function ar(n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function pad(n) { return String(n).padStart(3, '0'); }
  function suraName(s) { return MK.S.meta ? MK.S.meta.suras[s] : s; }
  function rows() { return ROWS ? Promise.resolve(ROWS) : MK.loadAll().then(function (r) { ROWS = r; PAGE = {}; r.forEach(function (x) { PAGE[x[1] + ':' + x[2]] = x[0]; }); return r; }); }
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
        '<button id="rcRep" class="rc-opt" aria-label="تكرار الآية"></button><button id="rcStop" class="rc-opt" aria-label="متى تتوقف التلاوة"></button><button id="rcRate" class="rc-opt" aria-label="سرعة التلاوة"></button></div>' +
        '<button id="rcRetry" class="rc-retry" hidden>⟳ تعذّر التحميل — أعد المحاولة</button>';
      $('reader').appendChild(b);
      var fb = document.createElement('button'); fb.id = 'rcFollow'; fb.className = 'rc-follow'; fb.hidden = true; fb.textContent = '↩ إلى الآية المتلوّة'; $('reader').appendChild(fb);
      fb.onclick = function () { follow = true; fb.hidden = true; if (lastK) { var k = lastK; lastK = null; mark(k); } };
      $('rcX').onclick = function () { stop(); };
      $('rcPP').onclick = function () { if (!audio) { if (cur) start(cur.s, cur.a); return; } if (audio.paused) audio.play().catch(function () { }); else audio.pause(); };
      $('rcPrev').onclick = function () { jump(-1); };
      $('rcNext').onclick = function () { jump(1); };
      $('rcN').onclick = function () { var c = cur; chooseReader(function () { if (c) start(c.s, c.a); }); };
      $('rcRep').onclick = function () { var v = REPS[(REPS.indexOf(rep()) + 1) % REPS.length]; LS.set('mk_rc_rep', String(v)); repLeft = v ? v - 1 : 0; opts(); toast(v === 1 ? 'دون تكرار' : v === 0 ? 'تكرار الآية دائما' : 'تكرار كل آية ' + v + ' مرات'); };
      $('rcStop').onclick = function () { var v = STOPS[(STOPS.indexOf(stopMode()) + 1) % STOPS.length]; LS.set('mk_rc_stop', v); opts(); toast('التلاوة: ' + STOP_LBL[v]); };
      $('rcRate').onclick = function () { var v = RATES[(RATES.indexOf(rate()) + 1) % RATES.length]; LS.set('mk_rc_rate', String(v)); if (audio) audio.playbackRate = v; opts(); };
      $('rcRetry').onclick = function () { if (cur) start(cur.s, cur.a); };
      /* المتابعة : إذا مرّر المستخدم بيده تتوقف المتابعة ويظهر زر العودة */
      ['touchmove', 'wheel'].forEach(function (ev) { $('rBody').addEventListener(ev, function () { if (cur && audio && !audio.paused && follow) { follow = false; $('rcFollow').hidden = false; } }, { passive: true }); });
    }
    opts(); b.hidden = false; return b;
  }
  function opts() {
    var r = rep(); $('rcRep').innerHTML = '🔁 <small>' + (r === 1 ? 'بلا تكرار' : r === 0 ? 'دائما' : '×' + r) + '</small>'; $('rcRep').classList.toggle('on', r !== 1);
    $('rcStop').innerHTML = '⏹ <small>' + ({ wird: 'الورد', sura: 'السورة', cont: 'متواصل' })[stopMode()] + '</small>';
    $('rcRate').innerHTML = '<small>' + rate() + '×</small>';
  }
  function setLoading(on) { var b = $('rcBar'); if (b) b.classList.toggle('loading', !!on); }
  function start(s, a) {
    stop(true);
    try { if (MK.stopScroll) MK.stopScroll(); } catch (e) { }
    var R = rd(); cur = { s: s, a: a, r: R, t: null }; follow = true; repLeft = rep() ? rep() - 1 : 0;
    bar(); $('rcN').textContent = '🎙 ' + R.n; $('rcA').textContent = 'سورة ' + suraName(s) + ' · جارٍ التحميل…'; $('rcRetry').hidden = true; $('rcFollow').hidden = true; setLoading(true);
    rows();
    var au = audio = new Audio(urlOf(R, s)); audio.preload = 'auto'; audio.playbackRate = rate();
    audio.addEventListener('play', function () { if (audio === au) { $('rcPP').textContent = '⏸'; syncListen(); } });
    audio.addEventListener('pause', function () { if (audio === au && $('rcPP')) { $('rcPP').textContent = '▶'; syncListen(); } });
    audio.addEventListener('waiting', function () { if (audio === au) setLoading(true); });
    audio.addEventListener('playing', function () { if (audio === au) setLoading(false); });
    audio.addEventListener('canplay', function () { if (audio === au) setLoading(false); });
    audio.addEventListener('ratechange', function () { });
    audio.addEventListener('ended', function () {
      if (audio !== au) return;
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
    repLeft = rep() ? rep() - 1 : 0;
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
          var R0 = rep();
          if (R0 === 0 || repLeft > 0) { if (R0 !== 0) repLeft--; seekAya(row, a); raf = requestAnimationFrame(step); return; }
        }
        if (a && a !== cur.a) {
          /* التوقف عند نهاية الورد */
          if (stopMode() === 'wird' && pastWird(cur.s + ':' + a)) { toast('انتهى الورد — تقبّل الله'); stop(); return; }
          cur.a = a; repLeft = rep() ? rep() - 1 : 0; mark(cur.s + ':' + a);
        } else if (a && lastK !== cur.s + ':' + a) { cur.a = a; mark(cur.s + ':' + a); }
      }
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
  function syncListen() { var b = $('rListen'); if (b) b.classList.toggle('on', !!(audio && cur && !audio.paused)); }
  function stop(keepBar) {
    cancelAnimationFrame(raf);
    if (audio) { var a0 = audio; audio = null; try { a0.pause(); a0.removeAttribute('src'); a0.load(); } catch (e) { } }
    cur = keepBar ? cur : null; lastK = null; setLoading(false);
    var b = $('rBody'); if (b) b.querySelectorAll('.aya-play').forEach(function (x) { x.classList.remove('aya-play'); });
    if (!keepBar && $('rcBar')) $('rcBar').hidden = true;
    if ($('rcFollow')) $('rcFollow').hidden = true;
    syncListen();
  }
  /* التلاوة والحركة التلقائية لا تعملان معا : تشغيل الحركة يوقف التلاوة مؤقتا */
  function pauseForScroll() { if (audio && !audio.paused) audio.pause(); }
  MK.reader.closeHook = function () { stop(); };
  if ($('rListen')) $('rListen').onclick = function () { toggle(); };
  window.__RECITE = { choose: choose, chooseReader: chooseReader, start: start, stop: stop, toggle: toggle, pauseForScroll: pauseForScroll, reads: READS, urlOf: urlOf, timingUrl: timingUrl, _cur: function () { return cur; }, _audio: function () { return audio; } };
})();
