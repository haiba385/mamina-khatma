"""Harness: fake SpeechRecognition (ios / android), fake window.__TILAWA fed with pre-computed cells, virtual clock driven inside the page."""
import sys,os,json,asyncio
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
BASE=next((a for a in sys.argv[1:] if a.startswith('http')),os.environ.get('BASE','http://localhost:9236'))
AUA='Mozilla/5.0 (Linux; Android 14; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'
IUA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
INIT=r"""(function(){
var L=localStorage;L.setItem('mk_lock_ask','never');L.setItem('mk_welcomed','1');L.setItem('mk_lt_ok','1');L.setItem('mk_dv_ok','1');
var M=window.__M={open:0,close:0,prep:0,rel:0,starts:0,aborts:0,active:0,err:[]};
window.SpeechRecognition=window.webkitSpeechRecognition=function(){var me=this;
 this.start=function(){M.starts++;M.active++;me._a=1;window.__sr=me;me.res=[];setTimeout(function(){if(!me._a)return;var e=M.err.shift();if(e){me._a=0;M.active--;me.onerror&&me.onerror({error:e});me.onend&&me.onend();return}me.onstart&&me.onstart({type:'start'})},20)};
 this.abort=this.stop=function(){if(me._a){me._a=0;M.active--}M.aborts++}};
/* ios : one growing interim result, then final.  android : each draft is a new "final" result with confidence 0, then a settled one */
window.__ios=function(t,fin){var s=window.__sr;if(!s||!s._a||!s.onresult)return;var a=[{transcript:t,confidence:fin?.9:.5}];a.isFinal=!!fin;var r=s.res.slice();r.push(a);if(fin)s.res.push(a);s.onresult({results:r,resultIndex:r.length-1})};
window.__and=function(t,fin){var s=window.__sr;if(!s||!s._a||!s.onresult)return;var a=[{transcript:t,confidence:fin?.9:0}];a.isFinal=true;s.res.push(a);s.onresult({results:s.res.slice(),resultIndex:s.res.length-1})};
window.__srend=function(err){var s=window.__sr;if(!s||!s._a)return;s._a=0;M.active--;if(err&&s.onerror)s.onerror({error:err});if(s.onend)s.onend()};
window.__F={ev:[],subs:[],startFreeRecitation:function(){var F=window.__F;F.subs=[];F.ev=[];return {subscribe:function(f){F.subs.push(f)},evidence:function(){return F.ev},dispose:function(){},now:function(){return 0}}},
 listen:function(s,o){M.open++;return Promise.resolve({stop:function(){M.close++;return Promise.resolve()}})}};
if(window.__useQ){window.__TILAWA={createTilawa:function(){return Promise.resolve(window.__F)},prepareMicrophone:function(){M.prep++;return {release:function(){M.rel++}}}};L.setItem('mk_lt_eng','q');L.setItem('mk_qe_ok','1')}
window.__cell=function(c){var F=window.__F;F.ev.push({phonemes:c.ph.map(function(x){return Object.assign({},x)}),posteriors:{startFrame:c.end-8,nFrames:8}});c.ev.forEach(function(e){F.subs.forEach(function(f){f(e)})})};
window.__run=async function(ms){await window.__pwClock.controller.runFor(ms)};
window.__st=function(){var s=__LIVETS._state(),i=__LIVETS.pos(),r=__LIVETS.ref(Math.max(0,i-1));return {on:s.on,q:s.q,n:s.n,red:s.red,grey:s.grey,hint:s.hint,at:r?r.k:'',w:r?r.w:''}};
window.__al=0;document.addEventListener('DOMContentLoaded',function(){new MutationObserver(function(ms){ms.forEach(function(m){if(m.target.id==='ltFlash'&&m.target.classList.contains('go')&&!/\bgo\b/.test(m.oldValue||''))window.__al++})}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class'],attributeOldValue:true})});
})();"""
async def launch(p,**k): return await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'],**k)
async def page(b,extra='',q=False,ua=IUA,clock=True,base=None,url='/'):
    c=await b.new_context(viewport={'width':390,'height':844},user_agent=ua,service_workers='block')
    await c.add_init_script(('window.__useQ=1;' if q else '')+extra+INIT)
    g=await c.new_page(); g.errs=[]; g.on('pageerror',lambda e:g.errs.append(str(e)))
    await g.route(lambda u: not u.startswith(('http://localhost','data:','blob:')), lambda r:r.abort())
    if clock: await g.clock.install()
    await g.goto((base or BASE)+url)
    for _ in range(60):
        await tick(g,100,clock)
        if await g.evaluate("!!(window.__MK&&window.__LIVETS&&window.__PRAY)"): break
    await tick(g,1500,clock)
    return g
async def tick(g,ms,clock=True):
    if clock: await g.clock.run_for(ms); await g.wait_for_timeout(5)
    else: await g.wait_for_timeout(ms)
async def openlive(g,page):
    await g.evaluate("p=>__MK.openPage(p)",page)
    for _ in range(40):
        await tick(g,150); await g.wait_for_timeout(20)
        if await g.evaluate("!!document.querySelector('#rBody .aya[data-k]')"): break
    await tick(g,1200)
    await g.evaluate("document.getElementById('rLive').click()"); await tick(g,300)
    await g.evaluate("document.getElementById('rLtGo').click()"); await tick(g,900); await g.wait_for_timeout(30); await tick(g,300)
