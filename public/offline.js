/* MAMINA-Khatma — حفظ التلاوات للاستماع دون اتصال (v2.25.0)
   تُحفظ الملفات في ذاكرة «khatma-audio-v1» (لا يمسحها تحديث التطبيق)، ويقرؤها عامل الخدمة عند التشغيل مع دعم طلب الأجزاء (Range).
   ما يُحفظ : سورة، أو ورد اليوم، أو جزء، أو المصحف كاملا لقارئ التلاوة؛ ومقطع الحفظ لقارئ الحفظ. ويُحفظ معها توقيت الآيات. */
(function () {
  'use strict';
  var MK = window.__MK; if (!MK) return;
  var $ = function (id) { return document.getElementById(id); }, esc = MK.esc, toast = MK.toast, LS = MK.LS;
  var CN = 'khatma-audio-v1';
  function list() { try { return JSON.parse(LS.get('mk_offl') || '[]'); } catch (e) { return []; } }
  function saveList(l) { LS.set('mk_offl', JSON.stringify(l)); }
  function mb(b) { return b >= 1048576 ? (Math.round(b / 104857.6) / 10) + ' م.ب' : Math.max(1, Math.round(b / 1024)) + ' ك.ب'; }
  function ok() { return 'caches' in window; }
  var busy = null;
  /* تحميل قائمة روابط إلى الذاكرة، ملفا ملفا، مع شريط تقدّم وإمكان الإيقاف */
  function download(urls, label, gid) {
    if (!ok()) { toast('هذا المتصفح لا يسمح بالحفظ دون اتصال', 'error'); return; }
    if (busy) { toast('يوجد تحميل جارٍ؛ انتظر حتى ينتهي', 'error'); return; }
    if (!navigator.onLine) { toast('التحميل يحتاج إلى اتصال بالإنترنت', 'error'); return; }
    urls = urls.filter(function (u, i) { return urls.indexOf(u) === i; });
    busy = { stop: false };
    MK.openModal('⬇ حفظ للاستماع دون اتصال', '<p class="note"><b>' + esc(label) + '</b></p><div class="ofl-prog"><i id="oflBar"></i></div><p class="note" id="oflT">جارٍ التحضير…</p><button class="btn ghost" id="oflStop" style="width:100%">إيقاف التحميل</button><p class="note">يمكنك إغلاق هذه النافذة؛ يستمر التحميل ما دام التطبيق مفتوحا.</p>');
    $('oflStop').onclick = function () { if (busy) busy.stop = true; };
    var done = 0, bytes = 0, fails = 0, saved = [];
    caches.open(CN).then(function (c) {
      var i = 0;
      function next() {
        if (busy.stop || i >= urls.length) return finish(c);
        var u = urls[i++];
        c.match(u).then(function (m) {
          if (m) { done++; saved.push(u); return m.clone().blob().then(function (b) { bytes += b.size; }, function () { }); }
          return fetch(u, { mode: 'cors' }).catch(function () { return fetch(u, { mode: 'no-cors' }); }).then(function (r) {
            if (!r || (!r.ok && r.type !== 'opaque')) throw 0;
            var keep = r.clone();
            return r.blob().then(function (b) { bytes += b.size || 0; return c.put(u, keep); }).then(function () { done++; saved.push(u); });
          }).catch(function () { fails++; });
        }).then(function () {
          if ($('oflT')) { $('oflT').textContent = 'حُفظ ' + done + ' من ' + urls.length + ' ملفا · ' + mb(bytes) + (fails ? ' · تعذّر ' + fails : ''); $('oflBar').style.width = Math.round((done + fails) / urls.length * 100) + '%'; }
          next();
        });
      }
      next();
    });
    function finish() {
      var stopped = busy.stop; busy = null;
      if (saved.length) {
        var l = list().filter(function (g) { return g.id !== gid; });
        l.unshift({ id: gid, label: label, urls: saved, bytes: bytes, t: Date.now(), partial: saved.length < urls.length });
        saveList(l);
      }
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }
      if ($('oflT')) $('oflT').textContent = (stopped ? 'أُوقف التحميل. ' : fails ? 'انتهى مع ' + fails + ' ملفات لم تُحفظ (أعد المحاولة لاحقا). ' : '✓ حُفظ كله، ويُسمع الآن دون اتصال. ') + 'المجموع: ' + mb(bytes);
      if ($('oflStop')) { $('oflStop').textContent = 'التلاوات المحفوظة'; $('oflStop').onclick = manage; }
      if (!$('oflT')) toast(stopped ? 'أُوقف التحميل' : '✓ حُفظ «' + label + '» للاستماع دون اتصال');
    }
  }
  /* ما يقابل السور والأجزاء */
  function R() { var r = window.__RECITE; if (!r) return null; var id = +LS.get('mk_recite') || 14; return r.reads.filter(function (x) { return x.id === id; })[0] || r.reads[0]; }
  function surahFiles(rd, ss) { var r = window.__RECITE, u = []; ss.forEach(function (s) { u.push(r.urlOf(rd, s)); u.push(r.timingUrl(rd.id, s)); }); return u; }
  function surasOfPages(a, b) { return MK.loadAll().then(function (rows) { var ss = []; rows.forEach(function (x) { if (x[0] >= a && x[0] <= b && ss.indexOf(x[1]) < 0) ss.push(x[1]); }); return ss; }); }
  function sname(s) { return MK.S.meta ? MK.S.meta.suras[s] : s; }
  function choose() {
    var rd = R(); if (!rd) return;
    var top = (MK.reader.open() && MK.reader.top()) || '1:1', s = +top.split(':')[0];
    var d = MK.currentDay ? MK.currentDay() : 1, rg = MK.dayRange ? MK.dayRange(d) : null;
    MK.openModal('⬇ الاستماع دون اتصال',
      '<p class="note">تُحفظ التلاوة في هاتفك بصوت <b>' + esc(rd.n) + '</b> (غيّر القارئ من شريط التلاوة)، ومعها توقيت الآيات. التحميل يحتاج إلى اتصال مرة واحدة.</p>' +
      '<div class="ofl-opts">' +
      '<button class="btn primary" data-o="s">📖 سورة ' + esc(sname(s)) + '</button>' +
      (rg ? '<button class="btn ghost" data-o="w">🗓 ورد اليوم (ص ' + rg.start + '–' + rg.end + ')</button>' : '') +
      '<div class="row"><label>جزء</label><select class="field" style="width:auto" id="oflJ">' + Array.apply(null, { length: 30 }).map(function (_, i) { return '<option value="' + (i + 1) + '">الجزء ' + (i + 1) + '</option>'; }).join('') + '</select><button class="btn ghost sm" data-o="j">⬇ حفظ</button></div>' +
      '<button class="btn ghost" data-o="all">🕋 المصحف كاملا (114 سورة)</button>' +
      '<p class="note">المصحف كاملا قد يبلغ مئات الميغابايت؛ والأيسر أن تحفظ جزءا جزءا. ومقطع الحفظ يُحفظ من تبويب «الحفظ».</p></div>' +
      '<button class="btn ghost" id="oflMan" style="width:100%;margin-top:6px">🎧 التلاوات المحفوظة</button>');
    $('mBody').querySelector('.ofl-opts').onclick = function (e) {
      var b = e.target.closest('[data-o]'); if (!b) return; var o = b.getAttribute('data-o');
      if (o === 's') download(surahFiles(rd, [s]), 'سورة ' + sname(s) + ' — ' + rd.n, rd.id + ':s' + s);
      else if (o === 'w' && rg) surasOfPages(rg.start, rg.end).then(function (ss) { download(surahFiles(rd, ss), 'ورد اليوم ' + d + ' (' + ss.map(sname).join('، ') + ') — ' + rd.n, rd.id + ':w' + rg.start); });
      else if (o === 'j') juz(+$('oflJ').value, rd);
      else if (o === 'all') MK.confirmBox('حفظ المصحف كاملا بصوت ' + rd.n + '؟ قد يستغرق وقتا ويشغل مساحة كبيرة من الهاتف. الأفضل أن يكون الهاتف على شبكة Wi-Fi.', function () { var ss = []; for (var i = 1; i <= 114; i++) ss.push(i); download(surahFiles(rd, ss), 'المصحف كاملا — ' + rd.n, rd.id + ':all'); }, 'ابدأ التحميل');
    };
    $('oflMan').onclick = manage;
  }
  /* صفحات الجزء من pagemeta ([سورة، جزء، حزب، ربع] لكل صفحة) */
  function juz(j, rd) {
    var pm = MK.S.pm, a = null, b = null;
    if (pm) pm.forEach(function (x, i) { if (x[1] === j) { if (a === null) a = i + 1; b = i + 1; } });
    if (a === null) { a = j === 1 ? 1 : (j - 1) * 20 + 2; b = j === 30 ? 604 : j * 20 + 1; }
    surasOfPages(a, b).then(function (ss) { download(surahFiles(rd, ss), 'الجزء ' + j + ' (' + ss.map(sname).join('، ') + ') — ' + rd.n, rd.id + ':j' + j); });
  }
  function manage() {
    var l = list(), tot = l.reduce(function (s, g) { return s + (g.bytes || 0); }, 0);
    MK.openModal('🎧 التلاوات المحفوظة',
      '<p class="note" id="oflEst">ما حفظته: ' + mb(tot) + '</p>' +
      (l.length ? l.map(function (g, i) { return '<div class="ofl-item"><div><b>' + esc(g.label) + '</b><small>' + g.urls.length + ' ملفا · ' + mb(g.bytes || 0) + (g.partial ? ' · ناقص' : '') + '</small></div><button class="link danger" data-del="' + i + '">حذف</button></div>'; }).join('') : '<p class="note">لم تحفظ شيئا بعد.</p>') +
      '<button class="btn primary" id="oflAdd" style="width:100%;margin-top:8px">⬇ احفظ تلاوة جديدة</button>');
    try { if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(function (e) { if ($('oflEst')) $('oflEst').textContent = 'ما حفظته: ' + mb(tot) + ' · المتاح للتطبيق في هذا الهاتف: نحو ' + mb(Math.max(0, (e.quota || 0) - (e.usage || 0))); }); } catch (e) { }
    $('oflAdd').onclick = choose;
    $('mBody').querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = function () {
        var i = +b.getAttribute('data-del'), g = list()[i]; if (!g) return;
        MK.confirmBox('حذف «' + g.label + '» من الهاتف؟', function () {
          var rest = list(); rest.splice(i, 1); saveList(rest);
          var still = {}; rest.forEach(function (x) { x.urls.forEach(function (u) { still[u] = 1; }); });
          caches.open(CN).then(function (c) { return Promise.all(g.urls.filter(function (u) { return !still[u]; }).map(function (u) { return c.delete(u); })); }).then(function () { toast('حُذف'); manage(); });
        }, 'حذف');
      };
    });
  }
  /* مقطع الحفظ : روابط آياته لقارئ الحفظ المختار */
  function saveHifz() {
    var H = window.__HIFZ; if (!H || !H.segUrls) return;
    H.segUrls().then(function (o) { if (!o || !o.urls.length) { toast('اختر مقطعا أولا', 'error'); return; } download(o.urls, 'مقطع الحفظ: ' + o.label + ' — ' + o.qari, 'h:' + o.key); });
  }
  window.__OFFL = { choose: choose, manage: manage, saveHifz: saveHifz, download: download };
})();
