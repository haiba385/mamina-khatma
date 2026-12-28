"""Experiment #8 on the Quran-engine path (phonemes). (a) synthetic phonemes -> real tracker/evidence format -> real dhikrvoice.js; (b) REAL voice: the formula cut from Warsh recitations
(الحمد لله 1:2, سبحان الله 37:159, الله أكبر 29:45, لا إله إلا الله 47:19), repeated 10 times. Expected 10. Also ordinary recitation (negative control)."""
from prayer_lib import *
from audio import *
import dhikr_text_counts as DT
PH=dict(subhan="suBHAnaLAh",hamd="'alHamdulilAh",akbar="'aLAhu'akBar",tahlil="lA'ilAha'ilaLAh",istighfar="'astagfiruLAhawa'atUbu'ilayh",hawqala="lAHawlawalAquwata'ilABilAh",subhanbihamdih="suBHAnaLAhiwaBiHamdihsuBHAnaLAhilcaZIm")
V={'slow':(8,1,35),'fast':(4,1,6),'breath':(5,1,1)}
CUT=dict(hamd=('warsh/001002',1,2),subhan=('warsh/037159',1,2),akbar=('warsh/029045',None,'akbar'),tahlil=('warsh/047019',None,'tahlil'))
JS="""async([cs])=>{var n0=+document.getElementById('tsbNum').textContent;for(var c of cs){await __run(320);__cell(c)}await __run(2500);return +document.getElementById('tsbNum').textContent-n0}"""
def find(ref,f,occ=0):
    from qdata import nz as _n
    return None
async def m():
  C={}
  for k,s in PH.items():
    for v,(sp,gp,pa) in V.items(): C[k,'syn '+v]=cells([[(ph(s),pa)]*10+[(None,40)]],speed=sp,gap=gp)[0]
  talk=[(''.join(x['c'][:-1])+x['wq'],20) for x in HAF[HI[(67,1)]:HI[(67,8)]+1]]
  for k in ('subhan','akbar','tahlil','hamd'): C[k,'recitation 67:1-8 (expect 0)']=cells([talk])[0]
  one=run({'one_'+c.replace('/','_'):pcm(c) for c in set(x[0] for x in CUT.values())}); wv={}
  for k,(c,a,b) in CUT.items():
    s_,a_=int(c[-6:-3]),int(c[-3:]); W=wtimes(one['one_'+c.replace('/','_')]['cells'],s_,a_); w=HF[(s_,a_)]['w'] if 'w' in HF[(s_,a_)] else HF[(s_,a_)]['c']
    if a is None:
      n=len(HF[(s_,a_)]['c']); L=[''.join(HF[(s_,a_)]['c'][i]) for i in range(n)]
      if b=='akbar': i=[j for j in range(1,n) if 'كب' in L[j]][0]; a,b=i,i+1
      else: i=[j for j in range(n-3) if L[j]=='لā' and L[j+1].startswith('ءiل') and L[j+2].startswith('ءiل')][0]; a,b=i+1,i+4
    x=pcm(c); cut=x[int(max(W[a][0]-60,0)*16):int((W[b][1]+80)*16)]; wv[k]=cut; print('cut',k,c,'words',a,b,'%.1f s'%(len(cut)/16000))
  J={}
  for k,cut in wv.items():
    for v,g in (('slow',1.2),('fast',.25)): J['dh_%s_%s'%(k,v)]=join(sum([[cut,g] for _ in range(10)],[1.0])+[2.0],gap=0)[0]
  r=run(J)
  for n,z in r.items(): _,k,v=n.split('_'); C[k,'REAL VOICE '+v]=z['cells']
  async with async_playwright() as p:
    b=await launch(p); g=await DT.new(b,IUA,q=True); await g.evaluate("__QE.load().then(()=>1)")
    for (k,v),cs in C.items():
      out=[]
      for rep in range(3):
        await g.evaluate("k=>document.querySelector('[data-dh='+k+']').click()",k); await tick(g,300); await g.evaluate("__DV.isOn()||document.getElementById('tsbVoice').click()"); await tick(g,700)
        await g.evaluate("document.getElementById('modal').hidden||document.getElementById('dvGo')&&document.getElementById('dvGo').click()"); await tick(g,700)
        on=await g.evaluate("__DV.isOn()"); out.append(await g.evaluate(JS,[cs]) if on else 'off'); now=await g.evaluate("document.getElementById('tsbText').textContent"); await g.evaluate("__DV.stop()"); await tick(g,300)
      print('%-15s %-32s counted %s  now: %s'%(k,v,out,now[:25]),g.errs,flush=True)
    await b.close()
if __name__=='__main__': asyncio.run(m())
