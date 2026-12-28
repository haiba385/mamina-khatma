"""V13: installed app (service worker + shell cached), analytics script hanging / failing, with and without it in the HTTP cache."""
import sys,shutil,tempfile
from srv import *; from playwright.sync_api import sync_playwright
U='http://localhost:9364'; C=site(9364); A=['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','--no-proxy-server']
print('load',os.getloadavg()[0])
with sync_playwright() as p:
    for ver in ('236','231'):
        C['root']=S+f'src{ver}/dist'
        for name,mode,ins,warm in (('only analytics hangs, not in HTTP cache','ok','hang',0),('only analytics hangs, in HTTP cache','ok','hang',1),('analytics fails, not cached','ok','fail',0),('whole network hangs (weak), analytics not cached','hang','ok',0),('whole network hangs (weak), analytics cached','hang','ok',1),('offline, not cached','down','ok',0)):
            for i in range(3):
                d=tempfile.mkdtemp(); mk=lambda: p.chromium.launch_persistent_context(d,executable_path='/usr/bin/google-chrome',headless=True,args=A,viewport={'width':390,'height':800})
                C.update(mode='ok',insights='ok'); c=mk(); pg=c.pages[0]; pg.goto(U+'/'); pg.evaluate("navigator.serviceWorker.ready.then(()=>1)"); pg.reload(); pg.wait_for_timeout(2500)
                if not warm: c.new_cdp_session(pg).send('Network.clearBrowserCache')
                c.close(); C['log'].clear(); C.update(mode=mode,insights=ins); c=mk(); pg=c.pages[0]; t=time.time(); st=None
                try: pg.goto(U+'/',wait_until='commit',timeout=16000)
                except Exception as e: st='page itself not opened in 16 s'
                while not st and time.time()-t<16:
                    try:
                        if pg.evaluate("!!window.__MK"): st=f'STARTS after {time.time()-t:.1f} s'
                    except Exception: pass
                    time.sleep(.2)
                q=sum('_vercel' in x[1] for x in C['log']); res=pg.evaluate("!!document.getElementById('rescue')") if not st else '-'
                C.update(mode='ok',insights='ok'); print(ver,'|',name,'|',st or 'NOT STARTED after 16 s','| rescue screen',res,'| analytics requests reaching server',q,flush=True); c.close(); shutil.rmtree(d,1)
