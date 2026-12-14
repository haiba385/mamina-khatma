/* MAMINA-Khatma — الاستماع للسورة مع تظليل الآية (v2.20.0)
   التلاوات وتوقيت الآيات : المكتبة الصوتية للقرآن الكريم mp3quran.net (واجهة ayat_timing v3) ؛ قرّاء رواية ورش فقط،
   وترقيم الآيات في التوقيت مطابق لعدّ ورش (تحقق 14/12/2026 : البقرة 285 آية عند الشيخ ياسين). */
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
  var cur = null, audio = null, TIM = {}, ROWS = null, lastK = null, raf = null;
  function rd() { var id = +LS.get('mk_recite') || 14; return READS.filter(function (r) { return r.id === id; })[0] || READS[0]; }
  function pad(n) { return String(n).padStart(3, '0'); }
  function rows() { return ROWS ? Promise.resolve(ROWS) : MK.loadAll().then(function (r) { ROWS = r; return r; }); }
  function timing(read, s) {
    var key = read + ':' + s; if (TIM[key]) return Promise.resolve(TIM[key]);
    return fetch(API + '?surah=' + s + '&read=' + read).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (j) {
      var t = (j || []).filter(function (x) { return x.ayah > 0; }).map(function (x) { return [x.ayah, x.start_time, x.end_time]; }); TIM[key] = t; return t;
    });
  }
  function choose() {
    var R = rd(), top = MK.reader.top() || '1:1', s = +top.split(':')[0], a = +top.split(':')[1];
    MK.openModal('استمع للسورة', '<p class="note">يُقرأ من الآية الظاهرة في أعلى الشاشة: <b>سورة ' + esc(MK.S.meta ? MK.S.meta.suras[s] : s) + ' · الآية ' + a + '</b>، وتُظلَّل كل آية وقت تلاوتها، وتنتقل الصفحات معها، ثم يتابع السورة التالية.</p>' +
      '<label class="hd-lbl">القارئ (رواية ورش عن نافع)</label><div class="chips rc-chips" id="rcChips">' + READS.map(function (r) { return '<button class="chip' + (r.id === R.id ? ' on' : '') + '" data-rc="' + r.id + '">' + esc(r.n) + '</button>'; }).join('') + '</div>' +
      '<div class="reader-nav"><button class="btn primary" id="rcGo">▶ ابدأ التلاوة</button></div>' +
      '<p class="note">التلاوات وتوقيت الآيات من المكتبة الصوتية للقرآن الكريم (mp3quran.net). تحتاج إلى اتصال بالإنترنت.</p>');
    $('rcChips').onclick = function (e) { var c = e.target.closest('[data-rc]'); if (!c) return; LS.set('mk_recite', c.getAttribute('data-rc')); $('rcChips').querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === c); }); };
    $('rcGo').onclick = function () { MK.closeModal(); start(s, a); };
  }
  function bar() {
    var b = $('rcBar');
    if (!b) {
      b = document.createElement('div'); b.id = 'rcBar'; b.className = 'rc-bar';
      b.innerHTML = '<button id="rcX" aria-label="إيقاف">✕</button><div class="rc-i"><b id="rcN"></b><small id="rcA"></small></div><button id="rcPrev" aria-label="الآية السابقة">›</button><button id="rcPP" class="rc-pp" aria-label="إيقاف مؤقت">⏸</button><button id="rcNext" aria-label="الآية التالية">‹</button>';
      $('reader').appendChild(b);
      $('rcX').onclick = stop;
      $('rcPP').onclick = function () { if (!audio) return; if (audio.paused) audio.play(); else audio.pause(); };
      $('rcPrev').onclick = function () { jump(-1); };
      $('rcNext').onclick = function () { jump(1); };
    }
    b.hidden = false; return b;
  }
  function start(s, a) {
    stop(true);
    var R = rd(); cur = { s: s, a: a, r: R, t: null };
    bar(); $('rcN').textContent = R.n; $('rcA').textContent = 'جارٍ التحميل…';
    var au = audio = new Audio(R.f + pad(s) + '.mp3'); audio.preload = 'auto';
    audio.addEventListener('play', function () { if (audio === au) $('rcPP').textContent = '⏸'; });
    audio.addEventListener('pause', function () { if (audio === au && $('rcPP')) $('rcPP').textContent = '▶'; });
    audio.addEventListener('ended', function () { if (audio !== au) return; if (cur && cur.s < 114) start(cur.s + 1, 1); else stop(); });
    audio.addEventListener('error', function () { if (audio !== au) return; toast('تعذّر تحميل التلاوة. تحقق من الاتصال.', 'error'); stop(); });
    timing(R.id, s).then(function (t) {
      if (!cur) return; cur.t = t;
      var seek = function () { var x = t.filter(function (q) { return q[0] === a; })[0]; if (x && a > 1) audio.currentTime = x[1] / 1000; };
      if (audio.readyState >= 1) seek(); else audio.addEventListener('loadedmetadata', seek, { once: true });
    }).catch(function () { toast('تعذّر تحميل توقيت الآيات؛ تُسمع التلاوة دون تظليل.'); if (cur) $('rcA').textContent = 'سورة ' + (MK.S.meta ? MK.S.meta.suras[s] : s); });
    audio.play().catch(function () { });
    try { if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: 'سورة ' + (MK.S.meta ? MK.S.meta.suras[s] : s), artist: R.n, album: 'ختمة مامين' }); } catch (e) { }
    loop();
  }
  function jump(d) {
    if (!cur || !cur.t || !audio) return;
    var i = cur.t.findIndex(function (q) { return q[0] === cur.a; }), j = Math.max(0, Math.min(cur.t.length - 1, i + d));
    audio.currentTime = cur.t[j][1] / 1000 + 0.01;
  }
  function loop() {
    cancelAnimationFrame(raf);
    var step = function () {
      if (!cur || !audio) return;
      if (cur.t) {
        var ms = audio.currentTime * 1000, a = null;
        for (var i = 0; i < cur.t.length; i++) { if (ms >= cur.t[i][1] - 30) a = cur.t[i][0]; else break; }
        if (a && a !== cur.a || (a && lastK !== cur.s + ':' + a)) { cur.a = a; mark(cur.s + ':' + a); }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function mark(k) {
    lastK = k;
    var s = +k.split(':')[0], a = +k.split(':')[1];
    $('rcA').textContent = 'سورة ' + (MK.S.meta ? MK.S.meta.suras[s] : s) + ' · الآية ' + a;
    var body = $('rBody'); if (!body) return;
    body.querySelectorAll('.aya-play').forEach(function (x) { x.classList.remove('aya-play'); });
    if ($('reader').hidden) return;
    var els = body.querySelectorAll('.aya[data-k="' + k + '"]');
    if (!els.length) {
      rows().then(function (R) { for (var i = 0; i < R.length; i++) if (R[i][1] === s && R[i][2] === a) { MK.reader.go(k, R[i][0]); setTimeout(function () { if (lastK === k) { lastK = null; } }, 300); break; } });
      return;
    }
    els.forEach(function (x) { x.classList.add('aya-play'); });
    var r = els[0].getBoundingClientRect(), br = body.getBoundingClientRect();
    if (r.top < br.top + 30 || r.bottom > br.bottom - 60 || r.right < br.left || r.left > br.right) els[0].scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
  }
  function stop(keepBar) {
    cancelAnimationFrame(raf);
    if (audio) { var a0 = audio; audio = null; try { a0.pause(); a0.removeAttribute('src'); a0.load(); } catch (e) { } }
    cur = null; lastK = null;
    var b = $('rBody'); if (b) b.querySelectorAll('.aya-play').forEach(function (x) { x.classList.remove('aya-play'); });
    if (!keepBar && $('rcBar')) $('rcBar').hidden = true;
  }
  MK.reader.closeHook = function () { stop(); };
  window.__RECITE = { choose: choose, start: start, stop: stop, reads: READS, _cur: function () { return cur; } };
})();
