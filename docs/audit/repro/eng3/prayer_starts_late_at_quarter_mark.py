"""Prayer mode (and live tasmee) started at an ayah that begins with the quarter mark «۞» starts N words LATE (or stops at once).
Cause: livetasmee.js:422-425: _li is set BEFORE tokens with empty letters («۞») are filtered out; the «۞» element is fromEl and keeps the stale index = real index + number of «۞» before it.
Steps: saved position on the ayah -> prayer mode -> takbir -> look where the first word of the ayah is. Expected: pointer on the first word, first word visible.
Deterministic (virtual clock, no audio timing). args: [url] ; REPS runs. Default 5 ayat x 3"""
from prayer_lib import *
async def m():
  bad=0; n=0
  async with async_playwright() as p:
    b=await launch(p)
    for k,pg in (('9:70',0),('7:68',0),('12:10',0),('5:69',0),('41:37',0),('9:71',0),('12:9',0)):
      for rep in range(3):
        from qdata import ROWS; PG[k]=[r[0] for r in ROWS if '%d:%d'%(r[1],r[2])==k][0]
        g=await openpray(b,k,'takbir',q=False,fat=20); await tick(g,600)
        z=await g.evaluate("k=>{var L=__LIVETS,f=-1,i;for(i=0;i<L.count();i++)if(L.ref(i).k===k){f=i;break}return [__PRAY.state().st,L.pos(),f]}",k)
        if z[0]=='off': print(k,'run',rep+1,'prayer mode closes at once:',await g.evaluate("document.getElementById('toast').textContent"),'-> BAD'); bad+=1;n+=1; await g.context.close(); continue
        await g.evaluate("__ios('الله اكبر',true)")
        await tick(g,6000)
        v=await g.evaluate("([f,q])=>{var b=document.getElementById('rBody').getBoundingClientRect(),L=__LIVETS,r=L.ref(f).el.getBoundingClientRect(),h=0,i;for(i=f;i<q;i++)if(L.ref(i).el.getBoundingClientRect().bottom<b.top+4)h++;return [__PRAY.state().st,Math.round(r.top-b.top),h]}",[z[2],z[1]])
        w=z[1]!=z[2]; bad+=w; n+=1
        print(k,'run',rep+1,'pointer late by',z[1]-z[2],'words | screen',v[0],'| first word of the ayah at y =',v[1],'px (negative = above the screen), words of it hidden above:',v[2],'-> BAD' if w else 'ok',g.errs,flush=True)
        if rep==0: await g.screenshot(path=HERE+'/../work/quarter_%s.png'%k.replace(':','_'))
        await g.context.close()
    await b.close()
  print('REPRODUCED' if bad else 'NOT REPRODUCED',bad,'of',n)
asyncio.run(m())
