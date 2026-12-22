/* MAMINA-Khatma — بطاقة الآية : التفسير (القرطبي وغيره) وإضافة علامة
   النصوص من spa5k/tafsir_api (MIT، مأخوذة من quran.com/QUL)، مرقّمة بالعدّ الكوفي؛
   تُحوَّل آية ورش إلى ما يقابلها بالجدول warsh2hafs.json. */
(function () {
  var MK = window.__MK; if (!MK) return;
  var esc = MK.esc, $ = function (id) { return document.getElementById(id); };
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
  function open(s, a, page) {
    var name = MK.S.meta ? MK.S.meta.suras[s] : s, cur = pref();
    MK.openModal('سورة ' + name + ' · الآية ' + a,
      '<div class="ay-actions"><button class="btn primary sm" id="ayRec">📖 سأبدأ من هذه الآية في المرة القادمة</button><button class="btn ghost sm" id="ayMark">🔖 علامة عند هذه الآية</button><button class="btn ghost sm" id="ayListen">🎧 استمع من هذه الآية</button></div>' +
      /* v2.20.0 — ملاحظة شخصية على الآية */
      '<div class="ay-note"><label class="hd-lbl">✍ ملاحظتي على هذه الآية</label><textarea class="field" id="ayNote" rows="2" placeholder="فائدة، متشابه، موضع مراجعة…"></textarea><small class="note" id="ayNoteS"></small></div>' +
      '<label class="hd-lbl">التفسير</label><select class="field" id="aySel">' + TAFS.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === cur ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select>' +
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
    $('ayNoteS').textContent = notes[NK] ? 'آخر تعديل ' + new Date(notes[NK].t).toLocaleDateString('ar') : '';
    $('ayNote').oninput = function () { if (MK.notes) { MK.notes.set(NK, this.value, page); $('ayNoteS').textContent = this.value.trim() ? '✓ حُفظت' : ''; } };
    $('aySel').onchange = function () { MK.LS.set('mk_tafsir', this.value); show(this.value); };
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
  window.__AYAH = { open: open, list: TAFS };
})();
