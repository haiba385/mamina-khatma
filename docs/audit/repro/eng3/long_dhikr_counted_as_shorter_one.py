"""Voice counting with the Quran engine: a dhikr whose beginning is itself another dhikr of the list is never counted: the short one is counted instead and the tasbih switches to it.
Tasbih «سبحان الله وبحمده، سبحان الله العظيم»: say it 10 times. Expected: 10 on the same dhikr. Actual: switches to «سبحان الله» and counts 20.
Cause: dhikrvoice.js scan(): the current dhikr is long and not complete yet, so the other patterns are tried on the partial sound and win (the shorter one is a prefix), then its letters are cut away.
Clean context per run, 3 runs per pace; also every adhkar card (current + the next two open ones, as DVA.items does) through the real dhikrvoice.js."""
from prayer_lib import *
import dhikr_text_counts as DT
FULL=ph("suBHAnaLAhiwaBiHamdihsuBHAnaLAhilcaZIm")
SAY="""async([cs])=>{for(var c of cs){await __run(320);__cell(c)}await __run(2500);var d=[...document.querySelectorAll('[data-dh]')].map(x=>x.dataset.dh+'='+((x.querySelector('small')||{}).textContent||0)).filter(x=>!/=0$/.test(x));return [document.getElementById('tsbText').textContent,d.join(' ')]}"""
ADK="""async([cards,speed])=>{var DV=__DV,out=[];
 for(var k=0;k<cards.length;k++){var S=DV._t.letters(cards[k]),cur=k,log={};
  var cfg={items:()=>[cur,k+1,k+2].filter((v,i,a)=>v<cards.length&&a.indexOf(v)===i).map(j=>({key:'k'+j,text:cards[j]})),count:n=>{log[cur]=(log[cur]||0)+n},change:q=>{cur=+q.slice(1)},label:()=>'',state:()=>{}};
  __F.ev.length=0;DV.toggle(cfg);await __run(400);var f=(window.__fr=(window.__fr||0)+400),ph=[];
  for(var r=0;r<2;r++){for(var ch of S){ph.push({p:ch,start:f,end:f+speed-2});ph.push({p:'a',start:f+speed-2,end:f+speed});f+=speed}f+=30}
  var i=0;for(var e=window.__fr;e<f+40;e+=8){var P=[];while(i<ph.length&&ph[i].end<=e+8){P.push(ph[i]);i++}__cell({end:e+8,ph:P,ev:[]});await __run(320)}
  window.__fr=f+40;await __run(2500);DV.stop();await __run(6000);out.push([k,S.length,JSON.stringify(log)])}return out}"""
async def m():
  bad=0; import glob
  C={v:cells([[(FULL,pa)]*10+[(None,40)]],speed=sp,gap=1)[0] for v,sp,pa in (('slow',8,35),('normal',5,15),('fast',4,6))}
  async with async_playwright() as p:
    b=await launch(p)
    for v in ([] if 'only' in sys.argv else C):
      for rep in range(3):
        g=await DT.new(b,IUA,q=True); await g.evaluate("__QE.load().then(()=>1)"); await g.evaluate("document.querySelector('[data-dh=subhanbihamdih]').click()"); await tick(g,300); await g.evaluate("document.getElementById('tsbVoice').click()"); await tick(g,900)
        r=await g.evaluate(SAY,[C[v]]); x='subhanbihamdih=10' not in r[1]; bad+=x; print(v,'run',rep+1,'said the full formula 10 times -> now on «%s», counters: %s'%(r[0],r[1]),'BAD' if x else 'ok',g.errs,flush=True); await g.context.close()
    if 'cards' in sys.argv:
      D=json.load(open('/tmp/claude-0/s/785542743540/scratchpad/audit/src236/public/data/adhkar.json')); g=await page(b,q=True); await g.evaluate("__QE.load().then(()=>1)")
      for ch in [D['chapters'][26],D['chapters'][27],{'t':'jami','i':[D['chapters'][r[0]]['i'][r[1]] for r in D['jami']]}]:
        its=ch.get('i') or []; r=await g.evaluate(ADK,[[i['x'] for i in its],5]); w=[(a+1,n,l) for a,n,l in r if json.loads(l)!={str(a):2}]; print('adhkar',str(ch.get('t'))[:20],'cards',len(its),'each said twice; wrong:',w,flush=True)
    await b.close()
  print('REPRODUCED' if bad else 'NOT REPRODUCED',bad,'of 9')
if __name__=='__main__': asyncio.run(m())
