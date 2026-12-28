"""Experiment #7: recite aloud, in prayer mode, every ayah whose sounds resemble a prayer word (found by scan_phrases_whole_quran.py).
Expected: the text stays visible (state read) for the whole recitation. args: how=amen|takbir gap=1|2 only=s:a,s:a"""
from prayer_lib import *
A=dict(a.split('=') for a in sys.argv[1:] if '=' in a and not a.startswith('http'))
L=[(9,72),(29,45),(40,10),(43,48),(2,143),(6,54),(6,61),(7,46),(13,24),(16,32),(17,68),(17,69),(28,55),(39,73),(55,35),(67,17),(7,68),(12,54),(26,107),(26,193),(27,39),(28,26),(44,18),(44,51),(81,21),(95,3)]
if 'only' in A: L=[tuple(map(int,x.split(':'))) for x in A['only'].split(',')]
async def m():
  how=A.get('how','amen'); gap=int(A.get('gap','1')); S=[]; meta=[]; bad=0
  for x in L:
    i=HI[x]; a=HAF[i-1] if HAF[i-1]['s']==x[0] else HAF[i]; e=HAF[min(i+1,len(HAF)-1)]; e=e if e['s']==x[0] else HAF[i]
    rd=ayat((a['s'],a['a']),(e['s'],e['a'])); n=sum(len(z['c']) for z in HAF[HI[(a['s'],a['a'])]:HI[(e['s'],e['a'])]+1])
    S.append([(P['takbir'],30)]+FAT+[(P['amin'],25)]+rd); meta.append((a,n,e))
  cs=cells(S,gap=gap)
  async with async_playwright() as p:
    b=await launch(p)
    for x,(a,n,e),c in zip(L,meta,cs):
        k=_key(a['s'],a['g'][0]); g=await openpray(b,k,how); q0=await g.evaluate("__LIVETS.pos()"); r=await g.evaluate(PJS,[c]); op=False; ex=[]
        for t,s,q in r['log']:
            if s.startswith('read/read/voice'): op=True
            elif op and not s.startswith('read'): ex.append('%.1fs %s q+%d'%(t/1000,s,q-q0))
        bad+=bool(ex); print('%s %d:%d %s words %d end at q+%d | %s | %s'%('*** LEFT READING' if ex else 'ok',x[0],x[1],how,n,r['pos']-q0,ex,r['ph']),g.errs,flush=True)
        if ex: print('     ',show(r))
        await g.context.close()
    await b.close()
  print('REPRODUCED: %d of %d ayat hide the text during recitation'%(bad,len(L)) if bad else 'NOT REPRODUCED (%d ayat)'%len(L))
from replay import _W
def _key(s,g): return _W[str(s)][g][0]
asyncio.run(m())
