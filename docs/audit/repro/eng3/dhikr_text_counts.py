"""Experiment #8, phone recogniser path. Each dhikr of the tasbih said K times: slow (one utterance each), fast (interims of 3), one breath (one long utterance), with talk between.
 iOS/desktop style: growing interim then final, same session. Android A: each utterance = drafts(conf 0)+settled final in ONE session; Android B: the session ends after each utterance."""
from h import *
K=10
D=dict(subhan='سبحان الله',hamd='الحمد لله',akbar='الله أكبر',tahlil='لا إله إلا الله',istighfar='أستغفر الله وأتوب إليه',subhanbihamdih='سبحان الله وبحمده سبحان الله العظيم',hawqala='لا حول ولا قوة إلا بالله',salat='اللهم صل وسلم على نبينا محمد')
TALK=['تعال يا محمد','اين المفتاح يا ولدي','والله ما ادري','ان شاء الله','الحمد لله على كل حال']
JS=r"""async ([t,K,sty,pat,talk])=>{var S=sty[0]==='a'?__and:__ios,w=t.split(' ');
 async function utt(ws,fin,ms){for(var i=1;i<=ws.length;i++){S(ws.slice(0,i).join(' '),false);await __run(ms)}S(ws.join(' '),true);await __run(200);if(sty==='andB')__srend();await __run(500)}
 var n0=+document.getElementById('tsbNum').textContent;
 if(pat==='slow')for(var i=0;i<K;i++)await utt(w,1,350);
 if(pat==='fast')for(var i=0;i<K/2;i++)await utt(w.concat(w),1,160);
 if(pat==='breath'){var a=[];for(var i=0;i<K;i++)a=a.concat(w);await utt(a,1,180)}
 if(pat==='talk')for(var i=0;i<K;i++){await utt(w,1,300);await utt(talk[i%talk.length].split(' '),1,300)}
 await __run(1500);return +document.getElementById('tsbNum').textContent-n0}"""
async def new(b,ua,q=False,extra=''):
    g=await page(b,"localStorage.setItem('mk_lt_eng','%s');"%('q' if q else 'b')+extra,ua=ua,q=q); await g.evaluate("document.querySelector('#tabbar [data-tab=tasbih]').click()"); await tick(g,800); return g
async def m():
  async with async_playwright() as p:
    b=await launch(p); keys=None; bad={}
    for sty in ('ios','andA','andB'):
      g=await new(b,AUA if sty[0]=='a' else IUA)
      if keys is None: keys=await g.evaluate("[...document.querySelectorAll('[data-dh]')].map(x=>x.dataset.dh+'='+x.textContent.trim())"); print(keys)
      for k in D:
        if not await g.evaluate("k=>!!document.querySelector('[data-dh='+k+']')",k): print('no',k); continue
        row=[]
        for pat in ('slow','fast','breath','talk'):
          await g.evaluate("k=>document.querySelector('[data-dh='+k+']').click()",k); await tick(g,300)
          await g.evaluate("__DV.isOn()||document.getElementById('tsbVoice').click()"); await tick(g,500)
          if not await g.evaluate("__DV.isOn()"): await g.evaluate("document.getElementById('modal').hidden||document.getElementById('dvGo')&&document.getElementById('dvGo').click()"); await tick(g,500)
          n=await g.evaluate(JS,[D[k],K,sty,pat,TALK]); cur=await g.evaluate("document.getElementById('tsbText').textContent"); row.append('%s %d%s'%(pat,n,'' if n==K else ' <<<'))
          if n!=K: bad[(sty,k,pat)]=n
          await g.evaluate("__DV.stop()"); await tick(g,200)
        print('%-5s %-15s said %d counted: %s'%(sty,k,K,' | '.join(row)),'now:',cur[:30],g.errs,flush=True)
      await g.context.close()
    await b.close()
  A=[x for x in bad if x[0]=='andA' and x[2]=='slow' and bad[x]<K/2]; print('REPRODUCED: Android, same session, slow dhikr is under-counted for %s'%[x[1] for x in A] if A else 'NOT REPRODUCED')
if __name__=='__main__': asyncio.run(m())
