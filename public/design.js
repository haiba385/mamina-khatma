/* MAMINA-Khatma — design v3 (v2.30.0) : تحسينات الواجهة التي تحتاج إلى شيفرة، دون مسّ المنطق.
   كل زرّ نُقل من مكانه يبقى موجودا في الصفحة ويُضغط من مكانه الجديد، فلا تضيع وظيفة.
   - الرأس : زرّ قائمة واحد بأسماء (المصحف، وسجل الختمات، والإعدادات، وعن التطبيق).
   - المصحف : أيقونات خطّية، وأسماء تحت أزرار الشريط السفلي، ولوحة «Aa» (حجم الخط، والحركة التلقائية وسرعتها، والمظهر).
   - المسبحة : «تراجع» و«الهدف» ظاهران، و«⋯» فيه تحريك الزر واللمس في أي مكان والتصفير. */
(function () {
  var MK = window.__MK; if (!MK) return;
  var $ = function (id) { return document.getElementById(id); };
  function ico(id) { return '<svg class="ico" aria-hidden="true"><use href="#' + id + '"/></svg>'; }

  /* ===== الرأس ===== */
  function syncBadge() { var a = $('archBadge'), m = $('menuBadge'); if (!a || !m) return; m.hidden = a.hidden; m.textContent = a.textContent; }
  function menu() {
    var n = $('archBadge') && !$('archBadge').hidden ? $('archBadge').textContent : '';
    MK.openModal('القائمة',
      '<div class="d-menu-list">' +
      '<button class="d-mi" data-mi="btnMushaf">' + ico('i-quran') + '<span><b>المصحف</b><small>المصحف كاملا، والبحث، والسور والأجزاء</small></span></button>' +
      '<button class="d-mi" data-mi="pray">' + ico('i-mosque') + '<span><b>وضع الصلاة</b><small>«آمين» أو التكبير يُظهر الورد من موضعك، وتكبيرة الركوع تحفظ موضع التوقف</small></span></button>' +
      '<button class="d-mi" data-mi="btnArchive">' + ico('i-stack') + '<span><b>سجل الختمات</b><small>الختمات السابقة وتواريخها</small></span>' + (n ? '<span class="d-cnt">' + n + '</span>' : '') + '</button>' +
      '<button class="d-mi" data-mi="btnSettings">' + ico('i-sliders') + '<span><b>الإعدادات</b><small>الخطة، والمظهر، والتنبيهات، والنسخ الاحتياطي</small></span></button>' +
      '<button class="d-mi" data-mi="about">' + ico('i-info') + '<span><b>عن التطبيق وطريقة استعماله</b><small>الدليل خطوة خطوة، والأسئلة الشائعة، والتثبيت</small></span></button>' +
      '</div>');
    document.querySelectorAll('[data-mi]').forEach(function (b) {
      b.onclick = function () {
        var t = b.getAttribute('data-mi'); MK.closeModal();
        setTimeout(function () { if (t === 'pray') { if (window.__PRAY) window.__PRAY.sheet(); } else if (t === 'about') { var a = document.querySelector('[data-about]'); if (a) a.click(); } else if ($(t)) $(t).click(); }, 30);
      };
    });
  }
  if ($('btnMenu')) { $('btnMenu').onclick = menu; syncBadge(); if ($('archBadge')) new MutationObserver(syncBadge).observe($('archBadge'), { attributes: true, childList: true, characterData: true, subtree: true }); }

  /* ===== الرئيسية : النصائح خارج بطاقة الورد (لا بطاقة داخل بطاقة) ===== */
  (function () {
    var w = $('wardCard'), tip = $('homeTip'); if (!w || !tip) return;
    var box = document.createElement('div'); box.className = 'd-tips'; w.insertAdjacentElement('afterend', box); box.appendChild(tip);
  })();

  /* ===== المصحف : الشريط العلوي ===== */
  if ($('rListen')) $('rListen').innerHTML = ico('i-headphones');
  if ($('rRec')) $('rRec').innerHTML = ico('i-bookmark');
  if ($('rClose')) $('rClose').innerHTML = '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  if ($('rRec') && !$('rAa')) {
    var aa = document.createElement('button'); aa.className = 'icon-btn dark'; aa.id = 'rAa'; aa.setAttribute('aria-label', 'القراءة: حجم الخط، والحركة التلقائية، والمظهر'); aa.textContent = 'Aa';
    $('rNight').insertAdjacentElement('afterend', aa);
    aa.onclick = aaSheet;
  }
  /* الشريط السفلي : أيقونة واسم تحت كل زر */
  function lab(id, iconHTML, label) { var b = $(id); if (!b) return; b.innerHTML = '<span class="d-i">' + iconHTML + '</span><span class="d-l">' + label + '</span>'; }
  lab('rFPrev', ico('i-chev-r'), 'السابقة');
  lab('rFNext', ico('i-chev-l'), 'التالية');
  lab('rView', ico('i-open'), 'العرض');
  lab('rHide', ico('i-eye'), 'إخفاء');
  lab('rLive', ico('i-mic'), 'تسميع');
  lab('rMenu', ico('i-menu'), 'المزيد');
  if ($('rFPage')) $('rFPage').classList.add('d-page');

  function fontPx() { return MK.S && MK.S.font ? MK.S.font : 28; }
  function speed() { return MK.S && MK.S.speed ? MK.S.speed : 3; }
  function theme() { return (MK.S && MK.S.theme) || 'day'; }
  function aaSheet() {
    var scrolling = MK.isScrolling && MK.isScrolling();
    MK.openModal('القراءة',
      '<div class="d-sheet">' +
      '<div class="d-row"><span class="l"><span style="font:700 18px Amiri,serif;color:var(--d-primary)">Aa</span>حجم الخط</span><span class="d-step"><button id="aaS" aria-label="تصغير الخط">ا−</button><b id="aaF">' + fontPx() + '</b><button id="aaB" aria-label="تكبير الخط">ا+</button></span></div>' +
      '<div class="d-row"><span class="l">' + ico('i-scroll') + 'الحركة التلقائية للنص</span><button class="d-sw' + (scrolling ? ' on' : '') + '" id="aaPlay" role="switch" aria-checked="' + (scrolling ? 'true' : 'false') + '" aria-label="الحركة التلقائية"></button></div>' +
      '<div class="d-row"><span class="l" style="color:var(--d-muted)">سرعة الحركة</span><span class="d-step"><button id="aaSl" aria-label="إبطاء">−</button><b id="aaSp">' + speed() + '</b><button id="aaFa" aria-label="تسريع">+</button></span></div>' +
      '<div class="d-row"><span class="l">' + ico('i-moon') + 'المظهر</span><span class="d-seg" id="aaTh"><button data-th="day">نهار</button><button data-th="auto">تلقائي</button><button data-th="night">ليل</button></span></div>' +
      '<p class="note" style="margin-top:8px">الحركة تتوقف بنقرتين سريعتين على النص. وأثناء التلاوة تتحرك الصفحة مع القارئ وحدها.</p>' +
      '</div>');
    function refresh() { $('aaF').textContent = fontPx(); $('aaSp').textContent = speed(); document.querySelectorAll('#aaTh [data-th]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-th') === theme()); }); }
    $('aaS').onclick = function () { $('rSmaller').click(); refresh(); };
    $('aaB').onclick = function () { $('rBigger').click(); refresh(); };
    $('aaSl').onclick = function () { $('rSlower').click(); refresh(); };
    $('aaFa').onclick = function () { $('rFaster').click(); refresh(); };
    $('aaPlay').onclick = function () { MK.closeModal(); setTimeout(function () { $('rPlay').click(); }, 60); };
    document.querySelectorAll('#aaTh [data-th]').forEach(function (b) { b.onclick = function () { if (MK.setTheme) MK.setTheme(b.getAttribute('data-th')); refresh(); }; });
    refresh();
  }

  /* ===== المسبحة ===== */
  if ($('tsbUndo')) $('tsbUndo').innerHTML = ico('i-undo') + ' تراجع';
  if ($('tsbTarget') && !$('tsbMore')) {
    var t = $('tsbTarget'); if (!/i-target/.test(t.innerHTML)) t.insertAdjacentHTML('afterbegin', ico('i-target') + ' ');
    var mo = document.createElement('button'); mo.className = 'btn ghost sm'; mo.id = 'tsbMore'; mo.setAttribute('aria-label', 'المزيد: تحريك الزر، واللمس في أي مكان، والتصفير'); mo.innerHTML = ico('i-more');
    t.insertAdjacentElement('afterend', mo);
    mo.onclick = function () {
      MK.openModal('المسبحة',
        '<div class="d-menu-list">' +
        '<button class="d-mi" data-tm="tsbFull">' + ico('i-expand') + '<span><b>اللمس في أي مكان</b><small>الشاشة كلها زرّ للعدّ</small></span></button>' +
        '<button class="d-mi" data-tm="tsbMove">' + ico('i-move') + '<span><b>تحريك الزر</b><small>ضع زرّ العدّ حيث يناسب إبهامك</small></span></button>' +
        '<button class="d-mi" data-tm="tsbReset" style="color:var(--d-danger)">' + ico('i-reset') + '<span><b>تصفير هذا الذكر</b><small>يبقى المجموع التراكمي محفوظا</small></span></button>' +
        '</div>');
      document.querySelectorAll('[data-tm]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-tm'); MK.closeModal(); setTimeout(function () { $(id).click(); }, 40); }; });
    };
  }
  /* ===== الرموز التعبيرية في أول الأزرار والشارات تُحذف، فتبقى الأيقونات الخطية وحدها (النص كما هو) ===== */
  var EMO = /^\s*(?:\p{Extended_Pictographic}\uFE0F?\s*)+/u, SEL = '.btn,.pill-btn,.chip,.vp-chip,.rl-main,.pt-alarm,.hd-lbl,.act-h,.kh-end-t,#homeTip>span';
  function clean(root) {
    if (!root || root.nodeType !== 1) return;
    var list = root.matches && root.matches(SEL) ? [root] : [];
    list = list.concat(Array.prototype.slice.call(root.querySelectorAll(SEL)));
    list.forEach(function (el) {
      var tn = el.firstChild; while (tn && tn.nodeType === 3 && !tn.nodeValue.trim()) tn = tn.nextSibling;
      if (!tn || tn.nodeType !== 3 || !EMO.test(tn.nodeValue)) return;
      var rest = tn.nodeValue.replace(EMO, '');
      if (!rest.trim() && !tn.nextSibling) return; /* زرّ رمزه هو مضمونه كله */
      tn.nodeValue = rest;
    });
  }
  clean(document.body);
  new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) clean(n); else if (n.nodeType === 3 && n.parentNode) clean(n.parentNode); }); }); }).observe(document.body, { childList: true, subtree: true });
  window.__DESIGN = { menu: menu, aaSheet: aaSheet, clean: clean };
})();
