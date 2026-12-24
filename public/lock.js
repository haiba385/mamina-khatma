/* MAMINA-Khatma — قفل التطبيق برمز (4 أحرف أو أرقام على الأقل) لحماية البيانات من عبث الأطفال.
   يُحفظ في الهاتف بصمةُ الرمز فقط (SHA-256 مع ملح)، لا الرمز نفسه. */
(function () {
  var KEY = 'mk_lock';
  function idle() { var L = get(); return L && typeof L.idle === 'number' ? L.idle : 60000; }
  function get() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function set(v) { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch (e) { } }
  function norm(c) { return String(c || '').trim().replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); }).toLowerCase(); }
  function valid(c) { return norm(c).length >= 4; }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function hash(code, salt) {
    var s = salt + '|' + norm(code);
    if (window.crypto && crypto.subtle && window.TextEncoder) return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(hex);
    var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return Promise.resolve('d' + (h >>> 0).toString(16));
  }
  function setIdle(ms) { var L = get(); if (!L) return; L.idle = ms; set(L); }
  function check(code) { var L = get(); if (!L) return Promise.resolve(true); return hash(code, L.salt).then(function (h) { return h === L.h; }); }
  function setCode(code, hint) {
    var salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
    var old = get();
    return hash(code, salt).then(function (h) { var v = { h: h, salt: salt, hint: String(hint || '').slice(0, 60), at: Date.now() }; if (old && typeof old.idle === 'number') v.idle = old.idle; set(v); });
  }
  /* ---------- écran de verrouillage ---------- */
  var ov = null, fails = 0, waitUntil = 0;
  function build() {
    ov = document.createElement('div'); ov.id = 'lockOv'; ov.setAttribute('dir', 'rtl');
    ov.innerHTML = '<div class="lk-box"><img src="/icons/icon2-192.png" alt="" class="lk-logo"><h2>ختمة مامين</h2><p>أدخل رمز الدخول</p>' +
      '<input id="lkIn" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="text" placeholder="••••">' +
      '<button id="lkGo">فتح</button><p id="lkMsg" class="lk-msg"></p></div>';
    document.body.appendChild(ov);
    var inp = ov.querySelector('#lkIn');
    function tryOpen() {
      if (Date.now() < waitUntil) return;
      check(inp.value).then(function (ok) {
        if (ok) { fails = 0; ov.hidden = true; inp.value = ''; document.documentElement.classList.remove('mk-locked'); return; }
        fails++; inp.value = ''; var m = ov.querySelector('#lkMsg'), L = get();
        if (fails >= 5) { waitUntil = Date.now() + 30000; m.textContent = 'محاولات كثيرة. انتظر 30 ثانية.'; setTimeout(function () { m.textContent = ''; }, 30000); fails = 0; }
        else m.textContent = 'الرمز غير صحيح' + (fails >= 3 && L && L.hint ? ' · التلميح: ' + L.hint : '');
        try { navigator.vibrate && navigator.vibrate(80); } catch (e) { }
      });
    }
    ov.querySelector('#lkGo').onclick = tryOpen;
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') tryOpen(); });
  }
  function lock() {
    if (!get()) return;
    if (!ov) build();
    ov.hidden = false; document.documentElement.classList.add('mk-locked');
    setTimeout(function () { try { ov.querySelector('#lkIn').focus(); } catch (e) { } }, 100);
  }
  var hiddenAt = 0;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt >= idle()) lock();
  });
  if (get()) { document.documentElement.classList.add('mk-locked'); if (document.body) lock(); else document.addEventListener('DOMContentLoaded', lock); }
  window.__LOCK = { get: get, set: set, setCode: setCode, setIdle: setIdle, check: check, valid: valid, lock: lock };
})();
