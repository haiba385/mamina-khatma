/* MAMINA-Khatma — ميكروفون واحد للتسميع ووضع الصلاة وعدّ الأذكار (v2.38.3، 29/12/2026)
   الملاحظة (29/12/2026 08:49) : في التطبيق المثبّت يُفتح الميكروفون ولا يصل منه شيء، والشاشة تقول «أسمعك».
   فلا يُعلن السماع إلا بعد وصول صوت فعلا. وإن جاء صمت تام (أصفار، أو لا عيّنات) بُدّلت طريقة الفتح تلقائيا :
   1) كالمعتاد  2) جلسة صوت جديدة بإعدادات الهاتف الأصلية  3) المعالج القديم (ScriptProcessor)  4) الأولى من جديد.
   v2.38.3 (29/12/2026 12:18 : الطرق الأربع صامتة في التطبيق المثبّت) : نافذة الإذن قد تعلّق سياق الصوت، وSafari لا يشغّله من جديد
   إلا داخل لمسة. وكانت المحاولات التالية بلا لمسة. فصار التطبيق يطلب لمسة واحدة عند الصمت، ويفتح كل شيء من جديد داخلها.
   الصوت لا يخرج من الهاتف ولا يُحفظ. */
(function (G) {
  'use strict';
  var RAW = { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false }, WAIT = 2200, last = null, SEQ = 0;
  var PLAN = [{ c: RAW, w: true }, { c: true, w: true }, { c: true, w: false }, { c: RAW, w: false }];
  function AC() { return G.AudioContext || G.webkitAudioContext; }
  function has() { return !!(AC() && navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }
  /* v2.40.1 — آيفون وحده يشترط اللمسة لإعادة الصوت؛ وعلى غيره تُجرَّب الطرق الأربع وحدها */
  var IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  function session(t) { try { if (navigator.audioSession && navigator.audioSession.type !== t) navigator.audioSession.type = t; } catch (e) { } }
  /* تحويل المعدّل إلى 16000 بمرشّح (Hann-sinc) */
  function Rs(from) { this.r = from / 16000; this.cut = Math.min(1, 16000 / from) * 0.95; this.h = Math.ceil(12 / this.cut); this.b = new Float32Array(0); this.p = 0; this.K = {}; }
  Rs.prototype.push = function (x) {
    if (this.r === 1) return x; var b = new Float32Array(this.b.length + x.length); b.set(this.b); b.set(x, this.b.length); var o = [], h = this.h, c = this.cut;
    for (; this.p + h + 1 < b.length; this.p += this.r) {
      var i0 = Math.floor(this.p), fr = Math.round((this.p - i0) * 64), k = this.K[fr]; if (!k) { k = new Float32Array(2 * h + 1); var s = 0; for (var n = -h; n <= h; n++) { var t = (n - fr / 64) * c, w = 0.5 + 0.5 * Math.cos(Math.PI * Math.max(-1, Math.min(1, (n - fr / 64) / (h + 1)))); k[n + h] = (t === 0 ? 1 : Math.sin(Math.PI * t) / (Math.PI * t)) * w; s += k[n + h]; } for (n = 0; n < k.length; n++) k[n] /= s; this.K[fr] = k; }
      var v = 0; for (var j = -h; j <= h; j++) if (i0 + j >= 0) v += b[i0 + j] * k[j + h]; o.push(v);
    }
    var d = Math.max(0, Math.floor(this.p) - h); this.b = b.slice(d); this.p -= d; return Float32Array.from(o);
  };
  /* تُستدعى داخل اللمسة : يُنشأ سياق الصوت ويُطلب الميكروفون قبل أي انتظار (شرط Safari) */
  function ask(p) { session('play-and-record'); var a = { p: p }; try { a.ctx = new (AC())(); a.ctx.resume().catch(function () { }); } catch (e) { } a.st = navigator.mediaDevices.getUserMedia({ audio: p.c }); a.st.catch(function () { }); return a; }
  function drop(a) { if (!a) return; a.dead = true; if (a.node) { try { a.node.disconnect(); } catch (e) { } if (a.node.port) a.node.port.onmessage = null; a.node.onaudioprocess = null; } a.st.then(function (s) { s.getTracks().forEach(function (t) { t.onended = t.onmute = null; t.stop(); }); }, function () { }); if (a.ctx) try { a.ctx.close().catch(function () { }); } catch (e) { } }
  function wire(a, feed) {
    return a.st.then(function (s) {
      if (a.dead) return; var c = a.ctx; a.tr = s.getAudioTracks()[0]; var k = 0, rz = function () { if (a.dead || c.state === 'running' || c.state === 'closed' || k++ > 40) return; try { c.resume().catch(function () { }); } catch (e) { } setTimeout(rz, 250); }; rz(); /* نافذة الإذن قد تعلّق السياق بعد إنشائه */
      a.src = c.createMediaStreamSource(s); var mute = c.createGain(); mute.gain.value = 0; mute.connect(c.destination);
      var old = function () { if (a.dead) return; a.how = 'sp'; a.node = c.createScriptProcessor(2048, 1, 1); a.node.onaudioprocess = function (e) { feed(new Float32Array(e.inputBuffer.getChannelData(0))); }; a.src.connect(a.node); a.node.connect(mute); };
      if (!a.p.w || !c.audioWorklet || !G.AudioWorkletNode) return old();
      var u = URL.createObjectURL(new Blob(["registerProcessor('mk-tap',class extends AudioWorkletProcessor{process(i){const c=i[0]&&i[0][0];if(c)this.port.postMessage(c.slice(0));return true}})"], { type: 'application/javascript' }));
      return Promise.race([c.audioWorklet.addModule(u), new Promise(function (x, no) { setTimeout(function () { no(new Error('worklet timeout')); }, 3000); })]).then(function () { URL.revokeObjectURL(u); if (a.dead) return; a.how = 'wl'; a.node = new AudioWorkletNode(c, 'mk-tap'); a.node.port.onmessage = function (e) { feed(e.data); }; a.src.connect(a.node); a.node.connect(mute); }, old);
    });
  }
  /* طلب اللمسة : فوق كل الشاشات */
  var box = null;
  function hideAsk() { if (box) { box.remove(); box = null; } }
  function showAsk(n, d, go, quit) {
    hideAsk(); box = document.createElement('div'); box.id = 'micAsk'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'تشغيل الميكروفون'); box.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(6,30,23,.94);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;text-align:center;direction:rtl;font-family:inherit';
    box.innerHTML = '<div style="font-size:1.15em;line-height:1.8;max-width:22em">' + (n ? 'ما زال الصوت لا يصل. المس مرة أخرى، وسيجرّب طريقة ثانية.' : 'الهاتف أوقف الميكروفون. لمسة واحدة تعيده.') + '</div><button type="button" id="micGo" style="font:inherit;font-size:1.25em;font-weight:700;padding:26px 30px;border-radius:22px;border:0;background:#d9b45a;color:#13251d;min-width:15em">🎙 المس هنا لتشغيل الميكروفون</button><button type="button" id="micNo" style="font:inherit;background:none;border:1px solid rgba(255,255,255,.4);color:#fff;border-radius:14px;padding:10px 26px">إلغاء</button><div dir="ltr" style="font:11px/1.5 monospace;opacity:.65;max-width:94vw;word-break:break-word">' + String(d).replace(/[&<>]/g, '') + '</div>';
    document.body.appendChild(box); box.querySelector('#micGo').onclick = function (e) { e.stopPropagation(); go(); }; box.querySelector('#micNo').onclick = function (e) { e.stopPropagation(); quit(); };
  }
  /* open({ data(x16k), on(), silent(آخر محاولة), lost(), error(اسم), log(t,d) }) ← { stop, ctx(), track(), level() } */
  function open(o, pre) {
    var log = o.log || function () { }, off = false, i = 0, a = null, id = ++SEQ, heard = false, told = false, tm = null, M = {};
    function begin(at) {
      clearTimeout(tm); a = at; var me = at, rs = null, buf = [], nb = 0; me.t0 = Date.now(); me.n = 0; me.pk = 0; heard = false;
      wire(me, function (x) {
        if (off || me.dead) return; me.n += x.length; var p = me.pk, k; for (k = 0; k < x.length; k++) { var v = x[k] < 0 ? -x[k] : x[k]; if (v > p) p = v; } me.pk = p;
        if (heard) { for (k = 0, v = 0; k < x.length; k++) if (x[k] > 1e-6 || x[k] < -1e-6) { v = 1; break; } me.z = v ? 0 : (me.z || 0) + x.length; if (me.z > 4 * me.ctx.sampleRate && me.p.c === RAW) { me.z = 0; cut(me, 'zeros'); return; } }
        if (!heard) { if (p < 1e-6) return; heard = true; clearTimeout(tm); hideAsk(); log('mic-ok', desc(me)); if (o.on) o.on(); }
        if (!rs) rs = new Rs(me.ctx.sampleRate); var y = rs.push(x); if (!y.length) return; buf.push(y); nb += y.length; if (nb < 640) return; var z = new Float32Array(nb), q = 0; buf.forEach(function (b) { z.set(b, q); q += b.length; }); buf = []; nb = 0; o.data(z);
      }).then(function () { if (off || me.dead) return; if (me.tr) me.tr.onended = function () { if (off || me.dead) return; log('mic-ended'); if (o.lost) o.lost('ended'); next('ended'); }; if (me.tr) me.tr.onmute = function () { setTimeout(function () { if (me.tr.muted) cut(me, 'muted'); }, 1500); }; tm = setTimeout(function () { check(me); }, WAIT); },
        function (e) { if (off || me.dead) return; var n = e && e.name || 'Error'; log('mic-err', n + ' ' + String(e && e.message || '').slice(0, 60)); if (n === 'NotAllowedError' || n === 'SecurityError' || i >= PLAN.length - 1) { stop(); o.error(n); return; } next(n); });
    }
    function desc(m) { var s = {}; try { s = m.tr.getSettings(); } catch (e) { } return '#' + i + ' ' + (m.how || '?') + ' ' + (m.ctx ? m.ctx.state + ' ' + m.ctx.sampleRate : 'noctx') + ' n' + m.n + ' pk' + (m.pk ? Math.round(20 * Math.log10(m.pk)) : '-inf') + ' ' + (m.tr ? m.tr.readyState + (m.tr.muted ? ' muted' : '') + ' «' + String(m.tr.label).slice(0, 24) + '» sr' + (s.sampleRate || '?') + ' ec' + (s.echoCancellation ? 1 : 0) : 'notrack'); }
    /* v2.40.1 — انقطع الصوت في أثناء الاستماع والميكروفون «مفتوح» : يُعاد فتحه بالطريقة نفسها. وإن بقي صامتا طُلبت اللمسة */
    function cut(m, why) {
      if (off || m.dead || a !== m) return; if (document.hidden) { document.addEventListener('visibilitychange', function f() { document.removeEventListener('visibilitychange', f); setTimeout(function () { if (m.tr && m.tr.muted) cut(m, why); }, 1500); }); return; }
      log('mic-cut', why + ' ' + desc(m)); if (o.lost) o.lost(why); drop(m); begin(ask(PLAN[i]));
    }
    function check(m) {
      if (off || m.dead || heard) return; var d = desc(m); log('mic-silent', d);
      if (i >= PLAN.length - 1) { hideAsk(); if (o.silent) o.silent(true); return; } if (o.silent) o.silent(false);
      if (!IOS) { drop(a); i++; begin(ask(PLAN[i])); return; }
      showAsk(i, d, function () { if (off) return; hideAsk(); drop(a); i++; begin(ask(PLAN[i])); }, function () { hideAsk(); if (!off && o.silent) o.silent(true); });
    }
    function next(why) { if (off) return; i = Math.min(PLAN.length - 1, i + 1); var d = a; drop(d); tm = setTimeout(function () { if (!off) begin(ask(PLAN[i])); }, why === 'silent' ? 250 : 700); }
    function stop() { if (off) return; off = true; clearTimeout(tm); hideAsk(); drop(a); if (last === M) { last = null; setTimeout(function () { if (!last) session('auto'); }, 300); } }
    if (last) last.stop(); M.stop = stop; M.ctx = function () { return a && a.ctx; }; M.track = function () { return a && a.tr; }; M.heard = function () { return heard; }; M.trying = function () { return !heard; }; last = M;
    if (!has()) { setTimeout(function () { stop(); o.error('Unsupported'); }, 0); return M; } begin(pre || ask(PLAN[0])); return M;
  }
  /* ما يُقال للمستخدم حين يفشل كل ذلك */
  function help() {
    var sa = false; try { sa = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { } var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    return 'الميكروفون مفتوح، لكن لا يصل منه أي صوت. أغلق ما قد يستعمله: مكالمة، أو تسجيل، أو لوحة مفاتيح صوتية، أو صفحة أخرى للتطبيق. ثم أغلق التطبيق تماما وافتحه.' + (sa ? ' وإن بقي الأمر فافتح التطبيق في ' + (ios ? 'Safari' : 'Chrome') + ' بدل الأيقونة.' : '') + '</p><p><a href="/mic-test.html" style="text-decoration:underline">🔎 افحص الميكروفون</a> (دقيقة واحدة، وينتج تقريرا تنسخه)';
  }
  G.__MIC = { help: help, open: open, prepare: function () { return has() ? ask(PLAN[0]) : null; }, release: drop, active: function () { return !!last; }, _p: PLAN, _wait: function (n) { WAIT = n; }, Rs: Rs };
})(window);
