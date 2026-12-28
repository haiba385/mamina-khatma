"""Quran engine: when the microphone stops delivering audio (headset removed, call/OS interruption) the app says nothing.
Steps: engine chosen, start live tasmee, mic track ends. Expected: a message + reopening of the mic. Actual: "listening" stays, nothing is heard; stop+start within 5 s reuses the dead mic.
Needs S/cache (env MK_CACHE) with tilawa v6 files and warsh mp3, ffmpeg. env REPS.
Usage: python3 en1_mic_lost_quran_engine_silent.py [base_url]   (default http://localhost:9236). Emulation only (desktop Chromium), not a phone."""
import asyncio,sys,os,json,re
from playwright.async_api import async_playwright
CACHE=os.environ.get('MK_CACHE','/tmp/claude-0/s/785542743540/scratchpad/audit/cache')
SEED="if(!localStorage.getItem('mk_lock_ask')){localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_tip_inst','9e15');localStorage.setItem('mk_lt_ok','1');localStorage.setItem('mk_dv_ok','1');}"
# simulated visibility + wake lock that behaves as specified (auto-release when hidden)
VIS="""(()=>{var hid=false;Object.defineProperty(document,'hidden',{get:()=>hid});Object.defineProperty(document,'visibilityState',{get:()=>hid?'hidden':'visible'});
window.__wl=[];navigator.wakeLock||Object.defineProperty(navigator,'wakeLock',{value:{}});
Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:()=>{if(window.__wlDeny||hid)return Promise.reject(new DOMException('x','NotAllowedError'));var L=[],w={released:false,addEventListener:(t,f)=>L.push(f),release(){if(!w.released){w.released=true;L.forEach(f=>f());}return Promise.resolve()}};window.__wl.push(w);return Promise.resolve(w)}}});
window.__held=()=>window.__wl.filter(w=>!w.released).length;
window.__vis=h=>{hid=h;if(h)window.__wl.forEach(w=>w.release());document.dispatchEvent(new Event('visibilitychange'));};})();"""
SR="""window.__st=0;window.__ab=0;window.SpeechRecognition=window.webkitSpeechRecognition=function(){var me=this;me.res=[];this.start=function(){window.__st++;window.__sr=me;setTimeout(()=>{if(window.__err){me.onerror&&me.onerror({error:window.__err});me.onend&&me.onend();return}me.onstart&&me.onstart({type:'start'})},20)};this.abort=function(){window.__ab++}};
window.__say=function(t){var s=window.__sr,a=[{transcript:t,confidence:.9}];a.isFinal=true;s.res=s.res.concat([a]);s.onresult&&s.onresult({results:s.res,resultIndex:s.res.length-1})};window.__end=(e)=>{var s=window.__sr;if(e&&s.onerror)s.onerror({error:e});s.onend&&s.onend()};"""
NOSR="delete window.SpeechRecognition;delete window.webkitSpeechRecognition;"
MIC="""(()=>{window.__ctx=[];window.__str=[];var A=AudioContext;window.AudioContext=function(o){var c=new A(o);window.__ctx.push(c);return c};window.AudioContext.prototype=A.prototype;
var md=navigator.mediaDevices;if(md){var g=md.getUserMedia.bind(md);md.getUserMedia=c=>g(c).then(s=>{window.__str.push(s);return s})}})();"""
def launch(p,wav=None,extra=()):
    a=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']+list(extra)
    if wav: a.append('--use-file-for-fake-audio-capture=%s'%wav)
    return p.chromium.launch(executable_path='/usr/bin/google-chrome',args=a)
async def route(c):
    async def f(r):
        u=re.sub(r'[?#].*','',r.request.url)
        if 'tilawa.dev/v6/' in u: q=CACHE+'/v6/'+u.split('/v6/')[1]
        else: q=CACHE+'/warsh/'+u.split('/')[-1]
        if os.path.exists(q):
            ct={'mjs':'text/javascript','wasm':'application/wasm','json':'application/json','mp3':'audio/mpeg'}.get(q.split('.')[-1],'application/octet-stream')
            await r.fulfill(path=q,headers={'content-type':ct,'access-control-allow-origin':'*'})
        else: print('404',u); await r.fulfill(status=404)
    await c.route(re.compile(r'https://(upload.wikimedia|www.mp3quran|cdn.mp3quran|www.hisnmuslim|cdn.jsdelivr)'),lambda r: r.abort())
    await c.route(re.compile(r'https://(tilawa\.dev|everyayah\.com)/'),f)
async def page(b,url,w=390,h=844,init='',sw='block',**k):
    c=await b.new_context(viewport={'width':w,'height':h},service_workers=sw,has_touch=True,is_mobile=True,**k); await route(c); await c.add_init_script(SEED+init)
    g=await c.new_page(); g.errs=[]; g.on('pageerror',lambda e:g.errs.append(str(e))); await g.goto(url); await g.wait_for_timeout(1300); return g

B=(sys.argv[1:] or [os.environ.get('BASE','http://localhost:9236')])[0]; WAV='/tmp/mk_eng5_fatiha.wav'
async def alive(g,ms=22000):
    # hears = the position moves (audio loops, so words keep coming)
    q0=await g.evaluate("JSON.stringify([__LIVETS._state().q,__LIVETS.report().length])"); await g.wait_for_timeout(ms); q1=await g.evaluate("JSON.stringify([__LIVETS._state().q,__LIVETS.report().length])"); return q0!=q1
CHIP="()=>{var c=document.getElementById('ltChip');return (c&&!c.hidden?c.textContent:null)+' | on='+__LIVETS.isOn()}"
async def main():
  if not os.path.exists(WAV):
    import subprocess,tempfile
    l=tempfile.NamedTemporaryFile('w',suffix='.txt',delete=False); l.write(''.join("file '%s/warsh/00100%d.mp3'\n"%(CACHE,i) for i in range(1,8))); l.close()
    subprocess.check_call(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',l.name,'-ar','48000','-ac','1',WAV])
  bad=0; N=int(os.environ.get('REPS','3'))
  async with async_playwright() as p:
   for rep in range(N):
    b=await launch(p,WAV); g=await page(b,B+'/',init="localStorage.setItem('mk_lt_eng','q');"+MIC)
    await g.evaluate("__QE.load(()=>{}).then(()=>1)"); await g.evaluate("__HIFZ.openRange(2,1,2,20)"); await g.wait_for_timeout(3000)
    await g.evaluate("document.getElementById('hrEdge').click();document.getElementById('hdLt').click()"); a=await alive(g)
    # what a headset removal / OS interruption does to the capture chain
    await g.evaluate("__str.forEach(s=>s.getTracks().forEach(t=>{t.stop();t.dispatchEvent(new Event('ended'))}))"); await g.wait_for_timeout(4000)
    c=await alive(g); ui=await g.evaluate(CHIP); n0=await g.evaluate("__str.length")
    await g.evaluate("document.getElementById('hdLt').click()"); await g.wait_for_timeout(1500); await g.evaluate("document.getElementById('hdLt').click()"); await g.wait_for_timeout(1500)
    d=await alive(g); ui2=await g.evaluate(CHIP); n1=await g.evaluate("__str.length")
    await g.evaluate("document.getElementById('hdLt').click()"); await g.wait_for_timeout(7000); await g.evaluate("document.getElementById('hdLt').click()"); await g.wait_for_timeout(2500); e=await alive(g); n2=await g.evaluate("__str.length")
    ok=a and not c and 'on=true' in ui; bad+=ok
    print('rep',rep+1,'| hears before:',a,'| after mic lost hears:',c,'UI:',ui,'| stop+start at once: new mic opened:',n1>n0,'hears:',d,'UI:',ui2,'| stop, wait 7 s, start: new mic:',n2>n1,'hears:',e,g.errs,'load',os.getloadavg()[0],flush=True); await b.close()
  print('REPRODUCED %d/%d'%(bad,N) if bad else 'NOT REPRODUCED')
asyncio.run(main())
