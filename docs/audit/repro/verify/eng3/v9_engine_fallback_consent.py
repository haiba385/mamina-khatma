"""V9: real UI clicks, clean profile, iPhone identity, fake phone recogniser that only counts start(). Real qengine.js/engine.js; tilawa.dev = failing | never answering.
Prints the visible text before/after, mk_lt_eng / mk_lt_ok, recogniser starts, and the state after a reload. args: [url]"""
import asyncio,sys
from playwright.async_api import async_playwright
U=next((a for a in sys.argv[1:] if a.startswith('http')),'http://localhost:9236')
INIT="""window.__starts=0;window.SpeechRecognition=window.webkitSpeechRecognition=function(){var m=this;m.start=function(){window.__starts++;setTimeout(()=>m.onstart&&m.onstart({}),20)};m.stop=m.abort=function(){}};
localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');"""
IUA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
VIS="()=>{var m=document.getElementById('modal'),v=e=>e&&!e.hidden&&getComputedStyle(e).display!=='none'?e.innerText.replace(/\\s+/g,' ').trim():'';return {modal:v(m),chip:v(document.getElementById('ltChip')),dv:v(document.getElementById('dvChip')),toast:v(document.getElementById('toast')),eng:localStorage.getItem('mk_lt_eng'),ok:localStorage.getItem('mk_lt_ok'),starts:__starts,live:!!(window.__LIVETS&&__LIVETS.isOn())}}"""
async def st(g): return await g.evaluate(VIS)
def warn(t): return any(x in t for x in ('Apple','Google','يُرسَل'))
async def click(g,s): await g.evaluate("s=>document.querySelector(s).click()",s); await g.wait_for_timeout(500)
async def sheet(g,way):
    if way=='mushaf': await g.evaluate("__MK.openPage(3)"); await g.wait_for_timeout(1800); await click(g,'#rLive')
    if way=='dhikr': await click(g,'#tabbar [data-tab=tasbih]'); await click(g,'#tsbVoiceO')
    if way=='prayer': await g.evaluate("__MK.openPage(3)"); await g.wait_for_timeout(1800); await g.evaluate("document.getElementById('modal').hidden||__MK.closeModal();__PRAY.sheet()"); await g.wait_for_timeout(400)
GO=dict(mushaf='#rLtGo',dhikr='#dvGo',prayer='#prGo')
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for way,net in (('mushaf','fail'),('mushaf','hang'),('dhikr','fail'),('prayer','fail')):
      for rep in range(3):
        c=await b.new_context(viewport=dict(width=390,height=844),user_agent=IUA,service_workers='block'); g=await c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)))
        async def h(r):
            if r.request.url.startswith('https://tilawa.dev') and net=='hang': return
            await r.abort()
        await g.route(lambda u:not u.startswith(('http://localhost','data:','blob:')),h); await g.add_init_script(INIT); await g.goto(U+'/'); await g.wait_for_function("!!(window.__MK&&window.__LIVETS&&window.__PRAY)"); await g.wait_for_timeout(1200); await g.evaluate("document.getElementById('modal').hidden||__MK.closeModal()")
        await sheet(g,way); a=await st(g); await click(g,'[data-eng=q]'); a2=await st(g); await click(g,GO[way]); b1=await st(g)
        await click(g,'#qeGo'); await g.wait_for_timeout(9000); b2=await st(g)
        await click(g,'#qeNo'); await g.wait_for_timeout(800); d=await st(g)
        P=lambda x:'eng=%s ok=%s starts=%d'%(x['eng'],x['ok'],x['starts'])
        if rep==0: print('\n#',way,net,'\n 1 choice sheet:',a2['modal'][-520:],'\n 2 engine window:',b1['modal'],'\n 3 after download attempt (9 s):',b2['modal'],'\n 4 after press: modal=[%s] chip=[%s] dhikrchip=[%s] toast=[%s]'%(d['modal'],d['chip'],d['dv'],d['toast']))
        await g.reload(); await g.wait_for_function("!!(window.__MK&&window.__LIVETS&&window.__PRAY)"); await g.wait_for_timeout(1200); await g.evaluate("document.getElementById('modal').hidden||__MK.closeModal()"); await sheet(g,way); e=await st(g); await click(g,GO[way]); await g.wait_for_timeout(700); f=await st(g)
        print(way,net,'run',rep+1,'| Apple/Google told: sheet before choice',warn(a2['modal']),', engine window',warn(b1['modal']+b2['modal']),', after press',warn(d['modal']+d['chip']+d['dv']+d['toast']),'| chosen',P(a2),'| before press',P(b2),'| after press',P(d),'| after reload',P(e),'then start:',P(f),'engine window again',('qeNo' in f['modal'] or 'المحرّك القرآني' in f['modal'][:30]),er,flush=True); await c.close()
    await b.close()
asyncio.run(m())
