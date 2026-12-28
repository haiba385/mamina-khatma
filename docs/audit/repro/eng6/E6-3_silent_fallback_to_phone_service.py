#!/usr/bin/env python3
"""E6-3 - The user chose the Quran engine («لا يُرسل صوتك»). Engine not ready -> the dialog offers «تابع هذه المرة بخدمة الهاتف».
Expected: before listening, tell that the voice will go to Apple/Google; and "this time" keeps the Quran engine as choice.
Defect: the browser recogniser starts at once, no notice, mk_lt_ok never asked, and mk_lt_eng becomes 'b' permanently.
usage: E6-3...py [url]"""
import sys
from playwright.sync_api import sync_playwright
url=(sys.argv[1:] or ['http://localhost:9236'])[0]
FAKE="window.__sr=0;class R{start(){__sr++;setTimeout(()=>this.onstart&&this.onstart({}),5)}stop(){}abort(){}};window.SpeechRecognition=window.webkitSpeechRecognition=R;localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_lock_ask','never');if(!sessionStorage.s){sessionStorage.s=1;localStorage.setItem('mk_lt_eng','q')}"
n=0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for i in range(3):
        c=b.new_context(viewport={'width':390,'height':800},service_workers='block'); c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort()); c.add_init_script(FAKE); pg=c.new_page(); pg.goto(url+'/'); pg.wait_for_timeout(900)
        pg.evaluate("__FIND.sheet()"); pg.wait_for_timeout(500); t=pg.evaluate("document.getElementById('mBody').innerText"); btn=pg.evaluate("document.getElementById('qeNo').textContent")
        pg.evaluate("document.getElementById('qeNo').click()"); pg.wait_for_timeout(800); s=pg.evaluate("[__sr,localStorage.getItem('mk_lt_ok'),localStorage.getItem('mk_lt_eng')]"); pg.reload(); pg.wait_for_timeout(700); e=pg.evaluate("[localStorage.getItem('mk_lt_eng'),__QE.want()]")
        # same route from the live sheet
        pg.evaluate("localStorage.setItem('mk_lt_eng','q')"); pg.reload(); pg.wait_for_timeout(900); pg.evaluate('__MK.openPage(3)'); pg.wait_for_timeout(1200); pg.evaluate("document.getElementById('rLive').click()"); pg.wait_for_timeout(200); pg.evaluate("document.getElementById('rLtGo').click()"); pg.wait_for_timeout(300); t2=pg.evaluate("document.getElementById('mBody').innerText"); pg.evaluate("document.getElementById('qeNo').click()"); pg.wait_for_timeout(600); s2=pg.evaluate("[__sr,localStorage.getItem('mk_lt_eng')]")
        print(i+1,'dialog names Apple/Google:','Apple' in t or 'Apple' in t2,'| button:',btn,'| after press [starts, mk_lt_ok, engine]:',s,'| after reload [engine, want()]:',e,'| live tasmee [starts, engine]:',s2)
        n+=(s[0]>0 and s[2]=='b' and 'Apple' not in t); c.close()
    b.close()
print('REPRODUCED' if n==3 else 'NOT REPRODUCED',f'({n}/3)')
