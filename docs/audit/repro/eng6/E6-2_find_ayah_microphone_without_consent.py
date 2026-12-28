#!/usr/bin/env python3
"""E6-2 - «اتلُ آية» (find an ayah) starts the browser recogniser (audio to Apple/Google) with no agreement step.
Steps: fresh profile, default engine; open the find-an-ayah window. Compare with live tasmee, prayer mode, dhikr counting.
Expected (about.js privacy text: «بعد موافقتك عند أول استعمال»): recogniser not started before the user agrees.
SpeechRecognition is replaced by a counter; nothing is sent. usage: E6-2...py [url]"""
import sys
from playwright.sync_api import sync_playwright
url=(sys.argv[1:] or ['http://localhost:9236'])[0]
FAKE="window.__sr=[];class R{start(){__sr.push([localStorage.getItem('mk_lt_ok'),(document.getElementById('mTitle')||{}).textContent]);setTimeout(()=>this.onstart&&this.onstart({}),5)}stop(){}abort(){}};window.SpeechRecognition=window.webkitSpeechRecognition=R;localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_lock_ask','never');"
F={'find an ayah':"window.__FIND?__FIND.sheet():'absent'",'live tasmee':"document.getElementById('rLive').click()",'prayer mode':"window.__PRAY&&__PRAY.sheet()",'dhikr count':"document.getElementById('tsbVoice')?document.getElementById('tsbVoice').click():'absent'"}
n=0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for i in range(3):
        for f,js in F.items():
            c=b.new_context(viewport={'width':390,'height':800},service_workers='block'); c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort()); c.add_init_script(FAKE); pg=c.new_page(); pg.goto(url+'/'); pg.wait_for_timeout(900)
            if f=='live tasmee': pg.evaluate('__MK.openPage(3)'); pg.wait_for_timeout(1200)
            r=pg.evaluate(js); pg.wait_for_timeout(2500 if f=='prayer mode' else 900)
            st=pg.evaluate('__sr'); txt=pg.evaluate("document.getElementById('modal').hidden?'':document.getElementById('mBody').innerText")
            print(i+1,f.ljust(13),'absent' if r=='absent' else '','| recogniser started before any agreement:',bool(st),st[:1],'| text naming Apple/Google visible:','Apple' in txt,'| agree button:','موافق' in txt)
            n+=(f=='find an ayah' and bool(st)); c.close()
    b.close()
print('REPRODUCED' if n==3 else 'NOT REPRODUCED',f'({n}/3)')
