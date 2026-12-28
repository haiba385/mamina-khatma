# V16: Back from each depth: does it leave the app? what is lost afterwards? page history = blank page, then the app. After Back, the app is opened again as a new page load (worst case: the system has closed it).
import sys,json,asyncio; sys.path.insert(0,'/tmp/claude-0/s/785542743540/scratchpad/audit/eng4'); from common import *
KEYS="()=>({rec:localStorage.getItem('mk_rec'),last:localStorage.getItem('mk_last'),tsb:localStorage.getItem('mk_tasbih'),done:localStorage.getItem('completed_pages'),notes:Object.keys(localStorage).length})"
UI="()=>({hist:history.length,reader:!document.getElementById('reader').hidden,modal:!document.getElementById('modal').hidden,page:document.getElementById('rPage').textContent,live:window.__LIVETS&&__LIVETS.isOn(),pos:window.__LIVETS&&__LIVETS.pos(),pray:window.__PRAY?__PRAY.state().st:null,tsb:(document.getElementById('tsbTap')||{}).textContent})"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CH)
    for port in ('9236','9231'):
      for rep in (1,2,3):
        for depth in ('reader','modal','live','prayer','dhikr'):
          c=await b.new_context(viewport={'width':390,'height':844}); await c.add_init_script("if(location.protocol!='about:'){"+ST+SR+"}"); g=await c.new_page(); await g.goto('about:blank'); await g.goto('http://localhost:%s/'%port); w=g.wait_for_timeout; await w(2500); ck=lambda q:g.evaluate("s=>{var e=document.querySelector(s);if(!e)return 0;e.click();return 1}",q)
          say=lambda n:g.evaluate("""n=>{var L=__LIVETS,q=L.pos(),t=[];for(var i=0;i<n;i++){var r=L.ref(q+i);r&&t.push(r.w)}__say(t.join(' '),true)}""",n)
          if depth=='reader': await g.evaluate("()=>__MK.openPage(3)"); await w(1500); await g.evaluate("()=>{var b=document.getElementById('rBody');b.scrollTop+=900}"); await w(100)
          if depth=='modal': await g.evaluate("()=>__MK.showSettings()"); await w(500)
          if depth=='live':
            await g.evaluate("()=>__MK.openPage(3)"); await w(1500); await ck('#rLive'); await w(400); await ck('#rLtGo'); await w(1200); await say(12); await w(800)
          if depth=='prayer':
            await g.evaluate("()=>{localStorage.setItem('mk_rec',JSON.stringify({page:3,k:'2:6',t:1}))}"); await g.reload(); await w(2500); await ck('#btnPray'); await w(2500); await ck('#prGo'); await w(1200); await g.evaluate("()=>__say('آمين',true)"); await w(1000); await g.evaluate("()=>__end()"); await w(500); await say(14); await w(1000)
          if depth=='dhikr':
            await ck('#tabbar [data-tab=tasbih]'); await w(500)
            for i in range(7): await ck('#tsbTap'); await w(150)
          u=await g.evaluate(UI); k=await g.evaluate(KEYS)
          try: await g.go_back(timeout=5000)
          except Exception as e: print('   back:',str(e)[:80])
          await w(500); left=g.url; await g.goto('http://localhost:%s/'%port); await w(2500)
          print(port,rep,depth,'| before',u,k,'| Back leads to',left,'| reopened',await g.evaluate(UI),await g.evaluate(KEYS),flush=True); await c.close()
    await b.close()
asyncio.run(main())
