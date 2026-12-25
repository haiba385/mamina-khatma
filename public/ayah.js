/* MAMINA-Khatma — بطاقة الآية : التفسير (القرطبي وغيره) وإضافة علامة
   النصوص من spa5k/tafsir_api (MIT، مأخوذة من quran.com/QUL)، مرقّمة بالعدّ الكوفي؛
   تُحوَّل آية ورش إلى ما يقابلها بالجدول warsh2hafs.json. */
(function () {
  var MK = window.__MK; if (!MK) return;
  var esc = MK.esc, toast = MK.toast, $ = function (id) { return document.getElementById(id); };
  var BASE = 'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@311a038bf532fa84566ca1bb2cdbeb210da3d5ed/tafsir/';
  var TAFS = [
    ['ar-tafseer-al-qurtubi', 'القرطبي — الجامع لأحكام القرآن'],
    ['tafsir-ibn-juzay', 'ابن جزي — التسهيل لعلوم التنزيل'],
    ['ar-tafseer-tahrir-al-tanwir', 'ابن عاشور — التحرير والتنوير'],
    ['ar-tafsir-al-tabari', 'الطبري — جامع البيان'],
    ['ar-tafsir-ibn-kathir', 'ابن كثير — تفسير القرآن العظيم'],
    ['ar-tafsir-al-baghawi', 'البغوي — معالم التنزيل'],
    ['ar-tafseer-al-saddi', 'السعدي — تيسير الكريم الرحمن'],
    ['ar-tafsir-muyassar', 'التفسير الميسر (مجمع الملك فهد)']
  ];
  var W2H = null;
  function map() { return W2H ? Promise.resolve(W2H) : fetch('/data/warsh2hafs.json').then(function (r) { return r.json(); }).then(function (j) { W2H = j; return j; }); }
  function pref() { var v = MK.LS.get('mk_tafsir'); return TAFS.some(function (t) { return t[0] === v; }) ? v : TAFS[0][0]; }
  function fmt(t) {
    t = esc(String(t || ''));
    t = t.replace(/\[\[([\s\S]*?)\]\]/g, '<span class="tf-fn">[$1]</span>');
    return t.split(/\n{2,}/).map(function (p) { return '<p>' + p.replace(/\n/g, '<br>') + '</p>'; }).join('');
  }
  function load(slug, s, hs) {
    return Promise.all(hs.map(function (h) {
      return fetch(BASE + slug + '/' + s + '/' + h + '.json').then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (j) { return { h: h, t: j.text || '' }; });
    }));
  }
  /* تحميل نص التفسير لآية بعدّ ورش (قد تقابل آيتين في العدّ الكوفي) */
  function textOf(slug, s, a) {
    return map().then(function (m) {
      var hs = (m[s] && m[s][a]) || [a];
      var note = hs.length > 1 || hs[0] !== a ? '<p class="note">هذه الآية في عدّ ورش تقابل ' + (hs.length > 1 ? 'الآيات ' + hs.join(' و') : 'الآية ' + hs[0]) + ' في العدّ الكوفي الذي رُتّب عليه التفسير.</p>' : '';
      return load(slug, s, hs).then(function (parts) {
        var body = parts.map(function (p) { return (parts.length > 1 ? '<h5>الآية ' + p.h + ' (العدّ الكوفي)</h5>' : '') + fmt(p.t); }).join('');
        return note + (body.replace(/<[^>]+>/g, '').trim() ? body : '<p class="note">لا يوجد تعليق مستقل على هذه الآية في هذا التفسير؛ قد يكون الكلام عليها ضمن ما قبلها أو ما بعدها.</p>');
      });
    });
  }
  /* ===== v2.28.0 — التفسير بملء الشاشة : النص وحده، ولسان الحافة يُظهر الأدوات (الإغلاق، التفسير، الحركة التلقائية،
     السرعة، الخط، الآية السابقة والتالية)، وتختفي وحدها بعد 10 ثوانٍ. الحركة تتوقف بنقرتين سريعتين أو بزر ⇊ ===== */
  var TV = null, tvTimer = null, tvAcc = 0, tvLastTap = 0, CNT = null;
  function tvSpeed() { var v = +MK.LS.get('mk_tf_speed'); return v >= 1 && v <= 10 ? v : 3; }
  function tvFs() { var v = +MK.LS.get('mk_tf_fs'); return v >= 16 && v <= 40 ? v : 23; }
  function counts() { if (CNT) return Promise.resolve(CNT); return MK.loadAll().then(function (r) { CNT = {}; r.forEach(function (x) { CNT[x[1]] = Math.max(CNT[x[1]] || 0, x[2]); }); return CNT; }); }
  function tvBuild() {
    if (TV) return TV;
    var d = document.createElement('div'); d.className = 'tfview fs'; d.id = 'tfView'; d.hidden = true;
    d.innerHTML = '<div class="tfv-bar"><button class="icon-btn dark" id="tvX" aria-label="إغلاق التفسير">✕</button><div class="tfv-t"><span id="tvT"></span><small id="tvS"></small></div>' +
      '<button class="icon-btn dark" id="tvPrev" aria-label="الآية السابقة">›</button><button class="icon-btn dark" id="tvNext" aria-label="الآية التالية">‹</button>' +
      '<div class="tfv-row"><select class="field" id="tvSel" aria-label="اختيار التفسير">' + TAFS.map(function (t) { return '<option value="' + t[0] + '">' + t[1] + '</option>'; }).join('') + '</select>' +
      '<button class="icon-btn dark" id="tvSm" aria-label="تصغير الخط">ا-</button><button class="icon-btn dark" id="tvBg" aria-label="تكبير الخط">ا+</button></div>' +
      '<div class="tfv-row"><button class="icon-btn dark" id="tvSlow" aria-label="إبطاء الحركة">−</button><button class="icon-btn dark play" id="tvPlay" aria-label="الحركة التلقائية للتفسير">⇊</button><span class="spd">السرعة <b id="tvSpd"></b></span><button class="icon-btn dark" id="tvFast" aria-label="تسريع الحركة">+</button></div></div>' +
      '<div class="tfv-body" id="tvBody"></div><button class="fs-edge" id="tvEdge" aria-label="إظهار أدوات التفسير"><span>⚙</span></button>';
    document.body.appendChild(d); TV = { el: d, s: 1, a: 1, slug: pref() };
    var ah = MK.autoHide ? MK.autoHide({ el: d, shown: function () { return !d.hidden && !d.classList.contains('fs'); }, hide: function () { tvBars(false); }, busy: function () { return document.activeElement === $('tvSel'); }, ignore: function (t) { return !!t.closest('#tvBody'); } }) : { arm: function () { }, cancel: function () { } };
    TV.ah = ah;
    $('tvEdge').onclick = function () { tvBars(d.classList.contains('fs')); };
    $('tvX').onclick = tvClose;
    $('tvSel').onchange = function () { TV.slug = this.value; MK.LS.set('mk_tafsir', this.value); tvShow(); };
    $('tvSm').onclick = function () { tvFont(tvFs() - 2); };
    $('tvBg').onclick = function () { tvFont(tvFs() + 2); };
    $('tvPlay').onclick = function () { if (tvTimer) tvStop(); else tvStart(); };
    $('tvSlow').onclick = function () { tvSetSpeed(tvSpeed() - 1); };
    $('tvFast').onclick = function () { tvSetSpeed(tvSpeed() + 1); };
    $('tvPrev').onclick = function () { tvGo(-1); };
    $('tvNext').onclick = function () { tvGo(1); };
    var hold = false;
    ['touchstart', 'pointerdown'].forEach(function (ev) { $('tvBody').addEventListener(ev, function () { hold = true; }, { passive: true }); });
    ['touchend', 'touchcancel', 'pointerup'].forEach(function (ev) { $('tvBody').addEventListener(ev, function () { hold = false; }, { passive: true }); });
    $('tvBody').addEventListener('click', function () { var t = Date.now(); if (tvTimer && t - tvLastTap < 380) { tvStop(); toast('توقفت الحركة'); } tvLastTap = t; });
    TV.held = function () { return hold; };
    document.addEventListener('keydown', function (e) { if (!d.hidden && e.key === 'Escape') tvClose(); });
    return TV;
  }
  function tvBars(show) { var d = TV.el; d.classList.toggle('fs', !show); $('tvEdge').classList.toggle('open', show); if (show) TV.ah.arm(); else TV.ah.cancel(); }
  function tvFont(v) { v = Math.max(16, Math.min(40, v)); MK.LS.set('mk_tf_fs', String(v)); TV.el.style.setProperty('--tffs', v + 'px'); }
  function tvSetSpeed(v) { v = Math.max(1, Math.min(10, v)); MK.LS.set('mk_tf_speed', String(v)); $('tvSpd').textContent = v; }
  function tvStop() { if (tvTimer) cancelAnimationFrame(tvTimer); tvTimer = null; $('tvPlay').classList.remove('on'); }
  function tvStart() {
    var b = $('tvBody'), last = null; tvStop(); $('tvPlay').classList.add('on'); tvBars(false);
    if (!MK.LS.get('mk_tf_hint')) { MK.LS.set('mk_tf_hint', '1'); toast('للإيقاف: انقر مرتين بسرعة على النص، أو المس لسان الحافة ثم ⇊'); }
    function step(t) {
      if (last != null && !TV.held()) { tvAcc += (t - last) / 1000 * (6 + tvSpeed() * 6); var px = Math.floor(tvAcc); if (px) { b.scrollTop += px; tvAcc -= px; } }
      last = t;
      if (b.scrollTop + b.clientHeight >= b.scrollHeight - 2) { tvStop(); return; }
      tvTimer = requestAnimationFrame(step);
    }
    tvTimer = requestAnimationFrame(step);
  }
  function tvShow() {
    var s = TV.s, a = TV.a, name = MK.S.meta ? MK.S.meta.suras[s] : s, b = $('tvBody'); tvStop();
    $('tvT').textContent = 'سورة ' + name + ' · الآية ' + a; $('tvS').textContent = (TAFS.filter(function (t) { return t[0] === TV.slug; })[0] || TAFS[0])[1];
    $('tvSel').value = TV.slug; b.scrollTop = 0;
    b.innerHTML = '<div class="loading">جارٍ تحميل التفسير…</div>';
    var ayaTxt = '';
    MK.loadAll().then(function (r) { for (var i = 0; i < r.length; i++) if (r[i][1] === s && r[i][2] === a) { ayaTxt = r[i][3]; break; } }).catch(function () { }).then(function () {
      return textOf(TV.slug, s, a);
    }).then(function (h) {
      if (TV.s !== s || TV.a !== a) return;
      b.innerHTML = '<div class="tfv-aya">' + (ayaTxt ? MK.ayaHTML(ayaTxt) : '') + '</div>' + h + '<p class="note tf-src">نص التفسير من مشروع tafsir_api المفتوح (المأخوذ من quran.com)، ويُعرض كما هو دون تعديل.</p>';
    }).catch(function () { if (TV.s === s && TV.a === a) b.innerHTML = '<p class="note" style="color:#b42318">تعذّر تحميل التفسير. تحقق من الاتصال ثم أعد المحاولة.</p>'; });
  }
  function tvGo(d) {
    counts().then(function (C) {
      var s = TV.s, a = TV.a + d;
      if (a < 1) { if (s <= 1) return; s--; a = C[s]; } else if (a > (C[s] || 0)) { if (s >= 114) return; s++; a = 1; }
      TV.s = s; TV.a = a; tvShow();
    });
  }
  function full(s, a, slug) {
    tvBuild(); TV.s = +s; TV.a = +a; TV.slug = slug || pref();
    TV.el.style.setProperty('--tffs', tvFs() + 'px'); $('tvSpd').textContent = tvSpeed();
    TV.el.hidden = false; tvBars(false); tvShow();
  }
  function tvClose() { tvStop(); if (TV) { TV.ah.cancel(); TV.el.hidden = true; } }
  function open(s, a, page) {
    var name = MK.S.meta ? MK.S.meta.suras[s] : s, cur = pref();
    MK.openModal('سورة ' + name + ' · الآية ' + a,
      '<div class="ay-actions"><button class="btn primary sm" id="ayRec">📖 سأبدأ من هذه الآية في المرة القادمة</button><button class="btn ghost sm" id="ayMark">🔖 علامة عند هذه الآية</button><button class="btn ghost sm" id="ayListen">🎧 استمع من هذه الآية</button></div>' +
      /* v2.20.0 — ملاحظة شخصية على الآية */
      '<div class="ay-note"><label class="hd-lbl">✍ ملاحظتي على هذه الآية</label><textarea class="field" id="ayNote" rows="2" placeholder="فائدة، متشابه، موضع مراجعة…"></textarea><small class="note" id="ayNoteS"></small></div>' +
      '<label class="hd-lbl">التفسير</label><select class="field" id="aySel">' + TAFS.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === cur ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select>' +
      '<button class="btn primary sm tf-full" id="ayFull">⛶ اقرأ التفسير بملء الشاشة</button>' +
      '<div id="ayTf" class="tf-body"><div class="loading">جارٍ تحميل التفسير…</div></div>' +
      '<p class="note tf-src">نص التفسير من مشروع tafsir_api المفتوح (المأخوذ من quran.com)، ويُعرض كما هو دون تعديل. يحتاج إلى اتصال عند أول فتح.</p>' +
      (MK.canReport && MK.canReport() ? '<button class="link" id="ayRep" style="width:100%;margin-top:8px">⚠ أبلغ عن خطأ في هذه الآية أو تفسيرها</button>' : ''));
    if ($('ayRep')) $('ayRep').onclick = function () { MK.report('الآية ' + s + ':' + a + (page ? ' · ص ' + page : '') + ' · التفسير: ' + ($('aySel') ? $('aySel').value : '')); };
    /* v2.23.0 — بطاقة الآية والتفسير بملء الشاشة */
    $('modal').classList.add('full'); $('mBody').parentNode.scrollTop = 0;
    $('ayMark').onclick = function () { MK.closeModal(); if (page) MK.addMarkAt(page, s + ':' + a); };
    if ($('ayListen')) $('ayListen').onclick = function () { MK.closeModal(); if (window.__RECITE) window.__RECITE.start(+s, +a); };
    $('ayRec').onclick = function () { MK.closeModal(); if (page && MK.recordAt) MK.recordAt(s + ':' + a, page); };
    var NK = s + ':' + a, notes = MK.notes ? MK.notes.all() : {};
    $('ayNote').value = notes[NK] ? notes[NK].x : '';
    $('ayNoteS').textContent = notes[NK] ? 'آخر تعديل ' + new Date(notes[NK].t).toLocaleDateString('ar-u-nu-latn') : '';
    $('ayNote').oninput = function () { if (MK.notes) { MK.notes.set(NK, this.value, page); $('ayNoteS').textContent = this.value.trim() ? '✓ حُفظت' : ''; } };
    $('aySel').onchange = function () { MK.LS.set('mk_tafsir', this.value); show(this.value); };
    /* v2.28.0 — التفسير بملء الشاشة : بالزر أو بلمس نص التفسير */
    $('ayFull').onclick = function () { var sl = $('aySel').value; MK.closeModal(); full(s, a, sl); };
    $('ayTf').onclick = function (e) { if (e.target.closest('a,button')) return; $('ayFull').click(); };
    function show(slug) {
      $('ayTf').innerHTML = '<div class="loading">جارٍ تحميل التفسير…</div>';
      map().then(function (m) {
        var hs = (m[s] && m[s][a]) || [a];
        var note = hs.length > 1 || hs[0] !== a ? '<p class="note">هذه الآية في عدّ ورش تقابل ' + (hs.length > 1 ? 'الآيات ' + hs.join(' و') : 'الآية ' + hs[0]) + ' في العدّ الكوفي الذي رُتّب عليه التفسير.</p>' : '';
        return load(slug, s, hs).then(function (parts) {
          if (!$('ayTf')) return;
          var body = parts.map(function (p) { return (parts.length > 1 ? '<h5>الآية ' + p.h + ' (العدّ الكوفي)</h5>' : '') + fmt(p.t); }).join('');
          $('ayTf').innerHTML = note + (body.replace(/<[^>]+>/g, '').trim() ? body : '<p class="note">لا يوجد تعليق مستقل على هذه الآية في هذا التفسير؛ قد يكون الكلام عليها ضمن ما قبلها أو ما بعدها.</p>');
        });
      }).catch(function () { if ($('ayTf')) $('ayTf').innerHTML = '<p class="note" style="color:#b42318">تعذّر تحميل التفسير. تحقق من الاتصال ثم أعد المحاولة.</p>'; });
    }
    show(cur);
  }
  window.__AYAH = { open: open, list: TAFS, full: full, closeFull: tvClose };
})();
