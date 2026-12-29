/* فحص مستقل عن التطبيق : يقيس ما يصل من الميكروفون بأربع طرق، كل واحدة داخل لمسة (v2.38.3) */
(function () {
  'use strict'; var $ = function (i) { return document.getElementById(i); }, L = [], AC = window.AudioContext || window.webkitAudioContext, step = 0, bar = document.querySelector('#bar i'), W = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function log(t) { L.push(t); $('log').textContent = L.join('\n'); } function db(v) { return v > 0 ? Math.round(20 * Math.log10(v)) : '-inf'; }
  var sa = false; try { sa = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { }
  log('mic-test 2.38.3 ' + (sa ? 'installed' : 'browser')); log(navigator.userAgent); log('session ' + (navigator.audioSession ? navigator.audioSession.type : 'none') + ' sw ' + !!(navigator.serviceWorker && navigator.serviceWorker.controller));
  try { navigator.permissions.query({ name: 'microphone' }).then(function (p) { log('perm ' + p.state); }, function () { }); } catch (e) { }
  var RAW = { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false };
  var T = [['أ', 'إعدادات الهاتف', true, null], ['ب', 'صوت خام', RAW, null], ['ج', 'جلسة تسجيل', true, 'play-and-record'], ['د', 'مسجّل الهاتف', true, null, 1]];
  function run(t) {
    /* كل ما يلي في اللمسة نفسها */
    if (navigator.audioSession) try { navigator.audioSession.type = t[3] || 'auto'; } catch (e) { log('session err ' + e.message); }
    var c = null; if (!t[4]) { c = new AC(); c.resume().catch(function () { }); } var t0 = Date.now(), pr = navigator.mediaDevices.getUserMedia({ audio: t[2] }), s = null, pk = 0, n = 0, z = 0, st = [];
    return pr.then(async function (x) {
      s = x; var tr = s.getAudioTracks()[0], g = {}, ev = []; try { g = tr.getSettings(); } catch (e) { } ['mute', 'unmute', 'ended'].forEach(function (k) { tr.addEventListener(k, function () { ev.push(k); }); });
      log(t[0] + ' gum ' + (Date.now() - t0) + 'ms «' + tr.label + '» ' + tr.readyState + (tr.muted ? ' MUTED' : '') + (tr.enabled ? '' : ' disabled') + ' sr' + g.sampleRate + ' ec' + g.echoCancellation + (c ? ' ctx ' + c.state + ' ' + c.sampleRate : ''));
      if (!t[4]) {
        var a = c.createAnalyser(), b = new Float32Array(2048); a.fftSize = 2048; c.createMediaStreamSource(s).connect(a); var m = c.createGain(); m.gain.value = 0; a.connect(m); m.connect(c.destination);
        for (var i = 0; i < 40; i++) { if (c.state !== 'running') { st.push(c.state); c.resume().catch(function () { }); } a.getFloatTimeDomainData(b); var q = 0; for (var j = 0; j < b.length; j++) q = Math.max(q, Math.abs(b[j])); n++; if (!q) z++; pk = Math.max(pk, q); bar.style.width = Math.min(100, q * 250) + '%'; await W(100); }
        log(t[0] + ' peak ' + db(pk) + ' dB zero ' + z + '/' + n + ' ctx ' + c.state + ' t' + c.currentTime.toFixed(1) + (st.length ? ' wait ' + st[0] + '×' + st.length : '') + ' track ' + tr.readyState + (tr.muted ? ' MUTED' : '') + ' ev[' + ev + ']');
      } else {
        if (!window.MediaRecorder) { log('د no MediaRecorder'); return -1; } var ch = [], mr = new MediaRecorder(s), done = new Promise(function (r) { mr.onstop = r; }); mr.ondataavailable = function (e) { if (e.data.size) ch.push(e.data); }; mr.start(); await W(4000); mr.stop(); await done;
        var bl = new Blob(ch, { type: mr.mimeType }), ab = await bl.arrayBuffer(), au = await new OfflineAudioContext(1, 48000, 48000).decodeAudioData(ab), d = au.getChannelData(0); for (var k = 0; k < d.length; k++) pk = Math.max(pk, Math.abs(d[k])); log('د ' + mr.mimeType + ' ' + bl.size + 'B ' + au.duration.toFixed(1) + 's peak ' + db(pk) + ' dB track ' + tr.readyState + (tr.muted ? ' MUTED' : '') + ' ev[' + ev + ']');
      }
      return pk;
    }).catch(function (e) { log(t[0] + ' ERR ' + e.name + ' ' + e.message); return -1; }).then(function (v) { if (s) s.getTracks().forEach(function (x) { x.stop(); }); if (c) c.close().catch(function () { }); bar.style.width = '0'; return v; });
  }
  $('go').onclick = function () {
    var t = T[step], b = $('go'); b.disabled = true; $('now').textContent = 'تكلّم الآن… الطريقة ' + (step + 1) + ' من ' + T.length;
    run(t).then(function (v) {
      var p = document.createElement('p'); p.textContent = (v > 0.003 ? '✅ ' : v > 0 ? '⚠️ ' : '❌ ') + t[1] + ': ' + (v > 0.003 ? 'وصل الصوت' : v > 0 ? 'صوت خافت جدا' : v < 0 ? 'لم يُفتح' : 'صمت تام'); $('res').appendChild(p); step++; b.disabled = false; $('cp').hidden = false;
      if (step < T.length) { b.textContent = 'المس للطريقة ' + (step + 1) + ' من ' + T.length; $('now').textContent = ''; } else { step = 0; b.textContent = 'أعد الفحص'; $('now').textContent = 'انتهى الفحص. انسخ التقرير وأرسله للمطوّر.'; }
    });
  };
  $('cp').onclick = function () { var t = L.join('\n'), ok = function () { $('cp').textContent = '✓ نُسخ'; }; if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, function () { $('cp').textContent = 'انسخه من الإطار أدناه'; }); };
})();
