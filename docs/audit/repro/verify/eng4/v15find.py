# V15: no SpeechRecognition in the browser, engine supported, never chosen. Three doors: find a verse, live tasmee in the mushaf, dhikr, prayer. 2.36 then 2.31.
import sys,asyncio
sys.path.insert(0,'/tmp/claude-0/s/785542743540/scratchpad/audit/eng4'); from common import *
NO="(function(){['SpeechRecognition','webkitSpeechRecognition'].forEach(k=>{try{delete window[k]}catch(e){}window[k]=undefined})})();"
SEE="()=>({modal:document.getElementById('modal').hidden?null:document.getElementById('modal').textContent.replace(/\\s+/g,' ').trim().slice(0,150),afSt:(document.getElementById('afSt')||{}).textContent,seg:[...document.querySelectorAll('#modal [data-eng]')].map(b=>b.textContent+(b.classList.contains('on')?' [selected]':'')+(b.disabled?' [disabled]':'')),useQ:!!document.getElementById('ltUseQ'),qeGo:(document.getElementById('qeGo')||{}).textContent,dv:(document.getElementById('dvChip')||{}).textContent,ov:document.getElementById('prayOv')?!document.getElementById('prayOv').hidden:null,eng:localStorage.getItem('mk_lt_eng')})"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CH,args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
    for port in ('9236','9231'):
     for rep in (1,2,3):
      for door in ('find',):
        c=await b.new_context(viewport={'width':390,'height':844}); await c.add_init_script(ST+NO); g=await c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)[:100])); await g.goto('http://localhost:%s/'%port); await g.wait_for_timeout(3000)
        ck=lambda q:g.evaluate("s=>{var e=document.querySelector(s);if(!e)return 0;e.click();return 1}",q); w=g.wait_for_timeout
        async def show(t): print(port,rep,door,'|',t,'|',await g.evaluate(SEE),'| errors',er,flush=True)
        if door=='find':
          await ck('#tabbar [data-tab=mushaf]'); await w(1200)
          if not await ck('[data-recfind]'): print(port,rep,'find: feature absent'); await c.close(); continue
          await w(60000 if rep==1 else 6000); await show('opened, waited'); await ck('#modal [data-eng=q]'); await w(800); await show('pressed the already selected engine button'); await c.close(); continue
        if door=='live':
          await g.evaluate("()=>__MK.openPage(3)"); await w(1500); await ck('#rLive'); await w(500); await show('sheet'); await ck('#rLtGo'); await w(1500); await show('pressed start'); 
          if await ck('#ltUseQ'): await w(500); await show('pressed "use the engine"')
        if door=='pray': await ck('#btnPray'); await w(2500); await show('sheet'); await ck('#prGo'); await w(1500); await show('pressed start')
        if door=='dhikr': await ck('#tabbar [data-tab=tasbih]'); await w(500); await ck('#tsbVoice'); await w(1500); await show('pressed')
        await c.close()
    await b.close()
asyncio.run(main())
