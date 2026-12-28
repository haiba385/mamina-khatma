"""Browser without SpeechRecognition (engine supported, not yet chosen).
Steps: Mushaf tab > "اتلُ آية ليُنتقل إليها"; then reader > mic > ابدأ. Expected: engine download offered (as hifz tasmee, prayer and dhikr do).
Actual: ayah-find stuck forever on "يشغّل الميكروفون…" with a TypeError; mushaf tasmee says service unavailable although the engine is displayed as selected.
Usage: python3 en2_no_speech_api_voice_features_dead.py [base_url]   (default http://localhost:9236). Emulation only (desktop Chromium), not a phone."""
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

B=(sys.argv[1:] or [os.environ.get('BASE','http://localhost:9236')])[0]
async def main():
  bad=0
  async with async_playwright() as p:
   b=await launch(p)
   for rep in range(3):
    g=await page(b,B+'/',360,740,init=NOSR)
    await g.locator('[data-tab=mushaf]').tap(); await g.wait_for_timeout(700)
    x=g.locator('[data-recfind]').first
    if not await x.count(): print('no such feature in this version'); break
    await x.tap(); await g.wait_for_timeout(8000)
    s=await g.evaluate("({st:(document.getElementById('afSt')||{}).textContent,sel:[...document.querySelectorAll('#mBody [data-eng].on')].map(b=>b.textContent).join()})"); e1=list(g.errs)
    await g.evaluate("__MK.closeModal()"); await g.locator('[data-tab=ward]').tap(); await g.locator('#btnRead').tap(); await g.wait_for_selector('#rBody .aya'); await g.wait_for_timeout(900)
    await g.locator('#rEdge').tap(); await g.wait_for_timeout(300); await g.locator('#rLive').tap(); await g.wait_for_timeout(300)
    sel=await g.evaluate("[...document.querySelectorAll('#mBody [data-eng].on')].map(b=>b.textContent).join()"); await g.locator('#rLtGo').tap(); await g.wait_for_timeout(1200)
    m=await g.evaluate("document.getElementById('mBody').innerText.replace(/\\s+/g,' ').slice(0,90)")
    ok=bool(e1) and 'يشغّل' in (s['st'] or ''); bad+=ok
    print('rep',rep+1,'| ayah-find after 8 s:',s,e1,'| mushaf tasmee: engine shown selected:',sel,'-> after start:',m); await g.context.close()
   await b.close()
  print('REPRODUCED %d/3'%bad if bad else 'NOT REPRODUCED')
asyncio.run(main())
