"""التعلّم ثم العدّ بميكروفون وهمي : python3 tests/voice_e2e.py <تعلّم.wav> <عدّ.wav> <معرّف الذكر> [http://localhost:8766/]"""
import sys, json, time, wave
from playwright.sync_api import sync_playwright
L, T, DH = sys.argv[1:4]; U = sys.argv[4] if len(sys.argv) > 4 else 'http://localhost:8766/'
def dur(f): w = wave.open(f); return w.getnframes() / w.getframerate()
LS = {'mk_welcomed': '1', 'mk_lock_ask': 'never', 'mk_tip_inst': '9999999999999', 'mk_inv_w': '1', 'mk_inv_k': '1'}
def app(pw, f, ls):
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=%s%%noloop' % f, '--autoplay-policy=no-user-gesture-required'])
    c = b.new_context(viewport={'width': 390, 'height': 844}, permissions=['microphone'], service_workers='block'); c.add_init_script('var d=%s;for(var k in d)if(localStorage.getItem(k)==null)localStorage.setItem(k,d[k])' % json.dumps(ls)); p = c.new_page(); p.errs = []; p.on('pageerror', lambda e: p.errs.append(str(e)))
    p.goto(U); p.wait_for_timeout(1500); p.click('#tabbar [data-tab=tasbih]'); p.wait_for_timeout(300); p.click('[data-dh=%s]' % DH); p.wait_for_timeout(200); return b, p
with sync_playwright() as pw:
    b, p = app(pw, L, LS); p.click('#tsbVoice'); p.wait_for_timeout(300); p.click('#dtGo'); p.wait_for_function("document.getElementById('dtGo').textContent.indexOf('انتهيت')>0"); p.wait_for_timeout(int(dur(L) * 1000) + 600); p.screenshot(path='/tmp/train.png'); p.click('#dtGo'); p.wait_for_timeout(6000)
    print('learn:', p.inner_text('#dtS'), '|', p.inner_text('#dtGo'), p.errs, p.evaluate("__LIVETS.report().split('\\n').slice(-2)")); p.screenshot(path='/tmp/train2.png'); tpl = p.evaluate("localStorage.mk_dv_tpl"); b.close()
    if not tpl: sys.exit(1)
    b, p = app(pw, T, dict(LS, mk_dv_tpl=tpl)); p.click('#tsbVoice'); p.wait_for_timeout(int(dur(T) * 1000) + 2500); print(DH, 'counted', p.inner_text('#tsbNum'), '|', p.inner_text('#dvChip'), p.errs, 'bytes', len(tpl)); p.screenshot(path='/tmp/count.png'); p.click('#tsbVoice'); p.wait_for_timeout(200); print('stopped', p.evaluate('!__DV.isOn()')); b.close()
