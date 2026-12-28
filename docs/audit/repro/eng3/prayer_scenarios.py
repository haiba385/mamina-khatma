"""Experiment #7: complete prayers through the real tracker (synthetic phonemes) and the real app. Each scenario gives, per rak'a, the word really reached and the word saved.
args: how=amen|takbir gap=1|2 names..."""
from prayer_lib import *
A=dict(a.split('=') for a in sys.argv[1:] if '=' in a and not a.startswith('http')); names=[a for a in sys.argv[1:] if '=' not in a and not a.startswith('http')]; GAP=int(A.get('gap','1'))
T=(P['takbir'],15); 
def suj(miss=None):
    L=[(P['takbir'],12),(P['sujud'],10),(P['sujud'],10),(P['sujud'],25),(P['takbir'],12),(P['rabbighfir'],25),(P['takbir'],12),(P['sujud'],10),(P['sujud'],25)]
    if miss is not None: L[miss]=(None,12)
    return L
RUK=[T,(P['ruku'],10),(P['ruku'],10),(P['ruku'],25),(P['tasmi'],8),(P['tahmid'],25)]
def silent(sec): return [(None,int(sec*25))]
def rak(first,read,aloud=True,amin=True,miss=None):
    s=[('MARK open',0),(P['takbir'],30)] 
    s+= (FAT+([(P['amin'],25)] if amin else [(None,25)])) if aloud else silent(18)
    return s+(read if aloud else silent(40))+RUK+suj(miss)
TASH=[(P['takbir'],15),(P['tash'],30)]; END=TASH+[(P['salamR'],80)]
def ay(s,a,b): return ayat((s,a),(s,b))
SC={
 'two_aloud':('67:1',2,rak(1,ay(67,1,3))+rak(0,ay(67,4,6))+END),
 'four_aloud':('36:1',4,rak(1,ay(36,2,6))+rak(0,ay(36,7,9))+TASH+rak(0,ay(36,10,11))+rak(0,ay(36,12,13))+END),
 'two_silent':('67:1',2,rak(1,None,False)+rak(0,None,False)+END),
 'four_silent':('67:1',4,rak(1,None,False)+rak(0,None,False)+TASH+rak(0,None,False)+rak(0,None,False)+END),
 'next_surah_no_basmala':('93:1',2,rak(1,ayat((93,1),(94,8)))+rak(0,ayat((95,1),(96,5)))+END),
 'sajda_in_reading':('32:12',2,[(P['takbir'],30)]+FAT+[(P['amin'],25)]+ay(32,13,15)+[(P['takbir'],12),(P['sujud'],10),(P['sujud'],25),(P['takbir'],25)]+ay(32,16,17)+RUK+suj()+rak(0,ay(32,18,20))+END),
 'missed_sujud_takbir':('67:1',2,rak(1,ay(67,1,3),miss=4)+rak(0,ay(67,4,6))+END),
 'missed_ruku_takbir':('67:1',2,[(P['takbir'],30)]+FAT+[(P['amin'],25)]+ay(67,1,3)+[(None,15)]+RUK[1:]+suj()+rak(0,ay(67,4,6))+END),
}
async def m():
  sel=names or list(SC); cs=dict(zip(sel,cells([[x for x in SC[n][2] if not str(x[0]).startswith('MARK')] for n in sel],gap=GAP)))
  async with async_playwright() as p:
    b=await launch(p)
    for how in ([A['how']] if 'how' in A else ['amen','takbir']):
      for n in sel:
        if 'silent' in n and how=='amen': continue
        key,rk,_=SC[n]; g=await openpray(b,key,how,rk=rk); q0=await g.evaluate("__LIVETS.pos()"); r=await g.evaluate(PJS,[cs[n]]); print('==',how,n,'q0',q0); print('  ',show(r)); print('   end at',r['at'],'rakas counted',r['st']['rak'],'prayers',r['st']['pn'],'|',r['ph'],g.errs,flush=True); await g.context.close()
    await b.close()
asyncio.run(m())
