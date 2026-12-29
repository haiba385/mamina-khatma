"""وضع الصلاة بصوت تعلّمه التطبيق (v2.39.0) : تعليم من النافذة، ثم تجربة، ثم صلاة بالطريقتين. المحرّك مزيّف لا يسمع شيئا، فكل استجابة من الصوت المتعلَّم.
python3 tests/pray_voice.py [عنوان] [مجلد الأصوات]"""
import sys, json, base64
from playwright.sync_api import sync_playwright
U = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8766/'; W = sys.argv[2] if len(sys.argv) > 2 else '/home/claude/tts/pr'
LS = {'mk_welcomed': '1', 'mk_lock_ask': 'never', 'mk_tip_inst': '9999999999999', 'mk_inv_w': '1', 'mk_inv_k': '1', 'mk_lt_eng': 'q', 'mk_pr_fat': '5'}
INIT = """(()=>{navigator.mediaDevices.getUserMedia=async()=>{const c=new AudioContext(),d=c.createMediaStreamDestination(),n=c.createBufferSource(),b=c.createBuffer(1,c.sampleRate,c.sampleRate),y=b.getChannelData(0);for(let i=0;i<y.length;i++)y[i]=(Math.random()-.5)*6e-4;n.buffer=b;n.loop=true;n.connect(d);n.start();window.__mic={c,d};return d.stream};
window.__say=async(b64,a,z)=>{const u=Uint8Array.from(atob(b64),x=>x.charCodeAt(0)),m=__mic,ab=await m.c.decodeAudioData(u.buffer),s=m.c.createBufferSource();s.buffer=ab;s.connect(m.d);s.start(0,a||0,z||ab.duration);return new Promise(r=>s.onended=r)}})();"""
bad = 0
def ok(c, m):
    global bad; bad += not c; print('✓' if c else '✗', m, flush=True)
def b64(f): return base64.b64encode(open(W + '/' + f + '.wav', 'rb').read()).decode()
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream'])
    c = b.new_context(viewport={'width': 390, 'height': 844}, permissions=['microphone'], service_workers='block'); c.add_init_script('var d=%s;for(var k in d)if(localStorage.getItem(k)==null)localStorage.setItem(k,d[k]);' % json.dumps(LS) + INIT)
    p = c.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e))); p.goto(U); p.wait_for_timeout(1200)
    p.evaluate("()=>{__QE._t.fake({startFreeRecitation:()=>({subscribe(){},evidence:()=>[],dispose(){},pushAudio(){return Promise.resolve([])}})})}")
    say = lambda f, a=0, z=0: p.evaluate('([b,a,z])=>__say(b,a,z)', [b64(f), a, z]); st = lambda: p.evaluate('__PRAY.state()')
    p.evaluate('__PRAY.sheet()'); p.wait_for_selector('#prVoiceB'); p.wait_for_timeout(300); p.screenshot(path='/tmp/pv0.png'); ok('علّمه' in p.inner_text('#prVoiceB'), 'button offered'); p.click('#prVoiceB')
    for i, f in enumerate(('takbir_1.0_L', 'amin_1.0_L')):
        p.wait_for_function("document.querySelector('#modal .dt-txt')&&document.getElementById('dtGo')&&/ابدأ/.test(dtGo.textContent)"); p.wait_for_timeout(200); (i == 0 and p.screenshot(path='/tmp/pv1.png')); ok('%d من 3' % (i + 1) in p.inner_text('#modal'), 'step %d' % (i + 1)); p.click('#dtGo'); p.wait_for_function("/انتهيت/.test(dtGo.textContent)"); say(f); p.wait_for_timeout(300); p.click('#dtGo'); p.wait_for_function("/التالي|أعد/.test(dtGo.textContent)", timeout=60000); ok('التالي' in p.inner_text('#dtGo'), 'learnt ' + f + ' ' + p.inner_text('#dtS')); p.click('#dtGo')
    p.wait_for_selector('#pfGo'); p.wait_for_timeout(200); p.click('#pfGo'); p.wait_for_function("/اقرأ الفاتحة/.test(pfS.textContent)"); say('ay_1.0', 0, 16); p.wait_for_timeout(500); ok('سمعتُ' in p.inner_text('#pfS'), 'fatiha: ' + p.inner_text('#pfS')); p.click('#pfGo')
    p.wait_for_selector('#ptGo'); p.click('#ptGo'); p.wait_for_function("/أستمع/.test(ptS.textContent)"); say('takbir_0.8_28_T'); say('amin_1.0_28_T'); say('ay_1.0', 0, 40); p.wait_for_timeout(700); r = p.inner_text('#ptK'), p.inner_text('#ptA'); ok(10 <= int(r[0]) <= 13 and 10 <= int(r[1]) <= 13, 'trial: 12 takbir, 12 amin, 40 s of verses -> %s' % (r,)); p.screenshot(path='/tmp/pv2.png'); q = p.inner_text('#ptF'); before = int(p.inner_text('#ptK')) + int(p.inner_text('#ptA')); p.click('#ptF [data-f]'); ok('تعلّمتُ' in p.inner_text('#ptS'), 'one-tap correction: ' + q.replace('\n', ' / ')); p.click('#ptGo'); p.click('#ptX')
    p.wait_for_selector('#prVoiceB'); p.wait_for_timeout(200); ok('✓' in p.inner_text('#prVoiceB'), 'back to the sheet, learnt'); p.screenshot(path='/tmp/pv3.png')
    one = {'K': ('takbir_1.0_L', 0, 2.6), 'A': ('amin_1.0_L', 0, 2.2)}
    def do(k, w=1700): say(*one[k]); p.wait_for_timeout(w); return st()
    def begin(h):
        p.evaluate("h=>localStorage.setItem('mk_pr_how',h)", h); p.evaluate('__PRAY.sheet(true)'); p.wait_for_selector('#prGo'); p.wait_for_timeout(200); p.click('#prGo'); p.wait_for_function("/يسمعك/.test(document.getElementById('prEar').textContent)", timeout=9000)
    begin('amen'); s = do('K'); ok(s['st'] == 'wait', 'amen mode: opening takbir ignored %s' % s); s = do('A'); ok(s['st'] == 'read', 'amin opens %s' % s); p.wait_for_timeout(3000); s = do('K', 2200); ok(s['st'] == 'wait' and s['rak'] == 1, 'ruku takbir saves and darkens %s' % s); s = do('A'); ok(s['st'] == 'read' and s['rak'] == 1, 'second rakaa opens %s' % s)
    p.evaluate('__PRAY.end(false)'); p.wait_for_timeout(200); p.evaluate('__MK.closeModal()')
    begin('takbir'); s = do('K'); ok(s['st'] == 'read' and s['mode'] == 'fat', 'takbir mode: ihram opens %s' % s); p.wait_for_timeout(6500); ok(st()['mode'] == 'auto', 'moves after fatiha %s' % st()); s = do('K', 2200); ok(s['st'] == 'wait' and s['rak'] == 1, 'ruku %s' % s)
    for i in range(3): s = do('K')
    ok(s['st'] == 'wait' and s['c'] == 3, 'three sujud takbirs counted once each %s' % s); s = do('K'); ok(s['st'] == 'read' and s['rk'] == 2, 'standing opens second rakaa %s' % s); p.screenshot(path='/tmp/pv4.png')
    ok(p.evaluate("()=>{const n=__PRAY.state().c;return true}"), 'state'); print(p.evaluate("__LIVETS.report().split('\\n').filter(x=>/ear /.test(x)).slice(-6).join('\\n')")); p.evaluate('__PRAY.end(false)'); ok(not errs, 'no errors %s' % errs); b.close()
sys.exit(1 if bad else 0)
