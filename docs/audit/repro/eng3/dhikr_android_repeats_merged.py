"""Android phone service: the same dhikr (3 words or more) said 10 times in one recognition session, where the first draft of each utterance already holds the
whole dhikr (short phrase, usual with fast speech).  livetasmee.js fold(): a result identical to the previous settled one replaces it -> the repetitions vanish.
Expected: 10 counted. (emulation of Chrome Android results; not a real phone)"""
from dhikr_text_counts import *
async def m3():
  bad=0
  async with async_playwright() as p:
    b=await launch(p)
    for rep in range(3):
      g=await new(b,AUA)
      for k in ('subhan','tahlil','istighfar','hawqala'):
        await g.evaluate("k=>document.querySelector('[data-dh='+k+']').click()",k); await tick(g,200); await g.evaluate("document.getElementById('tsbVoice').click()"); await tick(g,500)
        n=await g.evaluate("async([t])=>{var a=+document.getElementById('tsbNum').textContent;for(var i=0;i<10;i++){__and(t,false);await __run(300);__and(t,true);await __run(1100)}return +document.getElementById('tsbNum').textContent-a}",[D[k]]); await g.evaluate("__DV.stop()"); bad+=n<8; print('run',rep+1,k,'said 10 counted',n,g.errs)
      await g.context.close()
    await b.close()
  print('REPRODUCED' if bad else 'NOT REPRODUCED')
asyncio.run(m3())
