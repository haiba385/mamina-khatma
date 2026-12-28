"""V7 (independent): real tilawa engine, real Warsh audio through Chrome's fake microphone (real time, real getUserMedia path).
usage: v7.py <live|pray> <page> <startAyah s:a> <clip,clip,...>   clip = SSSAAA of everyayah warsh, or B = basmala file (001001), or P<n> = n s of silence"""
import sys,os,json,subprocess,time
from playwright.sync_api import sync_playwright
S='/tmp/claude-0/s/785542743540/scratchpad/audit'; C=S+'/cache'
mode,page,start,clips=sys.argv[1],int(sys.argv[2]),sys.argv[3],sys.argv[4].split(','); url=os.environ.get('URL','http://localhost:9236/')
W=S+'/verify/eng2/w/%d'%os.getpid(); os.makedirs(W); ins=[];T=[];t=2.0;lst=[]
subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i','anullsrc=r=16000:cl=mono','-t','2','-y',W+'/s0.wav'],check=True); lst.append(W+'/s0.wav')
for i,x in enumerate(clips+['P12']):
    f=W+'/c%d.wav'%i
    if x[0]=='P': subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i','anullsrc=r=16000:cl=mono','-t',x[1:],'-y',f],check=True)
    else: subprocess.run(['ffmpeg','-v','error','-i',C+'/warsh/%s.mp3'%('001001' if x=='B' else x),'-ac','1','-ar','16000','-y',f],check=True)
    d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout); T.append((x,round(t,1),round(t+d,1))); t+=d; lst.append(f)
open(W+'/l.txt','w').write(''.join("file '%s'\n"%f for f in lst)); subprocess.run(['ffmpeg','-v','error','-f','concat','-safe','0','-i',W+'/l.txt','-ar','48000','-y',W+'/mic.wav'],check=True)
HOOK="""(()=>{let v;window.__EV=[];Object.defineProperty(window,'__TILAWA',{configurable:true,get:()=>v,set:x=>{v=new Proxy(x,{get:(o,k)=>k!=='createTilawa'?o[k]:async(...a)=>{const T=await o.createTilawa(...a);const f=T.startFreeRecitation.bind(T);T.startFreeRecitation=(...b)=>{const s=f(...b);s.subscribe(e=>{if(e.type==='position'){const c=(e.observed||[])[0];__EV.push([Math.round(e.timeMs/100)/10,e.state,c?[c.word.surah,c.word.ayah,c.word.word].join(':'):'',c?[c.span.start.surah,c.span.start.ayah,c.span.start.word].join(':'):''])}});return s};return T}})}})})()"""
CT={'mjs':'text/javascript','wasm':'application/wasm','json':'application/json','onnx':'application/octet-stream'}
def rt(r):
    p=C+r.request.url.split('tilawa.dev')[1].split('?')[0]
    if os.path.isfile(p): r.fulfill(path=p,headers={'content-type':CT.get(p.rsplit('.',1)[1],'application/octet-stream'),'access-control-allow-origin':'*'})
    else: print('MISSING',p); r.abort()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture=%s/mic.wav%%noloop'%W,'--autoplay-policy=no-user-gesture-required'])
    c=b.new_context(viewport={'width':390,'height':844},locale='ar',service_workers='block',permissions=['microphone']); c.add_init_script(HOOK); c.route('**/tilawa.dev/**',rt)
    pg=c.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:150])); pg.goto(url+'data/meta.json')
    pg.evaluate("([p,k])=>{const d={mk_welcomed:'1',mk_lock_ask:'never',mk_lt_eng:'q',mk_lt_ok:'1',mk_qe_ok:'1',mk_view:'big',mk_rec:JSON.stringify({page:p,k:k,t:Date.now()}),cycle_start:'2026-12-01'};for(const x in d)localStorage.setItem(x,d[x])}",[page,start])
    if os.environ.get('LTMODE'): pg.evaluate("m=>localStorage.setItem('mk_lt_mode',m)",os.environ['LTMODE'])
    pg.goto(url); pg.wait_for_function("window.__MK&&window.__QE&&window.__LIVETS",timeout=60000); pg.wait_for_timeout(1200)
    pg.evaluate("__QE.load().then(()=>window.__RDY=1,e=>window.__RDY=String(e))"); pg.wait_for_function("window.__RDY",timeout=180000); assert pg.evaluate("__RDY")==1,pg.evaluate("__RDY")
    pg.evaluate("document.querySelector('#btnRead').click()"); pg.wait_for_selector('#rBody .aya[data-k="%s"]'%start,timeout=30000); pg.wait_for_timeout(1200)
    pg.evaluate("window.__AL=0;const o=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(!this.muted&&this.duration<0.7&&this.duration>0.5)__AL++;return o.call(this)};0")
    if mode=='live':
        pg.evaluate("document.querySelector('#rLive').click()"); pg.wait_for_timeout(300); pg.evaluate("[...document.querySelectorAll('#mBody button')].find(x=>/ابدأ/.test(x.textContent)).click()")
    else:
        pg.evaluate("window.__PRAY.sheet()"); pg.wait_for_selector('#prGo'); pg.evaluate("document.querySelector('#prGo').click()"); pg.wait_for_timeout(500); pg.evaluate("()=>{const o=document.querySelector('#prayOv');o.click();o.click()}")
    pg.wait_for_function("__LIVETS.isOn()",timeout=20000); t0=time.time(); l0=os.getloadavg()[0]; R=[]
    while time.time()-t0<T[-1][2]-3:
        x=pg.evaluate("()=>{const s=__LIVETS._state(),r=__LIVETS.ref(Math.max(0,s.q-1));return [s.on,s.q,r&&r.k,s.red,s.hint,s.grey,window.__AL,__EV.length?__EV[__EV.length-1]:null,(document.querySelector('#ltChip')||{}).textContent]}"); R.append([round(time.time()-t0,1)]+x)
        if not x[0]: break
        pg.wait_for_timeout(400)
    EV=pg.evaluate("__EV"); LG=pg.evaluate("__LIVETS.report()"); idx=pg.evaluate("()=>{const o={};for(let i=0;i<__LIVETS.count();i++){const k=__LIVETS.ref(i).k;o[k]=(o[k]||0)+1}return o}")
    b.close()
cross=[k for k in clips if k[0] not in 'BP']; print('##',mode,sys.argv[2:],'load %.1f-%.1f'%(l0,os.getloadavg()[0]),'err',er)
last=None
for x,a,z in T:
    r=[y for y in R if y[0]<=z+1.0]; r=r[-1] if r else None; e=[v for v in EV if v[0]<=z]
    # engine timeline ~ mic timeline (starts at mic open)
    print('  clip %-7s %5.1f-%5.1fs | app follows up to %s (q=%s) red=%s orange=%s alerts=%s | engine: %s'%(x,a,z,r and r[3],r and r[2],r and r[4],r and r[5],r and r[7],e[-1] if e else None))
print('  end on=',R[-1][1],'chip:',R[-1][9]); json.dump({'R':R,'EV':EV,'T':T,'log':LG},open(W+'/out.json','w'),ensure_ascii=False)
print('  out',W)
