"""Microphone release on every exit path (fake recogniser and fake engine count opens/closes).  Prints LEAK when something stays open 7 s after leaving."""
from h import *
async def lives(g): return await g.evaluate("(()=>{var m=__M;return {sr_active:m.active,engine_open:m.open-m.close,prepared_unreleased:m.prep-m.rel-m.open,lt:__LIVETS.isOn(),pray:__PRAY.state().st,dv:__DV.isOn()}})()")
bad=[]
async def check(g,name):
    await tick(g,7000); await tick(g,300); s=await lives(g); leak=s['sr_active']>0 or s['engine_open']>0 or s['prepared_unreleased']>0
    if leak: bad.append(name)
    print(('LEAK ' if leak else 'ok   ')+name,s,g.errs,flush=True)
async def live(b,q): g=await page(b,q=q); (await g.evaluate("__QE.load().then(()=>1)") if q else 0); await openlive(g,50); return g
C="id=>document.getElementById(id).click()"
async def m():
  async with async_playwright() as p:
    b=await launch(p)
    for q in (False,True):
      e='engine' if q else 'phone service'
      g=await live(b,q); print('during',await lives(g)); await g.evaluate("document.getElementById('rLive').click()"); await check(g,e+': live tasmee, stop button'); await g.context.close()
      g=await live(b,q); await g.evaluate("(document.getElementById('rClose')||document.querySelector('#reader [data-close],#rBack,.r-close')).click()"); await tick(g,300); print('   reader hidden',await g.evaluate("document.getElementById('reader').hidden")); await check(g,e+': live tasmee, reader closed'); await g.context.close()
      if not q:
        for er in ('not-allowed','audio-capture','service-not-allowed','network'):
          g=await live(b,q); await g.evaluate("e=>__srend(e)",er); await tick(g,300)
          if er=='network':
              for _ in range(4): await g.evaluate("__srend('network')"); await tick(g,6000)
          await check(g,e+': error '+er); await g.context.close()
      # everything already revealed -> start refuses
      g=await page(b,q=q); (await g.evaluate("__QE.load().then(()=>1)") if q else 0); await openlive(g,604); await g.evaluate("document.getElementById('rLive').click()"); await tick(g,500); await g.evaluate("__MK.closeModal()"); await tick(g,6000)
      await g.evaluate("document.querySelectorAll('#rBody .mw,#rBody .aya.pa').forEach(e=>e.classList.add('rev'))"); a=await lives(g); await g.evaluate("document.getElementById('rLive').click()"); await tick(g,300); await g.evaluate("document.getElementById('rLtGo').click()"); await tick(g,900); print('   toast:',await g.evaluate("document.getElementById('toast').textContent")); await check(g,e+': nothing left to recite'); await g.context.close()
      # recite-an-ayah sheet closed
      g=await page(b,q=q); (await g.evaluate("__QE.load().then(()=>1)") if q else 0); await g.evaluate("__FIND.sheet()"); await tick(g,600); print('during',await lives(g)); await g.evaluate("__MK.closeModal()"); await check(g,e+': recite-an-ayah sheet closed'); await g.context.close()
      # dhikr : leave tab, hide page
      for how in ('tab','hidden'):
        g=await page(b,"localStorage.setItem('mk_lt_eng','%s');"%('q' if q else 'b'),q=q); (await g.evaluate("__QE.load().then(()=>1)") if q else 0); await g.evaluate("document.querySelector('#tabbar [data-tab=tasbih]').click()"); await tick(g,700); await g.evaluate(C,'tsbVoice'); await tick(g,600); print('during',await lives(g))
        if how=='tab': await g.evaluate("document.querySelector('#tabbar [data-tab=ward]').click()")
        else: await g.evaluate("Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});Object.defineProperty(document,'visibilityState',{get:()=>'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
        await check(g,e+': dhikr counting, '+how); await g.context.close()
      # live tasmee, page hidden (user leaves the app)
      g=await live(b,q); await g.evaluate("Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});Object.defineProperty(document,'visibilityState',{get:()=>'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('pagehide'))"); await check(g,e+': live tasmee, page hidden'); await g.context.close()
    await b.close()
  print('leaks:',bad)
if __name__=='__main__': asyncio.run(m())
