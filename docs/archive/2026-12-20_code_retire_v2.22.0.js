/* MAMINA-Khatma — شيفرة أُزيلت في الإصدار 2.22.0 (20/12/2026)، محفوظة حرفيا للرجوع إليها.
   لم تكن تُستدعى: الحساب التلقائي للقراءة (أوقف في 2.21.0)، سؤال الإغلاق (أوقف في 2.21.0)، علامة الصلاة 📍 (دُمجت في علامة الورد 📖)، resumeLast و inSeq. */

  function inSeq(p, f) { return !f || (p >= f.page - 1 && p <= f.page + 1); }

/* ---------- */
  function resumeLast() { var L = resumeTarget(); if (!L) return; pendingAya = L.k || null; pendingResume = L; openPage(L.page); }

/* ---------- */
  /* سؤال عند الإغلاق : إذا تقدّمت بعد موضعك المسجّل (في حدود 40 صفحة) */
  function askRecOnClose(pos) {
    if (!pos || !pos.page) return;
    if (REC && recCmp(pos, REC) <= 0) return;
    if (REC && pos.page - REC.page > 40) return;
    if (!REC && pos.page > 40) return;
    setTimeout(function () {
      openModal('📖 تسجيل موضع القراءة', '<p>وصلتَ إلى <b>' + esc(recLabel(pos)) + '</b>.</p><p class="note">هل أسجّل أنك قرأت إلى هنا؟ فيفتح «اقرأ الورد» عند هذه الآية في المرة القادمة.' + (REC ? '<br>الموضع المسجّل الآن: ' + esc(recLabel(REC)) : '') + '</p>' +
        '<div class="reader-nav"><button class="btn ghost" id="rcNo">لا</button><button class="btn primary" id="rcYes">📖 نعم، سجّل</button></div>');
      $('rcNo').onclick = closeModal; $('rcYes').onclick = function () { closeModal(); recordAt(pos, 'close'); };
    }, 120);
  }

/* ---------- */
  function pinLabel() { return PIN ? (PIN.k ? 'آية ' + PIN.k.split(':')[1] + ' · ' : '') + 'ص ' + PIN.p : ''; }
  function renderPin() {
    return;
    var on = !!PIN;
    if ($('rPinBox')) { $('rPinBox').hidden = !on; if (on) $('rPinGo').textContent = '↩ الموضع المحفوظ · ' + pinLabel(); }
    if ($('btnPin')) { $('btnPin').hidden = !on; if (on) $('btnPin').textContent = '📍 العودة إلى موضع الصلاة · ' + pinLabel(); }
  }
  function pinSave() {
    var body = $('rBody'), line = body.getBoundingClientRect().top + 90, el = null, ay = body.querySelectorAll('.aya');
    for (var i = 0; i < ay.length; i++) { var r = ay[i].getBoundingClientRect(); if (r.top <= line) el = ay[i]; else break; }
    if (!el && ay.length) el = ay[0];
    var p = el ? +el.getAttribute('data-p') : pageInView(); if (!p) return;
    PIN = { k: el ? el.getAttribute('data-k') : null, p: p, off: el ? el.offsetTop - body.scrollTop : 80, t: Date.now() };
    LS.set('mk_pin', JSON.stringify(PIN)); renderPin();
    try { if (window.__HAP) window.__HAP(20); } catch (e) { }
    if (el) { el.classList.add('aya-flash'); setTimeout(function () { el.classList.remove('aya-flash'); }, 1200); }
    toast('📍 حُفظ موضعك · ' + pinLabel());
  }
  function pinGo() {
    if (!PIN) return;
    var el = !$('reader').hidden && PIN.k ? $('rBody').querySelector('.aya[data-k="' + PIN.k + '"]') : null;
    if (el) { stopScroll(); $('rBody').scrollTop = el.offsetTop - (PIN.off != null ? PIN.off : 80); el.classList.add('aya-flash'); setTimeout(function () { el.classList.remove('aya-flash'); }, 1200); return; }
    if (PIN.k) pendingAya = PIN.k; openPage(PIN.p);
  }

/* ---------- */
  /* ---------- تسجيل القراءة تلقائيا : تُحسب الصفحة مقروءة إذا بقيت أمامك 4 ثوان على الأقل ثم تجاوزتها،
     أو بلغت آخر الورد وهي ظاهرة. إذا اكتملت صفحات يوم كلها سُجّل ذلك اليوم مكتملا. ---------- */
  var dwell = {}, lastTick = 0, MIN_DWELL = 4000;
  function visiblePages() {
    var body = $('rBody'), br = body.getBoundingClientRect(), out = [];
    body.querySelectorAll('.qpage').forEach(function (sec) { var r = sec.getBoundingClientRect(); if (r.bottom > br.top + 40 && r.top < br.bottom - 40) out.push({ p: +sec.getAttribute('data-p'), r: r }); });
    return { list: out, br: br };
  }

/* ---------- */
  var stopP = null, stopT = 0, STOP_MS = 3000;
  function trackStop(now) {
    var p = pageInView(); if (!p || curDay == null) return false;
    if (p !== stopP) { stopP = p; stopT = now; return false; }
    if (now - stopT < STOP_MS) return false;
    var r = dayRange(curDay), ch = false; if (p < r.start || p > r.end) return false;
    /* v2.20.0 — التوقف لا يحسب صفحاتٍ مقروءة إلا في ترتيب القراءة (عند أول صفحة غير مقروءة أو التي تليها) ؛ فتح ورد لاحق خطأً لا يقدّم شيئا */
    var f = frontier(); if (!f || p < f.page || p > f.page + 1) return false;
    for (var q = f.page; q <= p; q++) if (!READ[q]) { READ[q] = 1; ch = true; }
    return ch;
  }
  function trackRead() {
    return; /* v2.21.0 — لا تسجيل تلقائي : الموضع يُسجَّل بيدك فقط */
    if ($('reader').hidden) { lastTick = 0; return; }
    var now = Date.now(), dt = lastTick ? Math.min(now - lastTick, 2000) : 0; lastTick = now;
    if (document.hidden) return;
    var v = visiblePages(), changed = false, body = $('rBody');
    var vh = Math.max(1, v.br.bottom - v.br.top);
    if (body.classList.contains('slide')) {
      /* انزلاق الصفحة : الصفحة الظاهرة تُحسب قراءتها، وتُعدّ مقروءة إذا انتقلت بعدها إلى صفحة لاحقة أو كانت آخر الورد */
      var cur = pageInView(), secs = [].slice.call(body.querySelectorAll('.qpage')), ci = secs.map(function (x) { return +x.getAttribute('data-p'); }).indexOf(cur);
      secs.forEach(function (sec, i) {
        var p = +sec.getAttribute('data-p'); if (READ[p]) return;
        if (i === ci) dwell[p] = (dwell[p] || 0) + dt;
        if ((i < ci || (i === ci && i === secs.length - 1)) && (dwell[p] || 0) >= MIN_DWELL) { READ[p] = 1; changed = true; }
      });
      if (trackStop(now)) changed = true;
      if (changed) { saveRead(); autoComplete(); readerProg(); }
      return;
    }
    body.querySelectorAll('.qpage').forEach(function (sec) {
      var p = +sec.getAttribute('data-p'); if (READ[p]) return;
      var r = sec.getBoundingClientRect();
      /* temps de lecture : la page occupe une part notable de l'écran (≥ 35 %) ou est presque entièrement visible */
      var ov = Math.min(r.bottom, v.br.bottom) - Math.max(r.top, v.br.top);
      if (ov > 0 && (ov >= 0.35 * vh || ov >= 0.8 * r.height)) dwell[p] = (dwell[p] || 0) + dt;
      var passed = r.bottom < v.br.top + 60;
      var atEnd = body.scrollTop + body.clientHeight >= body.scrollHeight - 80 && r.bottom <= v.br.bottom + 10 && r.bottom > v.br.top;
      if ((passed || atEnd) && (dwell[p] || 0) >= MIN_DWELL) { READ[p] = 1; changed = true; }
    });
    if (trackStop(now)) changed = true;
    if (changed) { saveRead(); autoComplete(); readerProg(); }
  }
  function autoComplete() {
    var any = false;
    for (var d = 1; d <= DAYS; d++) {
      if (isDone(d)) continue;
      if (readCount(d) >= dayPages(d)) { S.completed['day_' + d] = PRAYERS.slice(); S.log[localISO()] = d; any = true; toast('✓ اكتمل ورد اليوم ' + d + ' تلقائيا'); }
    }
    if (any) { saveCompleted(); LS.set('mk_log', JSON.stringify(S.log)); }
    render();
  }
  setInterval(trackRead, 1000);
