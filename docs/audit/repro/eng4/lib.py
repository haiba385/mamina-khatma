"""shared helpers. Env: DIST236, DIST231, CACHE (folder holding v6/ as on tilawa.dev), PORT (first of 3 free ports, default 9347), CHROME.
The scripts start their own servers on built copies (dist/), because the faults must be injected in the server."""
import asyncio, json, os, sys, time, subprocess, atexit, ssl, tempfile, shutil, urllib.request
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); S=os.path.dirname(os.path.dirname(H))
D236=os.environ.get('DIST236',S+'/src236/dist'); D231=os.environ.get('DIST231',S+'/src231/dist'); CACHE=os.environ.get('CACHE',S+'/cache'); PORT=int(os.environ.get('PORT','9347')); CHROME=os.environ.get('CHROME','/usr/bin/google-chrome')
TMP=tempfile.mkdtemp(prefix='en4_'); PR=[]; atexit.register(lambda:([p.terminate() for p in PR],shutil.rmtree(TMP,ignore_errors=True)))
BASE='http://localhost:%d'%PORT; TB='https://localhost:%d'%(PORT+1); CX=ssl._create_unverified_context()
def get(u): return json.loads(urllib.request.urlopen(u,context=CX if u.startswith('https') else None).read())
def app(dist): PR.append(subprocess.Popen([sys.executable,H+'/lib_server.py',str(PORT),dist])); wait(BASE)
def engine_host():
    subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-keyout',TMP+'/k','-out',TMP+'/c','-days','2','-subj','/CN=tilawa.dev'],check=True,stderr=subprocess.DEVNULL); PR.append(subprocess.Popen([sys.executable,H+'/lib_tserver.py',str(PORT+1),CACHE,TMP+'/c',TMP+'/k'])); wait(TB)
def wait(b):
    for _ in range(50):
        try: return get(b+'/__log')
        except Exception: time.sleep(.1)
def ctl(q): return get(BASE+'/__ctl?'+q)
def tctl(q): return get(TB+'/__ctl?'+q)
def bumped(src,a,b):
    d=TMP+'/new'; shutil.copytree(src,d)
    for r,_,fs in os.walk(d):
        for f in fs:
            if f.endswith(('.js','.css','.html','.json')):
                p=os.path.join(r,f); t=open(p,encoding='utf8').read()
                if a in t: open(p,'w',encoding='utf8').write(t.replace(a,b))
    return d
ARGS=['--host-resolver-rules=MAP tilawa.dev 127.0.0.1:%d,MAP *.mp3quran.net 127.0.0.1:%d'%(PORT+1,PORT+1),'--ignore-certificate-errors','--no-proxy-server','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']
INIT="localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_lt_ok','1');"
MODAL="()=>({s:(document.getElementById('qeS')||{}).textContent,b:(document.getElementById('qeGo')||{}).textContent,dis:(document.getElementById('qeGo')||{disabled:true}).disabled,ready:__QE.ready()})"
GO="()=>{var b=document.getElementById('qeGo');if(b&&!b.disabled)b.click()}"
async def page(b,extra=''):
    c=await b.new_context(viewport={'width':390,'height':844}); await c.add_init_script(INIT+extra); g=await c.new_page(); await g.goto(BASE+'/'); await g.wait_for_function('navigator.serviceWorker.controller',timeout=60000); await g.wait_for_timeout(800); return c,g
async def until(g,f,to=90):
    t=time.time()
    while time.time()-t<to:
        m=await g.evaluate(MODAL)
        if f(m): return m
        await g.wait_for_timeout(250)
    return m
def verdict(ok): print('REPRODUCED' if ok else 'NOT REPRODUCED')
