"""All 113 surah boundaries: last 3 ayat of surah s then first 4 ayat of s+1, synthetic evidence -> REAL tracker -> real qengine.js.
Counts how many words of the next surah reach the app. modes: plain (pause 1 s) | basmala (pause, basmala, pause)"""
from prayer_lib import *
BAS=''.join(HAF[0]['c'][:-1])+HAF[0]['wq']
JS="""async ([cells])=>{var n=0,tx=[],cur='',done=[];function mk(){r=new __QE.SR();r.onresult=function(e){cur=e.results[0][0].transcript;if(e.results[0].isFinal){done.push(cur);cur=''}};r.onend=mk;r.start()}var r;mk();await __run(200);for(var c of cells){await __run(320);__cell(c)}await __run(2500);if(cur)done.push(cur);__QE.close();return done.join(' ').split(' ')}"""
async def m():
  async with async_playwright() as p:
    b=await launch(p); g=await page(b,q=True); await g.evaluate("__QE.load().then(()=>1)")
    for mode in ('plain','basmala'):
      if mode=='basmala' : pass
      S=[];M=[]
      for s in range(1,114):
        A=[x for x in HAF if x['s']==s][-3:]; B=[x for x in HAF if x['s']==s+1][:4]
        f=lambda L:[(''.join(x['c'][:-1])+x['wq'],20) for x in L]
        S.append(f(A)+[(None,25)]+([(BAS,25)] if mode=='basmala' and s+1!=9 else [])+f(B)); M.append((s,sum(len(x['c']) for x in A),[_W[str(s+1)][q][2] for x in B for q in x['g'] if q is not None]))
      C=cells(S); deaf=[];ok=0
      for (s,na,wb),c in zip(M,C):
        w=await g.evaluate(JS,[c]); tail=w[-len(wb):]; got=sum(1 for x in wb if x in w[max(0,na-2):]); (deaf.append((s,s+1,'%d/%d'%(got,len(wb)))) if got<len(wb)*.5 else None); ok+=got>=len(wb)*.5
      print(mode,'boundaries followed',ok,'of 113; NOT followed',len(deaf),deaf[:40],g.errs)
    await b.close()
from replay import _W
if __name__=='__main__': asyncio.run(m())
