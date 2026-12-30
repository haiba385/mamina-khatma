"""طريق الميكروفون الحقيقي حتى المحرّك والمسبحة ووضع الصلاة (v2.38.2) : python3 tests/mic_path.py [عنوان]
الحالات : ميكروفون سليم؛ أول محاولة صامتة ثم يعمل؛ صمت دائم. المحرّك مزيّف : يسجّل ما يصله من صوت."""
import sys, json
from playwright.sync_api import sync_playwright
U = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8766/'; WAV = '/home/claude/tts/w/subhan_1.0_g_45_L.wav'
LS = {'mk_welcomed': '1', 'mk_lock_ask': 'never', 'mk_tip_inst': '9999999999999', 'mk_inv_w': '1', 'mk_inv_k': '1', 'mk_lt_eng': 'q'}
INIT = """(M=>{var g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices),n=0;window.__asked=[];navigator.mediaDevices.getUserMedia=c=>{n++;__asked.push(c.audio===true?'d':'r');if(M==='dead'||(M==='first'&&n===1)){var a=new AudioContext();return Promise.resolve(a.createMediaStreamDestination().stream)}return g(c)}})(%s);"""
ENG = """()=>{window.__got={n:0,pk:0};__QE._t.fake({startFreeRecitation:()=>({subscribe(){},evidence:()=>[],dispose(){},pushAudio(x,r){__got.n+=x.length;__got.r=r;for(const v of x)__got.pk=Math.max(__got.pk,Math.abs(v));return Promise.resolve([])}})})}"""
IPH = "Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Safari/604.1'});"
bad = 0
def ok(c, m):
    global bad; bad += not c; print('✓' if c else '✗', m)
with sync_playwright() as pw:
    for mode in ('ok', 'first', 'dead'):
        b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + WAV, '--autoplay-policy=no-user-gesture-required'])
        c = b.new_context(viewport={'width': 390, 'height': 844}, permissions=['microphone'], service_workers='block'); c.add_init_script(IPH + 'var d=%s;for(var k in d)if(localStorage.getItem(k)==null)localStorage.setItem(k,d[k]);' % json.dumps(LS) + INIT % json.dumps(mode))
        def page():
            p = c.new_page(); p.errs = []; p.on('pageerror', lambda e: p.errs.append(str(e))); p.goto(U); p.wait_for_timeout(1200); return p
        def wait(p):
            p.wait_for_timeout(3000)
            for k in range({'ok': 0, 'first': 1, 'dead': 3}[mode]): p.wait_for_selector('#micGo', timeout=6000); (mode == 'first' and p.screenshot(path='/tmp/mic_ask.png')); p.click('#micGo'); p.wait_for_timeout(2700)
            p.wait_for_timeout(700); ok(p.locator('#micAsk').count() == 0, 'overlay gone')
        p = page(); p.evaluate(ENG); p.evaluate("()=>{__LIVETS.start({id:'test',body:()=>document.body,setup:()=>Promise.resolve({from:0,list:'إن الذين كفروا سواء عليهم'.split(' ').map((w,i)=>{const e=document.createElement('span');e.textContent=w;document.body.appendChild(e);return {w:w,el:e,k:'2:6',i:i}})}),status(){},follow(){},summary(){},teardown(){}})}"); wait(p); g = p.evaluate('__got'); rep = [l for l in p.evaluate('__LIVETS.report()').split('\n') if 'mic' in l]
        if mode == 'dead': ok('لا يصل صوت' in p.inner_text('body') and not p.evaluate('__LIVETS.isOn()'), 'tasmee dead: told and stopped'); p.screenshot(path='/tmp/mic_dead.png')
        else: ok(g['n'] > 16000 and g['pk'] > .01 and g['r'] == 16000, 'tasmee %s: %s' % (mode, g))
        print('   ', rep, p.errs); ok(not p.errs, 'no errors'); p.close()
        p = page(); p.evaluate(ENG); p.evaluate('__PRAY.sheet()'); p.wait_for_selector('#prGo'); p.click('#prGo'); wait(p); g = p.evaluate('__got'); ear = p.inner_text('#prEar')
        ok(('لا يصل منه' in ear) if mode == 'dead' else (g['pk'] > .01 and 'يسمعك' in ear), 'prayer %s: %s | %s' % (mode, g, ear[:60])); ok(not p.errs, 'no errors %s' % p.errs); p.screenshot(path='/tmp/mic_pray_%s.png' % mode); p.close()
        p = page(); p.click('#tabbar [data-tab=tasbih]'); p.wait_for_timeout(300); p.click('[data-dh=subhan]'); p.click('#tsbVoice'); p.wait_for_timeout(300); p.click('#dtGo'); wait(p); t = p.inner_text('#dtGo'), p.inner_text('#dtS'), p.evaluate("document.getElementById('dtB').style.width")
        ok(('لا يصل منه' in t[1]) if mode == 'dead' else ('انتهيت' in t[0] and t[2] not in ('', '0px')), 'learn %s: %s' % (mode, t)); ok(not p.errs, 'no errors %s' % p.errs); b.close()
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + WAV]); p = b.new_context(viewport={'width': 390, 'height': 844}, permissions=['microphone']).new_page(); p.goto(U + 'mic-test.html')
    for k in range(4): p.wait_for_function("!document.getElementById('go').disabled"); p.click('#go'); p.wait_for_timeout(500)
    p.wait_for_function("!document.getElementById('go').disabled", timeout=15000); ok(p.inner_text('#res').count('✅') == 4, 'mic-test page: ' + p.inner_text('#res').replace('\n', ' ')); print(p.inner_text('#log')); p.screenshot(path='/tmp/mic_page.png'); b.close()
# v2.40.1 : أندرويد يتقدّم دون لمسة؛ والصوت المقطوع في الأثناء يعود وحده
OPEN = "()=>{window.__r={on:0,lost:[],n:0,log:[]};window.__m=__MIC.open({data(x){__r.n+=x.length},on(){__r.on++},lost(w){__r.lost.push(w)},silent(){},error(e){__r.err=e},log(t,d){__r.log.push(t+' '+(d||''))}})}"
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + WAV, '--autoplay-policy=no-user-gesture-required'])
    def pg(init): c = b.new_context(permissions=['microphone'], service_workers='block'); c.add_init_script(init); p = c.new_page(); p.goto(U); p.wait_for_timeout(1000); return p
    p = pg(INIT % json.dumps('first')); p.evaluate(OPEN); p.wait_for_timeout(5000); r = p.evaluate('__r'); ok(r['on'] == 1 and p.locator('#micAsk').count() == 0, 'android: next way without a tap %s' % r['log'])
    p = pg("(()=>{var g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);window.__s=[];navigator.mediaDevices.getUserMedia=c=>g(c).then(s=>{__s.push(s);return s})})();"); p.evaluate(OPEN); p.wait_for_timeout(1500)
    p.evaluate("()=>{const t=__s[0].getAudioTracks()[0];Object.defineProperty(t,'muted',{get:()=>true});t.onmute()}"); p.wait_for_timeout(3000); r = p.evaluate('__r'); ok(r['on'] == 2 and r['lost'] == ['muted'], 'muted midway: reopened %s' % r['log'])
    p.evaluate("()=>{__s[1].getAudioTracks()[0].enabled=false}"); p.wait_for_timeout(7000); r = p.evaluate('__r'); ok(r['on'] == 3, 'zeros midway: reopened %s' % r['log'][-2:]); b.close()
sys.exit(1 if bad else 0)
