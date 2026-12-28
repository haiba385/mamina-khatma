"""Quran engine (new in 2.36.0): reading on from one surah into the next.
qengine.js onEv(): when the surah changes, `if (... c.span.start.surah !== s) a = g; ... if (g - a < 2) return;` can never pass while the engine's
candidate span still begins in the previous surah -> every later position is dropped.
REAL audio (everyayah warsh_ibrahim_aldosary) decoded by the real engine, replayed at true speed in the real app: 112 -> 113 -> 114, with/without basmala, short/long pause.
Expected: position reaches the end of 114. args: [url]"""
from replay import *
BS='warsh/001001'
def mk(bas,gap):
    L=[]
    for s,n in ((112,4),(113,5),(114,6)):
        if L: L.append(float(gap))
        if bas and L: L+=[BS]
        L+=R('warsh',s,1,n)
    return L
V={'nobasmala_pause1s':mk(0,1),'basmala_pause1s':mk(1,1),'basmala_pause3s':mk(1,3)}
async def m():
  r=run({'surah_'+k:join(v)[0] for k,v in V.items()}); bad=0
  async with async_playwright() as p:
    b=await launch(p)
    for k,v in V.items():
      for rep in range(3 if k=='basmala_pause1s' else 1):
        g=await openq(b,'112:1','easy'); q0=await g.evaluate("__LIVETS.pos()"); s=await g.evaluate(RJS,[r['surah_'+k]['cells'],3000]); e=await g.evaluate(FIDX,['114:6',2]); e2=await g.evaluate(FIDX,['112:4',4]); last=[x for c in r['surah_'+k]['cells'] for x in c['ev'] if x['type']=='position' and x['observed']][-1]['observed'][0]['word']
        deaf=s['q']<e-10; bad+=deaf
        print('%-20s run %d: words read %d, revealed %d, app stopped at %s | engine itself followed to %s | alarms %d orange %d'%(k,rep+1,e+1-q0,s['q']-q0,s['at'],list(last.values()),s['al'],len(s['orw'])),'DEAF' if deaf else 'ok',g.errs,flush=True); await g.context.close()
    await b.close()
  print('REPRODUCED' if bad else 'NOT REPRODUCED')
if __name__=='__main__': asyncio.run(m())
