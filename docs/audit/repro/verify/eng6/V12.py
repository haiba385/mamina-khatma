"""V12: engine download cut near the end / frozen. Real engine files served locally as https://tilawa.dev with the real headers. usage: V12.py cut|freeze [n]"""
import sys,shutil,tempfile
from srv import *; from playwright.sync_api import sync_playwright
M=sys.argv[1]; N=int(sys.argv[2]) if len(sys.argv)>2 else 3; U='http://localhost:9362'; C=site(9362); C['root']=S+'src236/dist'; E=engine(9363)
A=['--host-resolver-rules=MAP tilawa.dev 127.0.0.1:9363, MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','--ignore-certificate-errors-spki-list=kM/QCVWrPM3GfmT6+FuG4B8qqnk9doPDUGg/TiOzJSY=','--no-proxy-server']
UI="(()=>{const g=document.getElementById('qeGo'),s=document.getElementById('qeS'),m=document.getElementById('modal');return m.hidden?'window closed':'button='+(g?g.textContent+(g.disabled?' [disabled]':''):'-')+' | status='+(s?s.textContent:'-')+' | alternative='+(document.getElementById('qeNo')?'yes':'no')})()"
OPEN="__MK.closeModal();__LIVETS.ensure(function(){window.__went=1})"
print('load',os.getloadavg()[0])
def logs(): r=[(e['range'],e['sent']) for e in E['log'] if e['path']=='model.onnx']; E['log'].clear(); return r
def wait(pg,js,t):
    try: pg.wait_for_function(js,timeout=t*1000); return True
    except Exception: return False
with sync_playwright() as p:
    for i in range(N):
        d=tempfile.mkdtemp(); E.update(cut=None,freeze=None); E['log'].clear()
        c=p.chromium.launch_persistent_context(d,executable_path='/usr/bin/google-chrome',headless=True,args=A,viewport={'width':390,'height':800}); pg=c.pages[0]; pg.goto(U+'/'); pg.evaluate("localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_lt_eng','q')"); pg.reload(); pg.wait_for_timeout(2500)
        done="/جاهز/.test((document.getElementById('qeS')||{}).textContent||'')"; err="/تعذّر/.test((document.getElementById('qeS')||{}).textContent||'')"
        if M=='cut':
            E['cut']=24500000; pg.evaluate(OPEN); pg.evaluate("document.getElementById('qeGo').click()"); ok=wait(pg,err,90); print(i+1,'after cut at 24.5 MB: message shown',ok,'|',pg.evaluate(UI),'| model requests (Range, bytes sent)',logs())
            E['cut']=None; pg.evaluate("document.getElementById('qeGo').click()"); ok=wait(pg,done,150); print('   retry same window: ready',ok,'|',pg.evaluate(UI),'| model requests',logs(),flush=True)
        else:
            E['freeze']=12000000; pg.evaluate(OPEN); pg.evaluate("document.getElementById('qeGo').click()"); pg.wait_for_timeout(8000); a=pg.evaluate(UI); pg.wait_for_timeout(60000); print(i+1,'frozen at 12 MB, 8 s:',a,'\n   68 s:',pg.evaluate(UI),'|',logs())
            E['freeze_keep']=1
            for k in (1,2):
                pg.evaluate(OPEN); x=pg.evaluate(UI); pg.evaluate("document.getElementById('qeGo').click()"); pg.wait_for_timeout(8000); print(f'   reopen {k}: on open:',x,'| 8 s after press:',pg.evaluate(UI),'| new model requests',logs())
            pg.evaluate("window.__MK.LS.get('x')"); pg.reload(); pg.wait_for_timeout(2500); E['freeze']=None; pg.wait_for_timeout(1000); pg.evaluate(OPEN); pg.evaluate("document.getElementById('qeGo').click()"); ok=wait(pg,done,150); print('   app restarted, network good: ready',ok,'|',logs(),flush=True)
        c.close(); shutil.rmtree(d,1)
