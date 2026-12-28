"""V11: update interrupted right after the new HTML. usage V11.py"""
import sys,shutil,tempfile,json
from srv import *; from playwright.sync_api import sync_playwright
P={'231':S+'src231/dist','236':S+'src236/dist','237':S+'verify/eng6/d237'}; U='http://localhost:9360'; C=site(9360)
def state(pg): return pg.evaluate("({mk:!!window.__MK,ver:(window.__MK||{}).VERSION||null,html:(document.documentElement.innerHTML.match(/app\\.js\\?v=([\\d.]+)/)||[])[1],css:[...document.styleSheets].length,rescue:!!document.getElementById('rescue'),ls:localStorage.getItem('completed_pages')+'|'+localStorage.getItem('mk_notes')})")
def go(pg,wait=7000):
    try: pg.goto(U+'/',wait_until='commit',timeout=20000)
    except Exception as e: return 'NAV-ERR '+str(e)[:60]
    pg.wait_for_timeout(wait)
    try: return state(pg)
    except Exception as e: return 'ERR '+str(e)[:80]
import subprocess
print('load',os.getloadavg()[0])
with sync_playwright() as p:
    for old,new in (('231','236'),('236','237')):
        for how in ('html-then-down','html-then-hang'):
            for i in range(3):
                d=tempfile.mkdtemp(); mk=lambda: p.chromium.launch_persistent_context(d,executable_path='/usr/bin/google-chrome',headless=True,viewport={'width':390,'height':800})
                C.update(mode='ok',root=P[old]); c=mk(); c.route(lambda u:'localhost' not in u,lambda r:r.abort()); pg=c.pages[0]; go(pg,5000)
                pg.evaluate("navigator.serviceWorker.ready.then(()=>1)"); pg.evaluate("localStorage.setItem('completed_pages','{\"day_1\":[\"prayer_0\"]}');localStorage.setItem('mk_notes','{\"2:20\":{\"x\":\"n\",\"p\":5,\"t\":1}}')"); pg.reload(); pg.wait_for_timeout(12000); a=state(pg); keys=pg.evaluate("caches.keys()"); c.close()
                C.update(mode='down'); c=mk(); pg=c.pages[0]; pre=go(pg,4000); c.close()          # control: offline before release
                C.update(mode=how,root=P[new]); c=mk(); pg=c.pages[0]; r1=go(pg,9000); c.close()      # release, cut
                C.update(mode='down'); r2=[]
                for _ in range(2): c=mk(); pg=c.pages[0]; r2.append(go(pg,6000)); k2=pg.evaluate("caches.keys()"); c.close()
                C.update(mode='ok'); c=mk(); pg=c.pages[0]; r3=go(pg,8000); c.close(); shutil.rmtree(d,1)
                f=lambda x:x if isinstance(x,str) else f"app={'STARTS '+str(x['ver']) if x['mk'] else 'NO'} html={x['html']} rescue={x['rescue']} dataKept={x['ls']==a['ls']}"
                print(f'{old}->{new} {how} #{i+1}\n   installed: {f(a)} caches={keys}\n   offline before release: {f(pre)}\n   at cut: {f(r1)}\n   offline reopen x2: {f(r2[0])} // {f(r2[1])} caches={k2}\n   online again: {f(r3)}',flush=True)
