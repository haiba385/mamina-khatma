"""Live tasmee + Quran engine, REAL audio: the reader correctly repeats an ayah (normal in memorising). Expected: no error marks. Easy mode. Virtual clock, engine decoded offline (load independent)."""
from errors_real_audio import *
def L_(c): return c
CASES={'rep_67_3':(A67[:3]+[A67[2]]+A67[3:5],'67:1'),'rep_67_2':(A67[:2]+[A67[1]]+A67[2:4],'67:1'),'rep_36_5x3':(A36[1:5]+[A36[4],A36[4]]+A36[5:7],'36:1'),
 'rep_2_3':(Y2[:2]+[Y2[1]]+Y2[2:4],'2:1'),'rep_12_4':(R('warsh',12,2,4)+R('warsh',12,4,6),'12:1'),'rep_78_1-5':(R('warsh',78,1,5)+R('warsh',78,1,8),'78:1'),'rep_67_4-5 (two ayat back)':(A67[:5]+A67[3:6],'67:1')}
async def mm():
  r=run({'rp_'+k.split(' ')[0]:join(v[0])[0] for k,v in CASES.items()}); bad=0
  modes=[a for a in sys.argv[1:] if a in('easy','mid','strict')] or ['easy']; import h
  async with async_playwright() as p:
    b=await launch(p)
    for mode in modes:
      for k,(c,f) in CASES.items():
        s,q0,_,er=await play(b,k,r['rp_'+k.split(' ')[0]]['cells'],f,None,mode); w=len(s['redw'])+len(s['orw']); bad+=w>0
        print('%-6s %-26s alarms %d red %s orange %s grey %s end %s jumps %s'%(mode,k,s['al'],s['redw'],s['orw'],s['grw'],s['at'],[x for x in s['rep'] if 'jump' in x]),er,flush=True)
    await b.close()
  print('REPRODUCED' if bad else 'NOT REPRODUCED',bad,'sessions with false marks')
if __name__=='__main__': asyncio.run(mm())
