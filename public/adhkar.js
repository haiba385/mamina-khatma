/* MAMINA-Khatma v2.2.0 — أذكار الصباح والمساء، الأدعية المأثورة، المسبحة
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
      .then(function (j) { data = j; return j; }).catch(function (e) { dataP = null; throw e; });
    return dataP;
  }
  function textHTML(t) {
    return esc(t).replace(/\n{2,}/g, '<br><br>').replace(/\n/g, '<br>');
  }
  function norm(t) {
    return String(t).replace(/[ً-ْٰـۖ-ۭ]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  }
  function vib(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { } }
  function plural(n) { return n === 1 ? 'مرة واحدة' : n === 2 ? 'مرتان' : (n <= 10 ? n + ' مرات' : n + ' مرة'); }

  /* ================= navigation ================= */
  var SUB = { ward: 'ختمة القرآن الكريم · رواية ورش عن نافع', adhkar: 'أذكار الصباح والمساء', duas: 'الأدعية والأذكار المأثورة', tasbih: 'المسبحة' };
  var current = 'ward';
  function show(tab) {
    if (!SUB[tab]) tab = 'ward';
    current = tab;
    document.body.setAttribute('data-tab', tab);
    ['ward', 'adhkar', 'duas', 'tasbih'].forEach(function (t) { $('v-' + t).hidden = t !== tab; });
    document.querySelectorAll('#tabbar .tab').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === tab); });
    $('hdrSub').textContent = SUB[tab];
    window.scrollTo(0, 0);
    if (tab === 'adhkar') renderAdhkar();
    if (tab === 'duas') renderDuas();
    if (tab === 'tasbih') renderTasbih();
    if (tab === 'ward') renderQuick();
    try { history.replaceState(null, '', tab === 'ward' ? location.pathname : '#' + tab); } catch (e) { }
  }
  document.querySelectorAll('#tabbar .tab').forEach(function (b) { b.onclick = function () { show(b.getAttribute('data-tab')); }; });
  document.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { show(b.getAttribute('data-go')); }; });

  /* ================= أذكار الصباح والمساء ================= */
  var adk = LS.json('mk_adhkar', null);
  function adkState() {
    var today = MK.localISO();
    if (!adk || adk.d !== today) { adk = { d: today, m: {}, e: {}, j: {} }; saveAdk(); }
    if (!adk.j) adk.j = {};
    return adk;
  }
  function saveAdk() { LS.set('mk_adhkar', JSON.stringify(adk)); }
  function autoSeg() { var h = new Date().getHours(); return (h >= 3 && h < 14) ? 'm' : 'e'; }
  var seg = null;
  var jamiCh = null;
  function chapterOf(s) {
    if (s === 'j') { if (!jamiCh) jamiCh = { t: 'دعاء جامع', i: data.jami.map(function (r) { var it = data.chapters[r[0]].i[r[1]]; return { x: it.x, c: 1, r: it.r }; }) }; return jamiCh; }
    return data.chapters[s === 'm' ? MORNING : EVENING];
  }
  function adkProgress(s) {
    var st = adkState()[s], ch = chapterOf(s), done = 0;
    ch.i.forEach(function (it, k) { if ((st[k] || 0) >= it.c) done++; });
    return { done: done, total: ch.i.length };
  }
  function renderAdhkar() {
    if (!seg) seg = autoSeg();
    document.querySelectorAll('[data-adk]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-adk') === seg); });
    $('adkNote').textContent = seg === 'j' ? 'دعاء جامع مؤلَّف من أدعية نبوية ثابتة، مرتبة فقرة بعد فقرة، ومصدر كل فقرة تحتها (من «حصن المسلم»). المس الفقرة بعد قراءتها ليُحفظ موضعك.' : 'المس بطاقة الذكر لعدّه. يُحفظ موضعك تلقائيا، ويبدأ العدّ من جديد كل يوم.';
    loadData().then(function () {
      var ch = chapterOf(seg), st = adkState()[seg];
      var h = '';
      ch.i.forEach(function (it, k) {
        var n = Math.min(st[k] || 0, it.c), done = n >= it.c;
        h += '<article class="dk' + (done ? ' done' : '') + '" data-k="' + k + '">' +
          '<div class="dk-top"><span class="dk-no">' + (k + 1) + '</span>' + (seg === 'j' ? '' : '<span class="dk-cnt">' + plural(it.c) + '</span>') +
          (n > 0 && !done ? '<button class="dk-undo" data-undo="' + k + '" aria-label="تراجع">↶</button>' : '') + '</div>' +
          '<div class="dk-text">' + textHTML(it.x) + '</div>' +
          '<div class="dk-foot"><div class="dk-pills">' + pills(n, it.c) + '</div>' +
          (it.r ? '<details class="dk-ref"><summary>المصدر</summary>' + textHTML(it.r) + '</details>' : '') + '</div>' +
          '</article>';
      });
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
    $('adkCount').textContent = (p.done === p.total ? '✓ اكتمل ' : 'أتممت ') + p.done + ' من ' + p.total + (seg === 'j' ? ' فقرة' : ' ذكرا');
  }
  function tapDhikr(k, delta) {
    var ch = chapterOf(seg), it = ch.i[k], st = adkState()[seg];
    var n = Math.max(0, Math.min(it.c, (st[k] || 0) + delta));
    if (n === (st[k] || 0)) return;
    st[k] = n; saveAdk();
    var el = $('adkList').querySelector('.dk[data-k="' + k + '"]');
    var done = n >= it.c;
    el.classList.toggle('done', done);
    el.querySelector('.dk-pills').innerHTML = pills(n, it.c);
    var top = el.querySelector('.dk-top'), u = top.querySelector('.dk-undo');
    if (n > 0 && !done && !u) top.insertAdjacentHTML('beforeend', '<button class="dk-undo" data-undo="' + k + '" aria-label="تراجع">↶</button>');
    if ((n === 0 || done) && u) u.remove();
    updAdkHead();
    if (delta > 0) {
      vib(15);
      if (done) {
        vib([30, 40, 30]);
        var next = $('adkList').querySelector('.dk:not(.done)');
        if (next) setTimeout(function () { next.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 250);
        else toast(seg === 'm' ? 'تمّت أذكار الصباح — تقبّل الله' : seg === 'e' ? 'تمّت أذكار المساء — تقبّل الله' : 'تمّ الدعاء — تقبّل الله');
      }
    }
  }
  $('adkList').addEventListener('click', function (e) {
    if (e.target.closest('details')) return;
    var u = e.target.closest('[data-undo]'); if (u) { tapDhikr(parseInt(u.getAttribute('data-undo'), 10), -1); return; }
    var c = e.target.closest('.dk'); if (c && !c.classList.contains('done')) tapDhikr(parseInt(c.getAttribute('data-k'), 10), 1);
  });
  document.querySelectorAll('[data-adk]').forEach(function (b) { b.onclick = function () { seg = b.getAttribute('data-adk'); renderAdhkar(); }; });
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
        h += '<button class="card goto-adk" data-go2="j"><svg class="ico"><use href="#i-lantern"/></svg> دعاء جامع من الأدعية المأثورة</button>';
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
      '<span class="dua-act"><button data-copy="' + key + '" aria-label="نسخ">نسخ</button><button class="star' + (f ? ' on' : '') + '" data-fav="' + key + '" aria-label="المفضلة">' + (f ? '★' : '☆') + '</button></span></div>' +
      (it.r ? '<details class="dk-ref"><summary>المصدر</summary>' + textHTML(it.r) + '</details>' : '') + '</div>';
  }
  $('duaSearch').addEventListener('input', function (e) { duaFilter = e.target.value; clearTimeout(this._t); this._t = setTimeout(renderDuas, 180); });
  $('duaChips').addEventListener('click', function (e) { var c = e.target.closest('[data-chip]'); if (!c) return; var v = c.getAttribute('data-chip'); duaChip = duaChip === v ? '' : v; renderDuas(); });
  $('duaList').addEventListener('click', function (e) {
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
  var T = LS.json('mk_tasbih', null);
  if (!T || !Array.isArray(T.list)) T = { list: DEF.slice(), cur: 'subhan', n: {}, tot: {}, day: { d: '', n: 0 } };
  function saveT() { LS.set('mk_tasbih', JSON.stringify(T)); }
  function curItem() { for (var i = 0; i < T.list.length; i++) if (T.list[i].id === T.cur) return T.list[i]; T.cur = T.list[0].id; return T.list[0]; }
  function today() { var d = MK.localISO(); if (!T.day || T.day.d !== d) T.day = { d: d, n: 0 }; return T.day; }
  var CIRC = 2 * Math.PI * 96;
  function renderTasbih() {
    var it = curItem(), n = T.n[it.id] || 0;
    $('tsbDhikrs').innerHTML = T.list.map(function (x) { return '<button class="chip' + (x.id === T.cur ? ' on' : '') + '" data-dh="' + esc(x.id) + '">' + esc(x.t.split('،')[0]) + '</button>'; }).join('');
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
    renderQuick();
  }
  function tap() {
    var it = curItem(), g = it.g || 0;
    T.n[it.id] = (T.n[it.id] || 0) + 1; T.tot[it.id] = (T.tot[it.id] || 0) + 1; today().n++;
    saveT(); updTsb();
    if (g && T.n[it.id] % g === 0) { vib([60, 50, 60]); toast('اكتمل ' + g + ' — ' + it.t.split('،')[0]); } else vib(12);
    var b = $('tsbTap'); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse');
  }
  $('tsbTap').addEventListener('click', tap);
  $('tsbUndo').onclick = function () { var it = curItem(); if ((T.n[it.id] || 0) > 0) { T.n[it.id]--; T.tot[it.id] = Math.max(0, (T.tot[it.id] || 1) - 1); today().n = Math.max(0, today().n - 1); saveT(); updTsb(); } };
  $('tsbReset').onclick = function () { var it = curItem(); MK.confirmBox('تصفير عدّاد «' + it.t.split('،')[0] + '»؟ (يبقى المجموع محفوظا)', function () { T.n[it.id] = 0; saveT(); updTsb(); }, 'تصفير'); };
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

  /* ================= accueil : raccourcis ================= */
  function renderQuick() {
    var s = autoSeg();
    $('qAdhkarT').textContent = s === 'm' ? 'أذكار الصباح' : 'أذكار المساء';
    $('qAdhkar').querySelector('use').setAttribute('href', s === 'm' ? '#i-sun' : '#i-moon');
    if (data) { var p = adkProgress(s); $('qAdhkarS').textContent = p.done === p.total ? '✓ مكتملة اليوم' : p.done + ' / ' + p.total; }
    else $('qAdhkarS').textContent = 'ابدأ الآن';
    var it = curItem(); $('qTasbihS').textContent = it.t.split('،')[0] + ' · ' + (T.n[it.id] || 0);
  }
  $('qAdhkar').onclick = function () { seg = autoSeg(); show('adhkar'); };

  /* ================= démarrage ================= */
  loadData().then(renderQuick).catch(function () { });
  var h = (location.hash || '').replace('#', '');
  show(SUB[h] ? h : 'ward');
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { if (current === 'adhkar') renderAdhkar(); else renderQuick(); } });
})();
