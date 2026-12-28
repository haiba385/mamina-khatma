"""Prayer mode, REAL Warsh recitation of ayat that resemble the prayer words; the text must stay visible (st=read). Fatiha + (synthetic) amin, then real audio. Also reports phrase events."""
from prayer_lib import *
from audio import *
import replay
GR={'43:46-48 la hiya akbar':(['043047','043048','043049'],'43:46'),'9:72 ridwan Allahi akbar':(['009071','009072'],None),'29:45 dhikru Allahi akbar':(['029045'],None),'6:54 salamun alaykum':(['006054'],None),'13:24':(['013023','013024'],None),'39:73':(['039073'],None),'55:35 fala tantasiran':(['055034','055035','055036'],None),'2:143':(['002143'],None),'6:61':(['006061'],None),'67:15-17':(['067015','067016','067017'],None)}
async def m():
  r=run({'look_'+k.split(' ')[0].replace(':','_'):join(['warsh/'+x for x in v[0]]+[2.0])[0] for k,v in GR.items()}); bad=[]
  async with async_playwright() as p:
    b=await launch(p); pre=cells([[(P['takbir'],30)]+FAT+[(P['amin'],25)]])[0]
    for how in ('amen','takbir'):
      for k,(cl,_) in GR.items():
        f,_l=replay.span(cl); g=await openpray(b,f[0],how); a=await g.evaluate(PJS,[pre]); z=await g.evaluate(PJS,[r['look_'+k.split(' ')[0].replace(':','_')]['cells']])
        dark=[x for x in z['log'] if x[1].startswith('wait') or x[1].startswith('off')]
        if dark: bad.append((how,k))
        print(how,k,'start',f,'opened',a['st']['st'],'| LEFT READING at %.1fs, states: %s'%(dark[0][0]/1000,show(z)) if dark else '| stayed readable, end %s %s'%(z['at'],z['st']['mode']),'| phrases',z['ph'][-200:],g.errs,flush=True); await g.context.close()
    await b.close()
  print('REPRODUCED' if bad else 'NOT REPRODUCED',bad)
if __name__=='__main__': asyncio.run(m())
