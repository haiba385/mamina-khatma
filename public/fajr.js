/* MAMINA-Khatma v2.17.0 — منبه الفجر الذكي
   • داخل التطبيق : إزاحة قبل الأذان أو بعده، عدد التكرار، الفاصل، الصوت (نغمة قوية / الأذان / اهتزاز)، غفوة، و«وضع الليل» (الشاشة مضاءة خافتة).
   • خارج التطبيق : ملف تقويم (.ics) لثلاثين يوما بتنبيهين لكل فجر، يعمل والهاتف مقفل ؛ وتذكير بوقت منبه «الساعة».
   Limite assumée : une application web ne peut pas sonner quand elle est fermée ou l'écran verrouillé. */
'use strict';
(function () {
  var MK = window.__MK; if (!MK) return;
  var LS = MK.LS, esc = MK.esc, toast = MK.toast;
  var $ = function (id) { return document.getElementById(id); };
  var F = LS.json('mk_fajr', null);
  if (!F || typeof F !== 'object') F = { on: 0, off: -20, rep: 3, gap: 3, snd: 'tone', vol: 1, snooze: 5 };
  function save() { setTimeout(function () { if (window.__PT && window.__PT.refresh) window.__PT.refresh(); }, 0); LS.set('mk_fajr', JSON.stringify(F)); }
  function PT() { return window.__PT; }
  function hm(d) { return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  /* أوقات التنبيه لفجر يوم معيّن */
  function alarmsFor(day) { var p = PT(); if (!p) return []; var f = p.times(day).fajr, out = []; for (var i = 0; i < F.rep; i++) out.push(new Date(f.getTime() + (F.off + i * F.gap) * 6e4)); return out; }
  function nextAlarm() {
    var now = new Date(), d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    for (var k = 0; k < 2; k++) { var day = new Date(d); day.setDate(d.getDate() + k); var a = alarmsFor(day); for (var i = 0; i < a.length; i++) if (a[i] > now) return { at: a[i], i: i, day: day, fajr: PT().times(day).fajr }; }
    return null;
  }
  function offTxt(n) { return n === 0 ? 'عند الأذان' : (n < 0 ? 'قبل الأذان بـ ' + (-n) : 'بعد الأذان بـ ' + n) + ' دقيقة'; }
  /* ---- الصوت ---- */
  var ac = null, toneT = null, ringing = false, snoozeAt = null;
  function actx() { try { var C = window.AudioContext || window.webkitAudioContext; if (!ac && C) ac = new C(); if (ac && ac.state === 'suspended') ac.resume(); } catch (e) { } return ac; }
  function beepBurst() {
    var c = actx(); if (!c) return;
    var v = Math.max(.2, Math.min(1, F.vol || 1)) * .9;
    [0, .28, .56, 1.1, 1.38, 1.66].forEach(function (t, i) {
      var o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = i % 3 === 1 ? 1320 : 880;
      g.gain.setValueAtTime(.0001, c.currentTime + t); g.gain.exponentialRampToValueAtTime(v, c.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + t + .22);
      o.connect(g); g.connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + .25);
    });
  }
  function startSound() {
    stopSound();
    if (F.snd === 'adhan' && PT() && PT().playAdhan) { PT().playAdhan().catch(function () { F.snd === 'adhan' && startTone(); }); }
    else if (F.snd === 'tone') startTone();
    vibLoop();
  }
  function startTone() { beepBurst(); toneT = setInterval(beepBurst, 2400); }
  var vibT = null;
  function vibLoop() { var f = function () { try { if (window.__HAP) window.__HAP([60, 80, 60, 80, 60]); } catch (e) { } }; f(); vibT = setInterval(f, 1600); }
  function stopSound() { if (toneT) clearInterval(toneT); toneT = null; if (vibT) clearInterval(vibT); vibT = null; try { if (PT() && PT().stopAdhan) PT().stopAdhan(); } catch (e) { } }
  /* ---- الرنين ---- */
  var fired = LS.get('mk_fajr_fired') || '';
  function ring(label) {
    if (ringing) return; ringing = true;
    var ov = document.createElement('div'); ov.className = 'fj-ring'; ov.id = 'fjRing';
    ov.innerHTML = '<div class="fj-box"><div class="fj-ic">⏰</div><h2>حان وقت الاستيقاظ للفجر</h2><p>' + esc(label) + '</p><div class="fj-clock">' + hm(new Date()) + '</div>' +
      '<button class="btn primary fj-big" id="fjUp">✓ استيقظت</button><button class="btn ghost fj-big" id="fjSn">غفوة ' + F.snooze + ' دقائق</button></div>';
    document.body.appendChild(ov);
    startSound();
    var auto = setTimeout(function () { stop(false); }, 90000);
    function stop(all) { clearTimeout(auto); stopSound(); ringing = false; var o = $('fjRing'); if (o) o.remove(); if (all) { fired = MK.localISO() + ':done'; LS.set('mk_fajr_fired', fired); snoozeAt = null; } }
    $('fjUp').onclick = function () { stop(true); toast('تقبّل الله — صلاة الفجر'); };
    $('fjSn').onclick = function () { stop(false); snoozeAt = Date.now() + F.snooze * 6e4; toast('سأنبهك بعد ' + F.snooze + ' دقائق'); };
  }
  function check() {
    if (!F.on || !PT()) return;
    var now = new Date(), P = window.__PRAY, L = window.__LIVETS;
    if (!ringing && ((P && P.on && P.on()) || (L && L.isOn()))) return; /* v2.36.1 — من كان يصلي أو يسمّع فهو مستيقظ */
    if (snoozeAt && now >= snoozeAt) { snoozeAt = null; ring('غفوة'); return; }
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate()), dk = MK.localISO(now);
    if (fired === dk + ':done') return;
    alarmsFor(d).forEach(function (t, i) {
      var key = dk + ':' + i, dt = now - t;
      if (dt >= 0 && dt < 90000 && fired.split('|').indexOf(key) < 0) { fired = (fired.indexOf(dk) === 0 ? fired + '|' : '') + key; LS.set('mk_fajr_fired', fired); ring('الفجر ' + hm(PT().times(d).fajr) + ' · التنبيه ' + (i + 1) + ' من ' + F.rep); }
    });
  }
  setInterval(check, 5000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { check(); if (night) wakeOn(); } });
  /* ---- وضع الليل ---- */
  var night = false, wake = null;
  function wakeOn() { try { if (navigator.wakeLock && !wake) navigator.wakeLock.request('screen').then(function (w) { wake = w; w.addEventListener('release', function () { wake = null; }); }).catch(function () { }); } catch (e) { } }
  function nightMode() {
    actx(); /* le toucher qui ouvre ce mode autorise le son plus tard (iPhone) */
    if (PT() && PT().unlock) PT().unlock(); /* v2.20.1 : فتح الصوت بمقطع صامت بدل تشغيل الأذان */
    night = true; wakeOn();
    var ov = document.createElement('div'); ov.className = 'fj-night'; ov.id = 'fjNight';
    function upd() { var n = nextAlarm(); ov.innerHTML = '<div class="fj-nclock">' + hm(new Date()) + '</div><div class="fj-nnext">' + (F.on && n ? '⏰ المنبه ' + hm(n.at) + ' · الفجر ' + hm(n.fajr) : 'المنبه غير مفعّل') + '</div><div class="fj-nhint">اترك الهاتف على الشاحن والتطبيق مفتوحا · المس الشاشة للخروج</div>'; }
    upd(); var it = setInterval(upd, 20000);
    ov.onclick = function () { if (ringing) return; clearInterval(it); night = false; try { if (wake) wake.release(); } catch (e) { } wake = null; ov.remove(); };
    document.body.appendChild(ov);
  }
  /* ---- ملف التقويم ---- */
  function ics() {
    var p = PT(); if (!p) return;
    var now = new Date(), d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MAMINA-Khatma//Fajr//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:منبه الفجر — ختمة مامين'];
    function z(dt) { return dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
    var g = Math.max(1, F.gap);
    for (var k = 0; k < 30; k++) {
      var day = new Date(d0); day.setDate(d0.getDate() + k);
      var f = p.times(day).fajr, t0 = new Date(f.getTime() + F.off * 6e4), st = new Date(t0.getTime() + (F.rep > 1 ? g : 0) * 6e4);
      L.push('BEGIN:VEVENT', 'UID:mk-fajr-' + MK.localISO(day) + '@mamina-khatma', 'DTSTAMP:' + z(now), 'DTSTART:' + z(st), 'DTEND:' + z(new Date(st.getTime() + 10 * 6e4)),
        'SUMMARY:⏰ الفجر ' + hm(f) + ' — ختمة مامين', 'DESCRIPTION:' + offTxt(F.off) + '. أذان الفجر ' + hm(f) + '.',
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:الفجر', 'TRIGGER:' + (F.rep > 1 ? '-PT' + g + 'M' : 'PT0S'), 'END:VALARM');
      if (F.rep > 1) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:الفجر', 'TRIGGER:PT0S', 'END:VALARM');
      L.push('END:VEVENT');
    }
    L.push('END:VCALENDAR');
    var blob = new Blob([L.join('\r\n')], { type: 'text/calendar;charset=utf-8' }), url = URL.createObjectURL(blob);
    var a = document.createElement('a'); a.href = url; a.download = 'منبه-الفجر-30-يوما.ics'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    toast('أُنشئ ملف التقويم — افتحه ثم «إضافة الكل»');
  }
  /* ---- واجهة الإعدادات ---- */
  function chips(id, list, cur) { return '<div class="chips" id="' + id + '">' + list.map(function (x) { return '<button class="chip' + (String(x[0]) === String(cur) ? ' on' : '') + '" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
  function stepper(id, v, unit) { return '<div class="stepper"><button data-s="' + id + '" data-d="-1">−</button><output id="' + id + '">' + v + (unit || '') + '</output><button data-s="' + id + '" data-d="1">+</button></div>'; }
  function html() {
    var n = nextAlarm(), tm = new Date(); tm.setDate(tm.getDate() + 1); var tA = alarmsFor(new Date(tm.getFullYear(), tm.getMonth(), tm.getDate()))[0];
    return chips('fjOn', [[1, '⏰ مفعّل'], [0, 'متوقف']], F.on) +
      '<div class="fj-sum" id="fjSum">' + (F.on && n ? 'التنبيه القادم: <b>' + hm(n.at) + '</b> · أذان الفجر ' + hm(n.fajr) : 'فعّل المنبه لتراه هنا') + '</div>' +
      '<div class="row"><label>وقت التنبيه</label>' + stepper('fjOff', offTxt(F.off)) + '</div>' +
      '<div class="chips" id="fjOffQ">' + [[-30, '−30 د'], [-20, '−20 د'], [-10, '−10 د'], [0, 'عند الأذان'], [10, '+10 د'], [20, '+20 د']].map(function (x) { return '<button class="chip' + (F.off === x[0] ? ' on' : '') + '" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div class="row"><label>عدد التنبيهات</label>' + stepper('fjRep', F.rep) + '</div>' +
      '<div class="row"><label>الفاصل بينها</label>' + stepper('fjGap', F.gap, ' د') + '</div>' +
      '<div class="row"><label>مدة الغفوة</label>' + stepper('fjSnz', F.snooze, ' د') + '</div>' +
      '<div class="row"><label>الصوت</label></div>' + chips('fjSnd', [['tone', '🔔 نغمة قوية'], ['adhan', '🕌 الأذان'], ['vib', '📳 اهتزاز فقط']], F.snd) +
      '<div class="chips"><button class="chip" id="fjTest">▶ تجربة المنبه</button><button class="chip" id="fjNightB">🌙 وضع الليل</button><button class="chip" id="fjIcs">📅 ملف التقويم (30 يوما)</button></div>' +
      '<p class="note fj-clockhint">⏱ الأضمن: اضبط منبه تطبيق «الساعة» غدا على <b>' + (tA ? hm(tA) : '—') + '</b>، فهو وحده يرنّ ولو كان الهاتف صامتا أو مقفلا.</p>' +
      '<p class="note">يرنّ هذا المنبه ما دام التطبيق مفتوحا؛ استعمل «وضع الليل» (الهاتف على الشاحن). وملف التقويم يضيف تنبيهين لكل فجر يعملان والهاتف مقفل، بصوت تقويم الهاتف، ولا يُسمعان إذا كان مفتاح الصامت مفعّلا.</p>';
  }
  function mount(box, again) {
    box.innerHTML = html();
    function re() { save(); mount(box, again); }
    function pick(id, fn) { $(id).onclick = function (e) { var c = e.target.closest('[data-v]'); if (!c) return; fn(c.getAttribute('data-v')); re(); }; }
    pick('fjOn', function (v) { F.on = +v; if (F.on) actx(); });
    pick('fjOffQ', function (v) { F.off = +v; });
    pick('fjSnd', function (v) { F.snd = v; });
    box.querySelectorAll('[data-s]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-s'), d = +b.getAttribute('data-d');
        if (id === 'fjOff') F.off = Math.max(-90, Math.min(90, F.off + d * 5));
        if (id === 'fjRep') F.rep = Math.max(1, Math.min(10, F.rep + d));
        if (id === 'fjGap') F.gap = Math.max(1, Math.min(15, F.gap + d));
        if (id === 'fjSnz') F.snooze = Math.max(1, Math.min(20, F.snooze + d));
        re();
      };
    });
    $('fjTest').onclick = function () { actx(); ring('تجربة'); };
    $('fjNightB').onclick = function () { MK.closeModal(); nightMode(); };
    $('fjIcs').onclick = ics;
  }
  function openModal() { MK.openModal('⏰ منبه الفجر الذكي', '<div id="fjBox"></div>'); mount($('fjBox')); }
  window.__FAJR = { mount: mount, open: openModal, next: nextAlarm, cfg: function () { return F; } };
  if (window.__PT && window.__PT.refresh) window.__PT.refresh();
})();
