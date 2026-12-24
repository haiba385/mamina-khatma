/* MAMINA-Khatma — دليل التثبيت المصوّر (v2.26.0)
   رسوم مبسّطة (SVG) لشاشة الهاتف، خطوة خطوة، لآيفون وأندرويد، مع كشف المتصفح الداخلي (واتساب، فيسبوك…).
   خطوات آيفون مطابقة لـ Safari في iOS 26 (زر ••• ثم «مشاركة») مع ذكر الشكل الأقدم (زر المشاركة ⬆ ظاهر مباشرة)؛
   تحقق 23/12/2026 من MacRumors وApple Support Community وAppleInsider. الرسوم عامة، بلا شعارات Apple أو Google. */
(function () {
  'use strict';
  var MK = window.__MK; if (!MK) return;
  var $ = function (id) { return document.getElementById(id); }, LS = MK.LS, toast = MK.toast;
  var URL_APP = 'https://mamina-khatma.vercel.app';
  var UA = navigator.userAgent || '';
  function isIOS() { return /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1); }
  function isStandalone() { try { return !!(navigator.standalone || matchMedia('(display-mode: standalone)').matches); } catch (e) { return false; } }
  /* المتصفحات الداخلية المعروفة : لا تتيح الإضافة إلى الشاشة الرئيسية */
  function inApp() {
    if (/FBAN|FBAV|FB_IAB|FBIOS/.test(UA)) return 'فيسبوك';
    if (/Instagram/.test(UA)) return 'إنستغرام';
    if (/WhatsApp/i.test(UA)) return 'واتساب';
    if (/Snapchat/.test(UA)) return 'سناب شات';
    if (/musical_ly|BytedanceWebview|TikTok/i.test(UA)) return 'تيك توك';
    if (/Line\//.test(UA)) return 'لاين';
    if (/Telegram/i.test(UA)) return 'تيليغرام';
    if (isIOS() && /CriOS|FxiOS|EdgiOS/.test(UA)) return '';
    if (isIOS() && !/Safari\//.test(UA) && !isStandalone()) return 'تطبيق آخر';
    if (/; wv\)/.test(UA)) return 'تطبيق آخر';
    return '';
  }
  /* ---------- أدوات الرسم ---------- */
  var G = '#c9a24a', GR = '#0b4d31';
  function phone(inner, h) { h = h || 300; return '<svg class="ig-svg" viewBox="0 0 180 ' + h + '" role="img"><rect x="4" y="4" width="172" height="' + (h - 8) + '" rx="24" fill="#fff" stroke="#2b2b2b" stroke-width="3"/><rect x="66" y="10" width="48" height="8" rx="4" fill="#2b2b2b"/>' + inner + '</svg>'; }
  function ring(cx, cy, r) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + G + '" stroke-width="4"><animate attributeName="r" values="' + r + ';' + (r + 4) + ';' + r + '" dur="1.4s" repeatCount="indefinite"/></circle>'; }
  function arrow(x1, y1, x2, y2) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + G + '" stroke-width="4" stroke-linecap="round" marker-end="url(#igA)"/>'; }
  var DEFS = '<svg width="0" height="0" style="position:absolute"><defs><marker id="igA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="' + G + '"/></marker></defs></svg>';
  /* النص العربي في الرسم : اتجاه من اليمين، فتُقلب نقطة الإرساء (end = حافة النص اليمنى عند x) */
  function t(x, y, s, size, fill, anchor, w) { anchor = anchor === 'end' ? 'start' : anchor === 'start' ? 'end' : (anchor || 'middle'); return '<text direction="rtl" x="' + x + '" y="' + y + '" font-size="' + (size || 11) + '" fill="' + (fill || '#333') + '" text-anchor="' + anchor + '" font-family="Tajawal,sans-serif"' + (w ? ' font-weight="' + w + '"' : '') + '>' + s + '</text>'; }
  function page() { return '<rect x="16" y="28" width="148" height="190" rx="6" fill="#f6f1e4"/><rect x="28" y="44" width="124" height="44" rx="8" fill="#0b4d31"/>' + t(90, 71, 'ختمة مامين', 13, '#f3dc98', 'middle', 700) + '<rect x="28" y="98" width="124" height="10" rx="5" fill="#e4dcc6"/><rect x="28" y="116" width="96" height="10" rx="5" fill="#e4dcc6"/><rect x="28" y="134" width="110" height="10" rx="5" fill="#e4dcc6"/>'; }
  function icon(x, y, s) { return '<image href="/icons/icon2-192.png?v=' + MK.version + '" x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '"/>'; }
  /* ---------- خطوات آيفون ---------- */
  function iosSteps() {
    var bar = '<rect x="16" y="236" width="148" height="34" rx="17" fill="#eee"/>' + t(102, 257, 'mamina-khatma…', 10, '#555') + '<circle cx="34" cy="253" r="11" fill="#ddd"/>' + t(34, 257, '‹', 14, '#333') + '<circle cx="148" cy="253" r="11" fill="#ddd"/>' + t(148, 257, '•••', 11, '#333', 'middle', 700);
    return [
      { t: 'افتح الرابط في متصفح Safari', d: 'إن كان الرابط عندك في واتساب، فاضغط عليه، ثم إن لم يُفتح في Safari فاختر «فتح في Safari». (Safari هو متصفح البوصلة الزرقاء.)', s: phone(page() + bar) },
      { t: 'اضغط زر النقاط الثلاث •••', d: 'تجده بجانب شريط العنوان في أسفل الشاشة. (في الآيفونات الأقدم يظهر زر المشاركة ⬆ مباشرة في الشريط السفلي، فاضغطه وانتقل إلى الخطوة 4.)', s: phone(page() + bar + ring(148, 253, 16)) },
      { t: 'اضغط «مشاركة» ⬆', d: 'تظهر قائمة صغيرة؛ اختر منها «مشاركة».', s: phone(page() + '<rect x="70" y="140" width="96" height="92" rx="12" fill="#fff" stroke="#ccc"/>' + t(150, 162, 'مشاركة ⬆', 11, '#222', 'end', 700) + t(150, 188, 'الإشارات', 11, '#777', 'end') + t(150, 214, 'علامات التبويب', 11, '#777', 'end') + '<rect x="74" y="146" width="88" height="22" rx="7" fill="none" stroke="' + G + '" stroke-width="3"/>' + arrow(40, 190, 70, 160) + bar) },
      { t: 'انزل واضغط «إضافة إلى الشاشة الرئيسية»', d: 'مرّر القائمة إلى الأسفل حتى ترى «إضافة إلى الشاشة الرئيسية» ⊞ واضغطها.', s: phone('<rect x="10" y="90" width="160" height="200" rx="16" fill="#f2f2f2"/>' + t(158, 118, 'نسخ', 11, '#666', 'end') + t(158, 146, 'إضافة إلى قائمة القراءة', 11, '#666', 'end') + '<rect x="18" y="160" width="144" height="28" rx="8" fill="#fff" stroke="' + G + '" stroke-width="2"/>' + t(150, 179, 'إضافة إلى الشاشة الرئيسية ⊞', 11, '#111', 'end', 700) + t(158, 214, 'طباعة', 11, '#666', 'end') + arrow(40, 236, 40, 196)) },
      { t: 'اضغط «إضافة»', d: 'اترك خيار «فتح كتطبيق ويب» مفعّلا، ثم اضغط «إضافة» في أعلى النافذة.', s: phone('<rect x="10" y="40" width="160" height="150" rx="16" fill="#f2f2f2"/>' + t(150, 64, 'إضافة', 12, '#0a66d6', 'middle', 700) + ring(150, 60, 18) + t(36, 64, 'إلغاء', 11, '#0a66d6') + icon(68, 78, 44) + t(90, 140, 'ختمة مامين', 12, '#111', 'middle', 700) + '<rect x="24" y="152" width="132" height="26" rx="8" fill="#fff"/>' + t(148, 169, 'فتح كتطبيق ويب', 10, '#333', 'end') + '<rect x="30" y="158" width="26" height="14" rx="7" fill="#34c759"/><circle cx="49" cy="165" r="6" fill="#fff"/>') },
      { t: 'افتح التطبيق من أيقونته', d: 'تظهر أيقونة «ختمة مامين» على شاشتك. افتحه منها دائما، لا من Safari، فتبقى بياناتك محفوظة.', s: phone(grid()) }
    ];
  }
  function grid() {
    var h = '<rect x="12" y="26" width="156" height="262" rx="18" fill="#cfe3ea"/>', c = ['#f4a', '#4af', '#fa4', '#6c6', '#c6f', '#fc6', '#6cf', '#f66'];
    for (var i = 0; i < 12; i++) { var x = 26 + (i % 4) * 36, y = 44 + Math.floor(i / 4) * 44; if (i === 5) { h += icon(x, y, 28) + ring(x + 14, y + 14, 20); } else h += '<rect x="' + x + '" y="' + y + '" width="28" height="28" rx="7" fill="' + c[i % 8] + '" opacity=".55"/>'; }
    return h + t(76, 96, 'ختمة مامين', 8, '#111');
  }
  /* ---------- خطوات أندرويد ---------- */
  function andSteps() {
    var top = '<rect x="16" y="26" width="148" height="26" rx="13" fill="#eee"/>' + t(84, 43, 'mamina-khatma…', 10, '#555') + t(154, 44, '⋮', 16, '#333', 'middle', 700);
    var pg = '<rect x="16" y="58" width="148" height="200" rx="6" fill="#f6f1e4"/><rect x="28" y="70" width="124" height="44" rx="8" fill="#0b4d31"/>' + t(90, 97, 'ختمة مامين', 13, '#f3dc98', 'middle', 700);
    return [
      { t: 'افتح الرابط في متصفح Chrome', d: 'إن كان الرابط في واتساب، فاضغط عليه، ثم اختر من القائمة ⋮ «فتح في Chrome» إن ظهر.', s: phone(top + pg) },
      { t: 'اضغط القائمة ⋮', d: 'النقاط الثلاث العمودية في أعلى الشاشة بجانب شريط العنوان.', s: phone(top + pg + ring(154, 39, 15)) },
      { t: 'اختر «تثبيت التطبيق»', d: 'أو «إضافة إلى الشاشة الرئيسية» بحسب هاتفك.', s: phone(top + pg + '<rect x="60" y="50" width="108" height="150" rx="10" fill="#fff" stroke="#ccc"/>' + t(160, 74, 'علامة تبويب جديدة', 10, '#777', 'end') + t(160, 100, 'السجل', 10, '#777', 'end') + '<rect x="64" y="114" width="100" height="26" rx="6" fill="#fff" stroke="' + G + '" stroke-width="2"/>' + t(158, 131, 'تثبيت التطبيق ⊕', 10, '#111', 'end', 700) + t(160, 162, 'مشاركة', 10, '#777', 'end') + arrow(30, 160, 60, 130)) },
      { t: 'اضغط «تثبيت»', d: 'تظهر نافذة صغيرة، فاضغط «تثبيت».', s: phone(pg + '<rect x="20" y="110" width="140" height="96" rx="14" fill="#fff" stroke="#ccc"/>' + icon(30, 122, 30) + t(150, 140, 'تثبيت التطبيق؟', 11, '#111', 'end', 700) + t(150, 158, 'ختمة مامين', 10, '#555', 'end') + t(46, 192, 'تثبيت', 12, '#0a66d6', 'middle', 700) + ring(46, 188, 18) + t(110, 192, 'إلغاء', 11, '#555')) },
      { t: 'افتح التطبيق من أيقونته', d: 'تظهر أيقونة «ختمة مامين» على شاشتك أو في قائمة التطبيقات. افتحه منها دائما.', s: phone(grid()) }
    ];
  }
  function stepsHTML(list) {
    return '<ol class="ig-steps">' + list.map(function (x, i) { return '<li class="ig-step"><div class="ig-num">' + (i + 1) + '</div><div class="ig-body"><b>' + x.t + '</b><p>' + x.d + '</p>' + x.s + '</div></li>'; }).join('') + '</ol>';
  }
  function inAppHTML(name) {
    var ios = isIOS();
    return '<div class="ig-warn"><b>⚠ فتحتَ الرابط من داخل ' + name + '</b><p>من هنا لا يمكن تثبيت التطبيق، ولا تُحفظ بياناتك. افتحه في ' + (ios ? 'Safari' : 'Chrome') + ':</p>' +
      '<ol><li>' + (ios ? 'اضغط زر المشاركة ⬆ أو ••• في هذه الشاشة، ثم «فتح في Safari».' : 'اضغط ⋮ في أعلى هذه الشاشة، ثم «فتح في Chrome» أو «فتح في المتصفح».') + '</li>' +
      '<li>أو انسخ الرابط، وافتح ' + (ios ? 'Safari' : 'Chrome') + ' والصقه في شريط العنوان.</li></ol>' +
      '<button class="btn primary" id="igCopy" style="width:100%">📋 انسخ رابط التطبيق</button></div>';
  }
  function open(opts) {
    opts = opts || {};
    var ios = opts.os ? opts.os === 'ios' : isIOS(), ia = inApp();
    MK.openModal('📲 تثبيت التطبيق على الهاتف',
      DEFS + (isStandalone() ? '<p class="ig-ok">✓ التطبيق مثبّت على شاشتك الرئيسية، وأنت تستعمله منها الآن.</p>' : '') +
      (ia ? inAppHTML(ia) : '') +
      '<p class="note">التثبيت يجعل التطبيق يفتح من أيقونة على شاشتك مثل أي تطبيق، ويعمل دون إنترنت، ويحفظ تقدّمك. لا يحتاج متجرا ولا حسابا.</p>' +
      '<div class="seg3 ig-tabs"><button data-ig="ios" class="' + (ios ? 'on' : '') + '">آيفون</button><button data-ig="and" class="' + (ios ? '' : 'on') + '">أندرويد</button></div>' +
      '<div id="igSteps">' + stepsHTML(ios ? iosSteps() : andSteps()) + '</div>' +
      '<p class="note">إن لم تجد الخيار: تأكد أنك في Safari (آيفون) أو Chrome (أندرويد)، لا داخل واتساب أو فيسبوك. وعلى الآيفون مرّر قائمة المشاركة إلى آخرها؛ فإن لم يظهر «إضافة إلى الشاشة الرئيسية» فاضغط «تعديل الإجراءات» في آخرها وأضفه.</p>' +
      '<p class="note">بعد التثبيت: بيانات التطبيق المثبّت منفصلة عن Safari؛ فإن كنت بدأت في Safari فانقل بياناتك بالنسخة الاحتياطية (الإعدادات ← «💾 حفظ / مشاركة نسخة احتياطية» ثم «📂 استعادة من ملف»).</p>' +
      (opts.back && window.__ABOUT ? '<button class="btn ghost" id="igBack" style="width:100%;margin-top:6px">↩ العودة إلى «عن التطبيق»</button>' : '<button class="btn ghost" id="igOk" style="width:100%;margin-top:6px">حسنا</button>'));
    if ($('igBack')) $('igBack').onclick = function () { window.__ABOUT.open(); };
    if ($('igOk')) $('igOk').onclick = function () { MK.closeModal(); };
    $('modal').classList.add('full');
    document.querySelectorAll('[data-ig]').forEach(function (b) { b.onclick = function () { document.querySelectorAll('[data-ig]').forEach(function (x) { x.classList.toggle('on', x === b); }); $('igSteps').innerHTML = stepsHTML(b.getAttribute('data-ig') === 'ios' ? iosSteps() : andSteps()); }; });
    if ($('igCopy')) $('igCopy').onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(URL_APP) : Promise.reject()).then(function () { toast('نُسخ الرابط: الصقه في ' + (isIOS() ? 'Safari' : 'Chrome')); }, function () { prompt('انسخ الرابط:', URL_APP); }); };
  }
  /* شريط ظاهر في الرئيسية لمن فتح الرابط داخل تطبيق آخر */
  function inAppBanner() {
    var ia = inApp(); if (!ia || isStandalone()) return;
    var b = document.createElement('div'); b.className = 'ig-banner'; b.id = 'igBanner';
    b.innerHTML = '<span>⚠ أنت داخل ' + ia + '. لتثبيت التطبيق وحفظ تقدّمك افتحه في ' + (isIOS() ? 'Safari' : 'Chrome') + '.</span><button>كيف؟</button>';
    var w = document.querySelector('main.wrap') || document.body; w.insertBefore(b, w.firstChild);
    b.querySelector('button').onclick = function () { open(); };
  }
  setTimeout(inAppBanner, 400);
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-install]'); if (!b) return; e.preventDefault(); open({ back: !!b.closest('.about') }); });
  window.__INSTALL = { open: open, inApp: inApp };
})();
