"""WebKitGTK 2.52 only (NOT iOS): loading the Quran engine makes the WebKit web process grow without limit (script stops at 4 GB; message says 6). With JSC_useOMGJIT=0 it loads in ~10 s at ~0.55 GB.
Prerequisites: webkit2gtk-driver, Xvfb, and a copy of dist served on :9351 with tilawa.dev/v6 replaced by local files (eng5/work/wkdist, eng5/work/srv.py: python3 srv.py wkdist 9351)."""
# minimal W3C WebDriver client for WebKitGTK
import json,urllib.request,subprocess,os,time,base64
class WK:
    def __init__(s,port=9350,disp=':95',w=390,h=844):
        s.x=subprocess.Popen(['Xvfb',disp,'-screen','0','1400x1300x24'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
        env=dict(os.environ,DISPLAY=disp,WEBKIT_DISABLE_COMPOSITING_MODE='1',WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS='1',LIBGL_ALWAYS_SOFTWARE='1')
        for k in list(env):
            if k.lower().endswith('_proxy'): env.pop(k)
        s.d=subprocess.Popen(['WebKitWebDriver','--port=%d'%port],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
        s.b='http://127.0.0.1:%d'%port; s.op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
        r=s.r('POST','/session',{'capabilities':{'alwaysMatch':{'webkitgtk:browserOptions':{'binary':'/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser','args':['--automation']}}}})
        s.caps=r['capabilities']; s.s='/session/'+r['sessionId']; s.rect(w,h)
    def r(s,m,p,b=None):
        q=urllib.request.Request(s.b+p,method=m,data=json.dumps(b if b is not None else {}).encode() if m=='POST' else None,headers={'Content-Type':'application/json'})
        try: return json.load(s.op.open(q,timeout=900))['value']
        except urllib.error.HTTPError as e: raise RuntimeError(e.read().decode()[:400])
    def rect(s,w,h): return s.r('POST',s.s+'/window/rect',{'x':0,'y':0,'width':w,'height':h})
    def go(s,u): s.r('POST',s.s+'/url',{'url':u})
    def js(s,c,*a): return s.r('POST',s.s+'/execute/sync',{'script':c,'args':list(a)})
    def shot(s,f): open(f,'wb').write(base64.b64decode(s.r('GET',s.s+'/screenshot')))
    def quit(s):
        try: s.r('DELETE',s.s)
        except Exception as e: print('quit',e)
        s.d.terminate(); s.x.terminate()
# WebKitGTK: where does the engine load get stuck? A: compile+instantiate ORT wasm only. B: full load with RSS/time trace. Stops at 6 GB.
import time,os,subprocess,sys
def rss(): return int(float(subprocess.run("ps -eo rss,args | grep '[W]ebKitWebProcess' | awk '{s+=$1} END {print s/1024}'",shell=True,capture_output=True,text=True).stdout.strip() or 0))
LIM=4000
def run(name,code,lim):
    k=WK(); 
    try:
        k.go('http://localhost:9351/'); time.sleep(4); print(name,'baseline MB',rss(),flush=True)
        k.js("window.__r='';window.__s='';setTimeout(()=>{(async()=>{"+code+"})().then(r=>__r='ok '+(r||''),e=>__r='ERR '+e)},300)"); t=time.time(); tr=[]; ok=''
        import threading
        res=[]; ph=[]
        def w():
            try:
                while not res:
                    r,q=k.js("return [__r,__s]")
                    if not ph or ph[-1][1]!=q: ph.append((round(time.time()-t),q))
                    if r: res.append(r)
                    time.sleep(1)
            except Exception as e: res.append('EXC '+str(e)[:100])
        threading.Thread(target=w,daemon=True).start()
        while time.time()-t<lim and not res:
            m=rss(); tr.append('%d:%d'%(time.time()-t,m))
            if m>LIM: res.append('STOPPED at memory limit'); break
            time.sleep(5)
        print(name,'result',res,'phases',ph[-6:],round(time.time()-t,1),'s | s:MB',' '.join(tr),'| end MB',rss(),'load',os.getloadavg()[0],flush=True)
    finally:
        k.d.terminate(); k.x.terminate(); os.system("sleep 2")
        for p in subprocess.run(['ps','-eo','pid,args'],capture_output=True,text=True).stdout.splitlines():
            if 'webkit2gtk-4.1' in p: os.kill(int(p.split()[0]),9)

L="await __QE.load(p=>{__s=JSON.stringify(p).slice(0,90)})"
for opt in ({},{'JSC_useOMGJIT':'0'},{'JSC_useBBQJIT':'0','JSC_useOMGJIT':'0'},{'JSC_useWasmFastMemory':'0'}):
    for v in ('JSC_useOMGJIT','JSC_useBBQJIT','JSC_useWasmFastMemory'): os.environ.pop(v,None)
    os.environ.update(opt); print('OPTIONS',opt,flush=True)
    try: run('load',L,150)
    except Exception as e: print('EXC',str(e)[:200],flush=True)
