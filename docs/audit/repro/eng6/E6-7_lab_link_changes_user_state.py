# opening a /lab/auto.html link: effect on an existing user's data (real engine from cache)
"""E6-7: opening a /lab/auto.html link must not change the settings of the main app.
Steps: profile with mk_lt_eng=b, no consent, no lock choice; open the link. Expected: these keys unchanged. usage: [url]"""
import json,os,re,sys
from playwright.sync_api import sync_playwright
url=(sys.argv[1:] or ['http://localhost:9236'])[0]; hits=0; C='/tmp/claude-0/s/785542743540/scratchpad/audit/cache/'
SEED="if(!localStorage.getItem('seeded')){localStorage.setItem('seeded','1');localStorage.setItem('mk_lt_eng','b');localStorage.setItem('mk_lock_ask','1');}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
    for q in ['dhikr=subhan&src=https://everyayah.com/data/warsh/warsh_ibrahim_aldosary_128kbps/002006.mp3&sec=3']*3+['clip=002006&page=3']:
        c=b.new_context(service_workers='block'); down=[0]
        def r(route):
            u=route.request.url
            if u.startswith(url): return route.continue_()
            if u.startswith('https://tilawa.dev/v6/'):
                f=C+'v6/'+u[22:]; down[0]+=os.path.getsize(f); return route.fulfill(path=f,headers={'access-control-allow-origin':'*','content-type':'text/javascript' if f.endswith('mjs') else 'application/wasm' if f.endswith('wasm') else 'application/octet-stream'})
            g=re.search(r'everyayah.com/.*/(\d{6}\.mp3)$',u)
            if g and os.path.exists(C+'warsh/'+g[1]): return route.fulfill(path=C+'warsh/'+g[1],headers={'access-control-allow-origin':'*'})
            route.abort()
        c.route('**/*',r); c.add_init_script(SEED); pg=c.new_page(); pg.goto(url+'/lab/auto.html?'+q)
        try: pg.wait_for_function("/DONE|ERR/.test(document.getElementById('o').textContent)",timeout=240000)
        except Exception as e: print('timeout')
        print(q[:30],'|',pg.evaluate("document.getElementById('o').textContent.slice(0,90)"),'| MB fetched without asking',round(down[0]/1e6,1),'|',pg.evaluate("['mk_lt_eng','mk_lt_ok','mk_dv_ok','mk_lock_ask','mk_welcomed','mk_tasbih'].map(k=>k+'='+(localStorage.getItem(k)||'').slice(0,120))"),flush=True); hits+=pg.evaluate("localStorage.getItem('mk_lock_ask')==='never'&&(localStorage.getItem('mk_dv_ok')==='1'||localStorage.getItem('mk_lt_ok')==='1')"); c.close()
    b.close()
print('REPRODUCED' if hits==4 else 'NOT REPRODUCED',f'({hits}/4)')
