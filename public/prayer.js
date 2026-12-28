/* MAMINA-Khatma v2.15.0 — أوقات الصلاة والقبلة
   Calcul : bibliothèque adhan-js 4.4.6 (Batoul Apps, licence MIT), méthode par défaut رابطة العالم الإسلامي (الفجر 18°، العشاء 17°، الظهر +1 د).
   Valeurs vérifiées le 13/12/2026 pour Nouakchott (18.0880 N, 15.9861 W) : 06:09 · 07:26 · 12:59 · 16:07 · 18:30 · 19:43 ; منتصف الليل 00:20 ; الثلث الأخير 02:16 ; القبلة 77° ; 5823 كم. */
'use strict';
(function () {
  var MK = window.__MK, A = window.adhan; if (!MK || !A) return;
  var LS = MK.LS, esc = MK.esc, toast = MK.toast;
  var $ = function (id) { return document.getElementById(id); };
  var METHODS = [['MuslimWorldLeague', 'رابطة العالم الإسلامي'], ['UmmAlQura', 'أم القرى (مكة)'], ['Egyptian', 'الهيئة المصرية'], ['Karachi', 'جامعة كراتشي'], ['NorthAmerica', 'أمريكا الشمالية'], ['MoonsightingCommittee', 'لجنة رؤية الهلال']];
  var NAMES = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
  var ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  var C = LS.json('mk_pt', null);
  if (!C || typeof C !== 'object') C = { m: 'MuslimWorldLeague', h: 0, lat: 18.0880, lng: -15.9861, place: 'نواكشوط' };
  if (!C.al) C.al = { on: 1, p: { fajr: 1, dhuhr: 1, asr: 1, maghrib: 1, isha: 1 } };
  function save() { LS.set('mk_pt', JSON.stringify(C)); }
  /* ---- الأذان : fichier choisi par l'utilisateur, gardé dans IndexedDB sur son appareil (aucun enregistrement fourni par l'application) ---- */
  var dbP = null;
  function db() { if (!dbP) dbP = new Promise(function (res, rej) { var r = indexedDB.open('mk_adhan_db', 1); r.onupgradeneeded = function () { r.result.createObjectStore('f'); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { dbP = null; rej(r.error); }; }); return dbP; }
  function idb(mode, fn) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction('f', mode), o = fn(t.objectStore('f')); t.oncomplete = function () { res(o && o.result); }; t.onerror = function () { rej(t.error); }; }); }); }
  /* v2.20.1 — مشغّل الأذان محروس : لا يُحمَّل ملف الأذان فيه إلا وقت الأذان أو التجربة، ويُوقَف فورا أيّ تشغيل لم يأمر به التطبيق
     (زر التشغيل في شاشة القفل أو مركز التحكم، سماعات بلوتوث، السيارة…)، ثم يُفرَّغ بعد الانتهاء فلا يبقى في مشغّل الهاتف. */
  var AU = new Audio(); AU.preload = 'none'; var adhanUrl = null, armed = false;
  var SILENT = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
  AU.addEventListener('play', function () { if (!armed) { try { AU.pause(); } catch (e) { } } });
  AU.addEventListener('ended', function () { if (!AU.loop) stopAdhanAll(); });
  function startAdhan(loop) {
    if (!adhanUrl) return Promise.reject(new Error('no src'));
    armed = true; AU.loop = !!loop; AU.muted = false; AU.src = adhanUrl; AU.currentTime = 0;
    return AU.play().catch(function (e) { stopAdhanAll(); throw e; });
  }
  function stopAdhanAll() {
    armed = false; AU.loop = false;
    try { AU.pause(); AU.removeAttribute('src'); AU.load(); } catch (e) { }
    try { if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'none'; } catch (e) { }
  }
  var auUrl = null, auName = LS.get('mk_adhan_name') || '';
  function loadFile() { return idb('readonly', function (st) { return st.get('adhan'); }).then(function (b) { if (b) { if (auUrl) URL.revokeObjectURL(auUrl); auUrl = URL.createObjectURL(b); adhanUrl = auUrl; } return !!b; }).catch(function () { return false; }); }
  /* أذان مدمج : المسجد النبوي — enregistrement ejaz215 (Freesound) publié sur Wikimedia Commons sous CC BY 3.0 ; copie MP3 de Commons
     (lisible sur iPhone). Téléchargé une seule fois puis gardé dans IndexedDB : fonctionne ensuite sans connexion. */
  var NB = { url: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/7/7c/33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg/33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg.mp3', name: 'أذان المسجد النبوي' };
  window.__NB_CREDIT = 'أذان المسجد النبوي: تسجيل ejaz215 على Freesound، منشور في Wikimedia Commons برخصة المشاع الإبداعي CC BY 3.0';
  if (!C.al.src) C.al.src = auName ? 'file' : 'nb';
  var nbBusy = false;
  function fetchNB() {
    if (nbBusy) return Promise.resolve(false); nbBusy = true;
    return fetch(NB.url, { mode: 'cors' }).then(function (r) { if (!r.ok) throw 0; return r.blob(); })
      .then(function (b) { if (b.size < 1e5) throw 0; return idb('readwrite', function (st) { return st.put(b, 'nb'); }).then(function () { nbBusy = false; if (C.al.src === 'nb') setSrc(); return true; }); })
      .catch(function () { nbBusy = false; return false; });
  }
  function setSrc() {
    if (C.al.src === 'file') return loadFile();
    if (C.al.src === 'tone') { adhanUrl = null; return Promise.resolve(false); }
    return idb('readonly', function (st) { return st.get('nb'); }).then(function (b) {
      if (b) { if (auUrl) URL.revokeObjectURL(auUrl); auUrl = URL.createObjectURL(b); adhanUrl = auUrl; return true; }
      adhanUrl = NB.url; if (navigator.onLine !== false) setTimeout(fetchNB, 6000); return false;
    }).catch(function () { adhanUrl = NB.url; return false; });
  }
  function srcName() { return C.al.src === 'file' ? (auName || 'ملفي') : C.al.src === 'tone' ? 'نغمة قصيرة' : NB.name; }
  setTimeout(setSrc, 0);
  /* iPhone : un élément audio « déverrouillé » par un premier toucher peut ensuite jouer seul tant que l'application est ouverte */
  var unlocked = false;
  function unlock() {
    if (unlocked || armed) return;
    armed = true; AU.loop = false; AU.muted = true; AU.src = SILENT;
    AU.play().then(function () { unlocked = true; stopAdhanAll(); AU.muted = false; }, function () { stopAdhanAll(); AU.muted = false; });
  }
  ['touchend', 'click'].forEach(function (ev) { document.addEventListener(ev, unlock, true); });
  function chime() { try { var AC = window.AudioContext || window.webkitAudioContext, c = new AC(); [0, 0.45, 0.9].forEach(function (t, i) { var o = c.createOscillator(), g = c.createGain(); o.frequency.value = [660, 880, 660][i]; g.gain.setValueAtTime(0.0001, c.currentTime + t); g.gain.exponentialRampToValueAtTime(0.35, c.currentTime + t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t + 0.4); o.connect(g); g.connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + 0.45); }); } catch (e) { } }
  function ring(k) {
    MK.openModal('🕌 حان وقت ' + (k === 'fajr' ? 'صلاة الفجر' : 'صلاة ' + NAMES[k]), '<p class="pt-ring">' + NAMES[k] + ' · ' + hm(new Date()) + '</p><div class="reader-nav"><button class="btn primary" id="ptStop">إيقاف الأذان</button></div>');
    $('ptStop').onclick = function () { stopAdhanAll(); MK.closeModal(); };
    if (adhanUrl) startAdhan(false).catch(chime); else chime();
    try { if (window.__HAP) window.__HAP([40, 60, 40]); } catch (e) { }
  }
  var fired = LS.get('mk_pt_fired') || '', owed = null;
  function praying() { var L = window.__LIVETS; return !!((window.__PRAY && window.__PRAY.on && window.__PRAY.on()) || (L && L.isOn())); }
  function checkAlarm() {
    if (!C.al.on || document.hidden) return;
    var busy = praying(); /* v2.36.1 — لا نافذة ولا صوت أثناء وضع الصلاة أو التسميع المباشر : إشعار هادئ بعده */
    if (!busy && owed) { MK.toast('🕌 دخل وقت ' + (owed === 'fajr' ? 'صلاة الفجر' : 'صلاة ' + NAMES[owed]) + ' أثناء قراءتك'); owed = null; }
    var now = new Date(), t = times(now);
    ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(function (k) {
      if (!C.al.p[k]) return;
      var key = MK.localISO(now) + ':' + k, dt = now - t[k];
      if (dt >= 0 && dt < 120000 && fired.indexOf(key) < 0) { fired = key; LS.set('mk_pt_fired', key); if (busy) owed = k; else ring(k); }
    });
  }
  setInterval(checkAlarm, 10000);
  function params() { var p = (A.CalculationMethod[C.m] || A.CalculationMethod.MuslimWorldLeague)(); p.madhab = C.h ? A.Madhab.Hanafi : A.Madhab.Shafi; return p; }
  function coords() { return new A.Coordinates(C.lat, C.lng); }
  function times(d) { return new A.PrayerTimes(coords(), d || new Date(), params()); }
  function hm(t) { return String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'); }
  function night(d) { var t = times(d); var s = new A.SunnahTimes(t); return { mid: s.middleOfTheNight, last: s.lastThirdOfTheNight }; }
  function qibla() { return A.Qibla(coords()); }
  function dist() { var r = Math.PI / 180, a = C.lat * r, b = 21.4225 * r, dl = (39.8262 - C.lng) * r; return 6371 * Math.acos(Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(dl)); }
  function next() {
    var now = new Date(), t = times(now);
    for (var i = 0; i < ORDER.length; i++) if (ORDER[i] !== 'sunrise' && t[ORDER[i]] > now) return { k: ORDER[i], at: t[ORDER[i]], t: t };
    var tm = new Date(now); tm.setDate(tm.getDate() + 1); var t2 = times(tm); return { k: 'fajr', at: t2.fajr, t: t, tomorrow: true };
  }
  function left(ms) { var m = Math.max(0, Math.round(ms / 6e4)), h = Math.floor(m / 60); m = m % 60; return h ? h + ' س ' + m + ' د' : m + ' د'; }
  /* ---- carte de l'accueil ---- */
  function renderCard() {
    var box = $('ptCard'); if (!box) return;
    var n = next(), t = n.t;
    /* v2.18.0 — الرأس على سطرين : العنوان والمكان، ثم «… بعد» وشارة المنبه، فلا يُقطع شيء */
    box.innerHTML = '<div class="pt-h"><b>أوقات الصلاة</b><small>' + esc(C.place || '') + '</small></div>' +
      '<div class="pt-sub"><span class="pt-next">' + NAMES[n.k] + ' بعد ' + left(n.at - new Date()) + '</span>' + (function () { var F = window.__FAJR, na = F && F.cfg().on ? F.next() : null; return na ? '<span class="pt-alarm">⏰ منبه الفجر ' + hm(na.at) + '</span>' : ''; })() + '</div>' +
      '<div class="pt-row">' + ORDER.map(function (k) { return '<div class="pt-c' + (k === n.k && !n.tomorrow ? ' on' : '') + (k === 'sunrise' ? ' sr' : '') + '"><small>' + NAMES[k] + '</small><b>' + hm(t[k]) + '</b></div>'; }).join('') + '</div>';
  }
  /* ---- détail ---- */
  function chips(id, list, cur) { return '<div class="chips" id="' + id + '">' + list.map(function (x) { return '<button class="chip' + (String(x[0]) === String(cur) ? ' on' : '') + '" data-v="' + esc(x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>'; }
  /* v2.20.0 — المساجد القريبة من خريطة OpenStreetMap (خادم Overpass) : لا تُطلب إلا بضغطك،
     ويُرسل إليه موقع مقرَّب (3 منازل عشرية، نحو 100 م) لا غير */
  function mosques() {
    var lat = Math.round(C.lat * 1e3) / 1e3, lng = Math.round(C.lng * 1e3) / 1e3;
    MK.openModal('المساجد القريبة', '<p class="note">حول ' + esc(C.place || '') + ' <bdi dir="ltr">(' + ll().replace('،', ',') + ')</bdi></p><div id="mqL"><div class="loading">جارٍ البحث في خريطة OpenStreetMap…</div></div>' +
      '<div class="mq-open"><a class="btn ghost" target="_blank" rel="noopener" href="https://maps.apple.com/?q=' + encodeURIComponent('مسجد') + '&sll=' + lat + ',' + lng + '">🗺 الخرائط (آبل)</a><a class="btn ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('مسجد') + '">🗺 خرائط Google</a></div>' +
      '<p class="note">البيانات من خريطة OpenStreetMap التي يحررها متطوعون، فقد ينقص منها مسجد أو يختلف اسمه. يُرسل البحث موقعا مقرّبا (نحو 100 م) إلى خوادم OpenStreetMap العامة فقط عند ضغطك هذا الزر. © OpenStreetMap contributors (ODbL).</p>');
    var q = function (r) { return '[out:json][timeout:20];nwr(around:' + r + ',' + lat + ',' + lng + ')["amenity"="place_of_worship"]["religion"="muslim"];out center 60;'; };
    /* خوادم Overpass العامة المذكورة في ويكي OpenStreetMap (تحقق 14/12/2026) : الرئيسي وخادم VK Maps معا، ويؤخذ أسرعهما ردّا، ثم Private.coffee احتياطا ؛ مهلة 8 ثوان لكل خادم */
    var SRV = ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
    var one = function (u, r) {
      var ac = window.AbortController ? new AbortController() : null, tm = ac && setTimeout(function () { ac.abort(); }, 8000);
      return fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q(r)), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ac ? ac.signal : undefined })
        .then(function (x) { if (!x.ok) throw x.status; return x.json(); })
        .then(function (j) { clearTimeout(tm); if (!j || !j.elements || (j.remark && /error/i.test(j.remark) && !j.elements.length)) throw 'remark'; return j; }, function (e) { clearTimeout(tm); throw e; });
    };
    var any = function (ps) { return new Promise(function (ok, ko) { var n = ps.length; ps.forEach(function (p) { p.then(ok, function () { if (--n === 0) ko('all'); }); }); }); };
    /* الطريق الأول : وسيط التطبيق على Vercel (/api/mosques) يستعلم الخوادم من جهته، فلا تعيقه قيود المتصفح ؛ والثاني : الخوادم مباشرة */
    var viaApi = function (r) {
      var ac = window.AbortController ? new AbortController() : null, tm = ac && setTimeout(function () { ac.abort(); }, 20000);
      return fetch('/api/mosques?lat=' + lat + '&lng=' + lng + '&r=' + r, { signal: ac ? ac.signal : undefined }).then(function (x) { clearTimeout(tm); if (!x.ok) throw x.status; return x.json(); })
        .then(function (j) { if (!j || !Array.isArray(j.elements)) throw 'bad'; return { elements: j.elements.map(function (e) { return { lat: e.lat, lon: e.lon, tags: e.name ? { name: e.name } : {} }; }) }; });
    };
    var get = function (r) { return viaApi(r).catch(function () { return viaApi(r); }).catch(function () { return any([one(SRV[0], r), one(SRV[1], r)]).catch(function () { return one(SRV[2], r); }); }); };
    var hav = function (a, b, c, d) { var R = Math.PI / 180, x = Math.sin((c - a) * R / 2), y = Math.sin((d - b) * R / 2); return 2 * 6371000 * Math.asin(Math.sqrt(x * x + Math.cos(a * R) * Math.cos(c * R) * y * y)); };
    get(2500).then(function (j) { return (j.elements || []).length >= 3 ? j : get(8000); }).then(function (j) {
      var L = (j.elements || []).map(function (e) { var la = e.lat || (e.center && e.center.lat), lo = e.lon || (e.center && e.center.lon); return { n: (e.tags && (e.tags['name:ar'] || e.tags.name)) || 'مسجد', la: la, lo: lo, d: hav(C.lat, C.lng, la, lo) }; }).filter(function (x) { return x.la; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 25);
      if (!$('mqL')) return;
      $('mqL').innerHTML = L.length ? '<div class="mq-list">' + L.map(function (x) { return '<a class="mq" href="https://www.openstreetmap.org/?mlat=' + x.la + '&mlon=' + x.lo + '#map=18/' + x.la + '/' + x.lo + '" target="_blank" rel="noopener"><b>🕌 ' + esc(x.n) + '</b><span>' + (x.d < 1000 ? Math.round(x.d / 10) * 10 + ' م' : (x.d / 1000).toFixed(1) + ' كم') + '</span></a>'; }).join('') + '</div>' : '<p class="note">لم يُعثر على مساجد مسجلة في الخريطة ضمن 8 كم.</p>';
    }).catch(function () { if ($('mqL')) $('mqL').innerHTML = '<p class="note" style="color:#b42318">تعذّر الاتصال بخوادم الخريطة الآن. أعد المحاولة بعد قليل، أو افتح البحث في تطبيق الخرائط بالزرين أدناه.</p>'; });
  }
  function ll() { return Math.abs(C.lat).toFixed(4) + '° ' + (C.lat >= 0 ? 'N' : 'S') + '، ' + Math.abs(C.lng).toFixed(4) + '° ' + (C.lng >= 0 ? 'E' : 'W'); }
  function settingsHTML() {
    return '<div class="row"><label>طريقة الحساب</label></div>' + chips('ptM', METHODS, C.m) +
      '<div class="row"><label>العصر</label></div>' + chips('ptH', [[0, 'الجمهور (ظل المثل)'], [1, 'الحنفي (ظل المثلين)']], C.h) +
      '<div class="row"><label>الموقع</label><span class="note" id="ptPlace">' + esc(C.place || '') + ' · <span dir="ltr">' + ll() + '</span></span></div>' +
      '<div class="chips"><button class="chip" id="ptGeo">📍 استعمال موقعي الحالي</button><button class="chip" id="ptNkc">نواكشوط</button></div>' +
      '<h4>الأذان عند دخول الوقت</h4>' + chips('ptAlOn', [[1, 'مفعّل'], [0, 'متوقف']], C.al.on) +
      '<div class="chips" id="ptAlP">' + ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map(function (k) { return '<button class="chip' + (C.al.p[k] ? ' on' : '') + '" data-k="' + k + '">' + NAMES[k] + '</button>'; }).join('') + '</div>' +
      '<div class="row"><label>صوت الأذان</label><span class="note" id="ptAuN">' + esc(srcName()) + '</span></div>' +
      chips('ptSrc', [['nb', '🕌 أذان المسجد النبوي'], ['file', '📂 ملف من هاتفي'], ['tone', 'نغمة قصيرة']], C.al.src) +
      '<div class="chips"><label class="chip">📂 اختر أذانا من ملفاتك<input type="file" accept="audio/*" id="ptAuF" hidden></label><button class="chip" id="ptAuT">▶ تجربة</button>' + (auName ? '<button class="chip" id="ptAuD">حذف الملف</button>' : '') + '</div>' +
      '<p class="note">أذان المسجد النبوي مدمج في التطبيق (يُنزَّل مرة واحدة ثم يعمل دون اتصال). ويمكنك اختيار تسجيل آخر من ملفات هاتفك، كالأذان الموريتاني؛ يُحفظ في هاتفك فقط. يُرفع الأذان عند دخول الوقت <b>ما دام التطبيق مفتوحا على الشاشة</b>؛ تطبيقات الويب لا تستطيع الرنين وهي مغلقة أو والهاتف مقفل.</p>';
  }
  function bindSettings(after) {
    function pick(id, fn) { $(id).onclick = function (e) { var c = e.target.closest('[data-v]'); if (!c) return; if (fn(c.getAttribute('data-v')) === false) return; $(id).querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === c); }); save(); renderCard(); if (after) after(); }; }
    pick('ptSrc', function (v) { if (v === 'file' && !auName) { toast('اختر الملف أولا من زر «اختر أذانا من ملفاتك»', 'error'); return false; } C.al.src = v; setSrc(); $('ptAuN').textContent = srcName(); });
    pick('ptM', function (v) { C.m = v; }); pick('ptH', function (v) { C.h = +v; }); pick('ptAlOn', function (v) { C.al.on = +v; });
    $('ptAlP').onclick = function (e) { var c = e.target.closest('[data-k]'); if (!c) return; var k = c.getAttribute('data-k'); C.al.p[k] = C.al.p[k] ? 0 : 1; c.classList.toggle('on', !!C.al.p[k]); save(); };
    $('ptAuT').onclick = function () { if (adhanUrl) { startAdhan(false).then(function () { setTimeout(function () { if (armed) stopAdhanAll(); }, 15000); }, chime); } else chime(); };
    $('ptAuF').onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      if (f.size > 15e6) { toast('الملف كبير جدا (أكثر من 15 ميغابايت)', 'error'); return; }
      idb('readwrite', function (st) { return st.put(f, 'adhan'); }).then(function () { auName = f.name; LS.set('mk_adhan_name', auName); C.al.src = 'file'; save(); return setSrc(); }).then(function () { $('ptAuN').textContent = srcName(); $('ptSrc').querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-v') === 'file'); }); toast('حُفظ الأذان في هاتفك'); }, function () { toast('تعذّر حفظ الملف', 'error'); });
    };
    if ($('ptAuD')) $('ptAuD').onclick = function () { idb('readwrite', function (st) { return st.delete('adhan'); }).then(function () { auName = ''; LS.set('mk_adhan_name', ''); if (C.al.src === 'file') { C.al.src = 'nb'; save(); setSrc(); } $('ptAuN').textContent = srcName(); toast('حُذف الملف'); }); };
    $('ptNkc').onclick = function () { C.lat = 18.0880; C.lng = -15.9861; C.place = 'نواكشوط'; save(); renderCard(); if (after) after(); else MK.showSettings && MK.showSettings(); };
    $('ptGeo').onclick = function () {
      if (!navigator.geolocation) { toast('الموقع غير متاح في هذا المتصفح', 'error'); return; }
      toast('جارٍ تحديد الموقع…');
      navigator.geolocation.getCurrentPosition(function (p) {
        C.lat = Math.round(p.coords.latitude * 1e4) / 1e4; C.lng = Math.round(p.coords.longitude * 1e4) / 1e4; C.place = 'موقعي'; save(); renderCard(); toast('حُدِّث الموقع'); if (after) after(); else if ($('ptPlace')) $('ptPlace').innerHTML = 'موقعي · <span dir="ltr">' + ll() + '</span>';
      }, function () { toast('لم يُسمح بتحديد الموقع؛ بقي الموقع السابق', 'error'); }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 6e5 });
    };
  }
  function showDetail() {
    var t = times(), n = night(), q = qibla(), nx = next();
    var tz = -new Date().getTimezoneOffset() / 60;
    MK.openModal('أوقات الصلاة',
      '<div class="pt-list">' + ORDER.map(function (k) { return '<div class="pt-li' + (k === nx.k && !nx.tomorrow ? ' on' : '') + '"><span>' + NAMES[k] + '</span><b>' + hm(t[k]) + '</b></div>'; }).join('') + '</div>' +
      '<h4>الليل</h4><div class="pt-list"><div class="pt-li"><span>منتصف الليل</span><b>' + hm(n.mid) + '</b></div><div class="pt-li"><span>الثلث الأخير من الليل</span><b>' + hm(n.last) + '</b></div></div>' +
      '<h4>القبلة</h4><div class="pt-qb"><div class="pt-cmp" id="ptCmp"><i class="pt-n">ش</i><span class="pt-arr" id="ptArr" style="transform:rotate(' + q.toFixed(1) + 'deg)">🕋</span></div>' +
      '<div><b>' + Math.round(q) + '° من الشمال</b><small class="note">المسافة إلى الكعبة: ' + Math.round(dist()) + ' كم</small><button class="chip" id="ptCmpOn">🧭 تشغيل البوصلة</button><small class="note" id="ptCmpN"></small></div></div>' +
      '<button class="btn ghost" id="ptMosq" style="width:100%;margin:4px 0 4px">🕌 المساجد القريبة</button>' +
      '<button class="btn ghost" id="ptFajr" style="width:100%;margin:4px 0 10px">⏰ منبه الفجر الذكي' + (window.__FAJR && window.__FAJR.cfg().on && window.__FAJR.next() ? ' · ' + hm(window.__FAJR.next().at) : '') + '</button>' +
      '<h4>المعطيات</h4>' + settingsHTML() +
      '<p class="note">التوقيت: UTC' + (tz >= 0 ? '+' : '') + tz + ' · الأوقات محسوبة فلكيا على هاتفك (مكتبة adhan، رخصة MIT)، وقد تختلف دقيقة أو دقيقتين عن تقويم بلدك.</p>');
    bindSettings(showDetail);
    $('ptCmpOn').onclick = compass;
    $('ptFajr').onclick = function () { if (window.__FAJR) window.__FAJR.open(); };
    if ($('ptMosq')) $('ptMosq').onclick = mosques;
  }
  /* ---- boussole (iPhone : autorisation demandée au toucher) ---- */
  var cmpOn = false;
  function onOri(e) {
    var hd = e.webkitCompassHeading != null ? e.webkitCompassHeading : (e.absolute && e.alpha != null ? 360 - e.alpha : null);
    var a = $('ptArr'), n = $('ptCmpN'); if (!a) return;
    if (hd == null) { if (n) n.textContent = 'لا تتوفر بوصلة في هذا الجهاز'; return; }
    a.style.transform = 'rotate(' + (qibla() - hd).toFixed(1) + 'deg)'; $('ptCmp').style.setProperty('--hd', (-hd).toFixed(1) + 'deg');
    if (n) { var off = ((qibla() - hd) % 360 + 540) % 360 - 180; n.textContent = Math.abs(off) < 5 ? '✓ أنت متجه إلى القبلة' : 'أدر الهاتف ' + Math.round(Math.abs(off)) + '° ' + (off > 0 ? 'يمينا' : 'يسارا'); }
  }
  function compass() {
    function go() { if (cmpOn) return; cmpOn = true; window.addEventListener('deviceorientationabsolute', onOri, true); window.addEventListener('deviceorientation', onOri, true); $('ptCmpN').textContent = 'ضع الهاتف أفقيا بعيدا عن المعادن'; }
    try {
      if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().then(function (s) { if (s === 'granted') go(); else toast('لم يُسمح بالبوصلة', 'error'); }, function () { toast('تعذّر تشغيل البوصلة', 'error'); });
      else if (window.DeviceOrientationEvent) go(); else toast('لا تتوفر بوصلة في هذا الجهاز', 'error');
    } catch (e) { toast('تعذّر تشغيل البوصلة', 'error'); }
  }
  /* ---- montage ---- */
  var card = document.createElement('button'); card.className = 'card pt-card'; card.id = 'ptCard'; card.type = 'button';
  var qc = $('quickCards'); if (qc) qc.parentNode.insertBefore(card, qc);
  card.onclick = showDetail;
  renderCard(); setInterval(renderCard, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) renderCard(); });
  /* v2.24.0 — لشاشة الترحيب : تحديد الموقع تلقائيا أو اختيار مدينة */
  function geoSet(done) {
    if (!navigator.geolocation) { toast('الموقع غير متاح في هذا المتصفح', 'error'); if (done) done(false); return; }
    toast('جارٍ تحديد الموقع…');
    navigator.geolocation.getCurrentPosition(function (p) { C.lat = Math.round(p.coords.latitude * 1e4) / 1e4; C.lng = Math.round(p.coords.longitude * 1e4) / 1e4; C.place = 'موقعي'; save(); renderCard(); toast('حُدِّد موقعك'); if (done) done(true); },
      function () { toast('لم يُسمح بتحديد الموقع؛ يمكنك تحديده لاحقا من «أوقات الصلاة»', 'error'); if (done) done(false); }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 6e5 });
  }
  window.__PT = { geo: geoSet, setPlace: function (lat, lng, pl) { C.lat = lat; C.lng = lng; C.place = pl; save(); renderCard(); }, refresh: function () { try { renderCard(); } catch (e) { } }, asr: function (d) { return times(d).asr; }, times: times, hm: hm, playAdhan: function () { return startAdhan(true); }, stopAdhan: stopAdhanAll, unlock: unlock, _au: AU, _st: function () { return { armed: armed, src: AU.getAttribute('src') || '', paused: AU.paused, url: adhanUrl }; }, mountSettings: function (box) { box.innerHTML = settingsHTML(); bindSettings(null); } };
})();
