/* MAMINA-Khatma — أحكام التجويد للكلمة (رواية ورش من طريق الأزرق) — تجريبي
   يُستخرج الحكم من علامات الضبط في نص مجمع الملك فهد (ورش، الإصدار 10):
   سكون النون/الميم = إظهار، تعريتها = إخفاء أو إدغام، الميم الصغيرة = إقلاب، التنوين المركّب = إظهار،
   التنوين المتتابع = إخفاء أو إدغام، علامة المد = مد زائد، النقطة تحت الحرف = إمالة صغرى (تقليل)،
   النقطة فوق الواو/الياء = إبدال، وفوق الألف وسط الكلمة = تسهيل. */
(function () {
  var FATHA = 'َ', DAMMA = 'ُ', KASRA = 'ِ', SUKUN = 'ْ', SHADDA = 'ّ', MADDA = 'ٓ', SALEF = 'ٰ';
  var TAN_STACK = 'ًٌٍ', TAN_SEQ = 'ٖٗٞ';
  var IQLAB = 'ۭۢ', IMALA = '۪', DOT = '۬', WASL3 = '۪۬۟';
  var HAMZA = 'ءأإؤئ';
  var MUQ = ['الم', 'المص', 'الر', 'المر', 'كهيعص', 'طسم', 'طس', 'يس', 'ص', 'حم', 'عسق', 'ق', 'ن'];
  var IKHFA = 'تثجدذزسشصضطظفقك';
  var QALQ = 'قطبجد', GHUNNA_ID = 'ينمو', NO_GHUNNA = 'لر', HALQ = 'ءأإؤئهعحغخ';
  function isBase(c) { var o = c.charCodeAt(0); return (o >= 0x621 && o <= 0x64a) || c === 'ے' || c === 'ٱ'; }
  function parse(w) {
    var out = [];
    for (var i = 0; i < w.length; i++) {
      var c = w[i];
      if (isBase(c)) out.push({ c: c, m: '' });
      else if (c === 'ـ') { out.push({ c: 'ـ', m: '' }); }
      else if (out.length) out[out.length - 1].m += c;
    }
    /* tatweel + hamza above/below = hamza */
    out.forEach(function (l) { if (l.c === 'ـ' && /[ٕٔ]/.test(l.m)) l.c = 'ء'; });
    out = out.filter(function (l) { return l.c !== '\u0640'; });
    /* dans ce texte, le tanwin de fath s'écrit sur l'alif (ou alif maqsura) final : la lettre précédente est donc voyellée */
    for (var j = 0; j < out.length - 1; j++) if ((out[j + 1].c === 'ا' || out[j + 1].c === 'ى') && /[\u064b\u0657\u0670]/.test(out[j + 1].m) && !/[\u064e\u064f\u0650]/.test(out[j].m)) out[j].m += '\u064e';
    return out;
  }
  function has(l, set) { if (!l) return false; for (var i = 0; i < set.length; i++) if (l.m.indexOf(set[i]) >= 0) return true; return false; }
  function vowel(l) { return has(l, FATHA + DAMMA + KASRA + TAN_STACK + TAN_SEQ + IMALA); }
  function isHamza(l) { return l && (HAMZA.indexOf(l.c) >= 0 || /[ٕٔ]/.test(l.m)); }
  function clean(w) { return w.replace(/[ۖ-ۜ۞۩‏]/g, '').replace(/[٠-٩]+/g, '').trim(); }
  function naqlStart(L) { return L.length > 1 && L[0].c === 'ا' && has(L[0], FATHA + DAMMA + KASRA) && !has(L[0], WASL3); }
  function nunRule(nextL, viaTanween) {
    var who = viaTanween ? 'التنوين' : 'النون الساكنة';
    if (!nextL) return null;
    var c = nextL.c;
    if (c === 'ي' || c === 'و') return { n: 'إدغام بغنة (ناقص)', d: who + ' تُدغم في «' + c + '» مع بقاء الغنة بمقدار حركتين.' };
    if (c === 'ن' || c === 'م') return { n: 'إدغام بغنة', d: who + ' تُدغم في «' + c + '» إدغاما كاملا مع غنة بمقدار حركتين.' };
    if (NO_GHUNNA.indexOf(c) >= 0) return { n: 'إدغام بلا غنة', d: who + ' تُدغم في «' + c + '» إدغاما كاملا بلا غنة (حرفاه: ل ر).' };
    if (c === 'ب') return { n: 'إقلاب', d: who + ' تُقلب ميما مخفاة عند الباء مع الغنة.' };
    if (HALQ.indexOf(c) >= 0) return { n: 'إظهار', d: who + ' تُظهر عند حروف الحلق.' };
    if (IKHFA.indexOf(c) >= 0) return { n: 'إخفاء', d: who + ' تُخفى عند «' + c + '» مع غنة بمقدار حركتين؛ والمصحف يدل عليه بتعرية النون أو بتتابع حركتي التنوين.' };
    return null;
  }
  /* words: mots de l'aya ; i : index ; nextW : premier mot de l'aya suivante (facultatif) ; ayaEnd : vrai si dernier mot */
  function analyze(words, i, nextW) {
    var w = clean(words[i]), L = parse(w), R = [], seen = {};
    function add(r) { if (r && !seen[r.n]) { seen[r.n] = 1; R.push(r); } }
    var nw = i + 1 < words.length ? clean(words[i + 1]) : (nextW ? clean(nextW) : '');
    var NL = nw ? parse(nw) : [];
    var last = i === words.length - 1;
    if (naqlStart(L)) add({ n: 'نقل', d: 'تُحذف الهمزة وتُنقل حركتها إلى الحرف الساكن قبلها (آخر الكلمة السابقة)، فيُنطق بالحرف متحركا بها. وهو من أصول ورش.' });
    var sk = w.replace(/[^\u0621-\u064a]/g, '');
    if (/(^|^[وفب]|^ل)الله$|^لله$|^اللهم$/.test(sk) || /^[وف]?الله$/.test(sk)) {
      if (/^[بل]\u0650/.test(w) || /^لِلَّه/.test(w)) add({ n: 'لفظ الجلالة: ترقيق', d: 'تُرقّق لام لفظ الجلالة لأن قبلها كسرة.' });
      else if (/^[وف]\u064e/.test(w)) add({ n: 'لفظ الجلالة: تفخيم', d: 'تُفخّم لام لفظ الجلالة لأن قبلها فتحة.' });
      else add({ n: 'لفظ الجلالة', d: 'تُفخّم لامه إذا سبقتها فتحة أو ضمة، وتُرقّق إذا سبقتها كسرة (بحسب آخر الكلمة قبلها في الوصل).' });
    }
    for (var k = 0; k < L.length; k++) {
      var l = L[k], nx = L[k + 1] || (k === L.length - 1 ? NL[0] : null), pv = L[k - 1];
      var crossNaql = k === L.length - 1 && naqlStart(NL);
      /* lam ta'rif */
      if (l.c === 'ل' && pv && pv.c === 'ا' && (k === 1 || (k === 2 && 'وفبكل'.indexOf(L[0].c) >= 0))) {
        if (has(l, SUKUN)) add({ n: 'لام قمرية', d: 'تُظهر لام «ال» لأن الحرف بعدها قمري.' });
        else if (L[k + 1] && has(L[k + 1], SHADDA) && !vowel(l)) add({ n: 'لام شمسية', d: 'لا تُنطق لام «ال» وتُدغم في الحرف المشدد بعدها («' + L[k + 1].c + '»).' });
        if (L[k + 1] && L[k + 1].c === 'ا' && vowel(l)) add({ n: 'نقل', d: 'نُقلت حركة همزة القطع إلى لام التعريف فتُقرأ اللام متحركة وتسقط الهمزة. وهو من أصول ورش.' });
      }
      /* noun sakina */
      if (l.c === 'ن' && !vowel(l) && !has(l, SHADDA)) {
        if (has(l, IQLAB)) add({ n: 'إقلاب', d: 'تُقلب النون الساكنة ميما مخفاة عند الباء مع الغنة؛ والميم الصغيرة في المصحف علامته.' });
        else if (has(l, SUKUN) && nx && 'يو'.indexOf(nx.c) >= 0 && k === L.length - 1) add({ n: 'إدغام بغنة (ناقص)', d: 'تُدغم النون الساكنة في «' + nx.c + '» مع بقاء الغنة؛ ويدل عليه في المصحف تشديد الحرف التالي.' });
        else if (has(l, SUKUN)) { if (!(k === L.length - 1 && crossNaql)) add({ n: 'إظهار', d: 'تُنطق النون الساكنة واضحة بلا غنة زائدة؛ وعلامته وضع السكون عليها.' }); }
        else if (k < L.length - 1 || NL.length) add(nunRule(nx, false));
      }
      /* tanween (l'iqlab s'écrit : une voyelle + petit mim) */
      if (l.c !== 'ن' && has(l, IQLAB)) add({ n: 'إقلاب', d: 'يُقلب التنوين ميما مخفاة عند الباء مع الغنة؛ والميم الصغيرة في المصحف علامته.' });
      else if (has(l, TAN_STACK + TAN_SEQ)) {
        if (false) add({ n: 'إقلاب', d: 'يُقلب التنوين ميما مخفاة عند الباء مع الغنة.' });
        else if (k === L.length - 1 && crossNaql) add({ n: 'نقل إلى التنوين', d: 'تُنقل حركة الهمزة بعده إلى نون التنوين فتُنطق النون متحركة وتسقط الهمزة.' });
        else if (has(l, TAN_STACK)) { if (NL.length) add({ n: 'إظهار التنوين', d: 'التنوين المركّب (الحركتان فوق بعضهما) علامة الإظهار: تُنطق نونه واضحة.' }); }
        else if (has(l, TAN_SEQ)) { if (NL.length) add(nunRule(NL[0], true)); }
      }
      /* meem */
      if (l.c === 'م' && !vowel(l) && !has(l, SHADDA)) {
        if (/[ۥ]/.test(l.m) || (L[k + 1] && L[k + 1].c === 'و' && /ۥ/.test(L[k + 1].m))) { }
        else if (has(l, SUKUN)) { if (nx && !crossNaql) add({ n: 'إظهار شفوي', d: 'تُنطق الميم الساكنة واضحة عند «' + nx.c + '».' }); }
        else if (nx && nx.c === 'ب') add({ n: 'إخفاء شفوي', d: 'تُخفى الميم الساكنة عند الباء مع غنة بمقدار حركتين.' });
        else if (nx && nx.c === 'م' && has(nx, SHADDA)) add({ n: 'إدغام شفوي', d: 'تُدغم الميم الساكنة في الميم بعدها مع غنة.' });
      }
      if (l.c === 'م' && /ۥ/.test(l.m)) add({ n: 'صلة ميم الجمع', d: 'تُوصل ميم الجمع بواو لفظية لأن بعدها همزة قطع، وهذا لورش' + (has(l, MADDA) || /ٓ/.test(l.m) ? '، ويُمد مدا منفصلا ست حركات.' : '.') });
      if (l.c === 'ه' && /[ۥۦ]/.test(l.m)) add({ n: 'صلة هاء الكناية', d: 'تُوصل الهاء بواو أو ياء لفظية بمقدار حركتين' + (/ٓ/.test(l.m) ? '، وتُمد ست حركات لأن بعدها همزة (مد منفصل).' : '.') });
      /* ghunna */
      if ((l.c === 'ن' || l.c === 'م') && has(l, SHADDA)) add({ n: 'غنة', d: 'النون والميم المشددتان تُنطقان بغنة كاملة بمقدار حركتين.' });
      /* qalqala */
      if (QALQ.indexOf(l.c) >= 0 && has(l, SUKUN)) add({ n: 'قلقلة', d: 'يُنطق «' + l.c + '» الساكن بنبرة واضحة (حروف القلقلة: ق ط ب ج د).' });
      if (QALQ.indexOf(l.c) >= 0 && k === L.length - 1 && last) add({ n: 'قلقلة عند الوقف', d: 'إذا وُقف على «' + l.c + '» في آخر الآية قُلقل قلقلة أقوى.' });
      /* madd */
      if (has(l, MADDA)) {
        var after = L[k + 1], madL = l;
        if (after && 'اويىے'.indexOf(after.c) >= 0 && !vowel(after)) { madL = after; after = L[k + 2]; }
        if (k <= 1 && /^[يه]\u064e?\u0670\u0653/.test(w.replace(/^[وف]\u064e/, ''))) add({ n: 'مد منفصل', d: 'ألف «يا» النداء أو «ها» التنبيه وبعدها همزة؛ يمده ورش ست حركات.' });
        else if (after && isHamza(after)) add({ n: 'مد متصل', d: 'حرف مد بعده همزة في الكلمة نفسها؛ يمده ورش ست حركات (إشباعا).' });
        else if (after && (has(after, SHADDA) || has(after, SUKUN) || (!vowel(after) && 'اويىے'.indexOf(after.c) < 0))) add({ n: 'مد لازم', d: 'حرف مد بعده سكون أصلي أو تشديد؛ يُمد ست حركات لجميع القراء.' });
        else if (!after && NL.length && isHamza(NL[0])) add({ n: 'مد منفصل', d: 'حرف مد في آخر الكلمة وبعده همزة في أول الكلمة التالية؛ يمده ورش ست حركات.' });
        else if (madL === l && !after && i === 0 && MUQ.indexOf(w.replace(/[^\u0621-\u064a]/g, '').replace(/[أإ]/g, 'ا')) >= 0) add({ n: 'مد لازم حرفي', d: 'حرف من فواتح السور يُمد ست حركات.' });
        else add({ n: 'مد زائد', d: 'علامة المد تدل على مد زائد على الطبيعي؛ مقداره بحسب سببه.' });
      }
      /* badal */
      if (isHamza(l) && !has(l, MADDA)) {
        var m = L[k + 1];
        var bad = m && !vowel(m) && !has(m, MADDA + SUKUN) && ((has(l, FATHA) && (m.c === 'ا' || has(l, SALEF))) || (has(l, DAMMA) && m.c === 'و') || (has(l, KASRA) && (m.c === 'ي' || m.c === 'ے')));
        if (!bad && has(l, FATHA) && /ٰ/.test(l.m)) bad = true;
        if (bad) add({ n: 'مد البدل', d: 'همزة بعدها حرف مد؛ لورش فيه ثلاثة أوجه: القصر والتوسط والطول، مع مواضع مستثناة يُرجع فيها إلى الشيخ.' });
      }
      /* leen mahmuz */
      if ((l.c === 'و' || l.c === 'ي' || l.c === 'ے') && has(l, SUKUN) && pv && has(pv, FATHA) && L[k + 1] && isHamza(L[k + 1])) add({ n: 'مد اللين المهموز', d: 'واو أو ياء ساكنة مفتوح ما قبلها وبعدها همزة؛ لورش فيه التوسط والطول.' });
      /* imala / taqlil */
      if (has(l, IMALA) && !(k === 0 && l.c === 'ا')) {
        if (/طَه۪/.test(w)) add({ n: 'إمالة كبرى', d: 'تُمال الهاء في «طه» إمالة محضة (كبرى) لورش.' });
        else add({ n: 'تقليل (إمالة صغرى)', d: 'يُنطق الحرف بين الفتح والإمالة الكبرى؛ والنقطة تحت الحرف علامته في المصحف.' });
      }
      /* ibdal / tasheel */
      if (has(l, DOT) && !(k === 0 && l.c === 'ا')) {
        if (l.c === 'و' || l.c === 'ي') add({ n: 'إبدال الهمزة', d: 'تُبدل الهمزة حرفا (' + (l.c === 'و' ? 'واوا' : 'ياء') + ') فتُقرأ بلا همز.' });
        else add({ n: 'تسهيل الهمزة', d: 'تُسهّل الهمزة بين الهمزة والحرف المجانس لحركتها؛ والنقطة المستديرة علامته.' });
      }
      /* taghliz al-lam */
      if (l.c === 'ل' && has(l, FATHA) && pv && 'صطظ'.indexOf(pv.c) >= 0 && (has(pv, FATHA) || has(pv, SUKUN))) add({ n: 'تغليظ اللام', d: 'تُفخّم اللام المفتوحة بعد الصاد أو الطاء أو الظاء المفتوحة أو الساكنة، وهذا لورش.' });
      /* idgham général (lettre dénudée suivie d'un tashdid) */
      if (k < L.length - 1 || NL.length) {
        if (!vowel(l) && !has(l, SUKUN + SHADDA + MADDA) && 'اويىےنمل'.indexOf(l.c) < 0 && nx && has(nx, SHADDA) && !(k === L.length - 1 && NL.length === 0)) add({ n: 'إدغام', d: 'يُدغم «' + l.c + '» في «' + nx.c + '» بعده؛ وعلامته تعرية الحرف الأول وتشديد الثاني.' });
      }
    }
    if (i === words.length - 1 && nextW) R.forEach(function (r) { if (/إخفاء|إدغام|إقلاب|إظهار|نقل|منفصل/.test(r.n)) r.d += ' (هذا عند وصل آخر الآية بأول التالية).'; });
    return R;
  }
  window.__TAJ = { analyze: analyze, clean: clean };
})();
