"""Experiment #6 with REAL Warsh recitations (everyayah) through the real engine, then the real app. Modes easy/mid/strict.
prints per recitation: words expected/revealed, red/orange/grey, alarms, latency"""
import sys; sys.path.insert(0,sys.path[0]+'/../work')
from replay import *; from base import SETS
FIRST={k:span(v) for k,v in SETS.items()}
async def m():
  sel=[a for a in sys.argv[1:] if a in SETS] or list(SETS); r=run({k:join(SETS[k])[0] for k in sel})
  async with async_playwright() as p:
    b=await launch(p)
    for mode in ('easy','mid','strict'):
      for k in sel:
        g=await openq(b,FIRST[k][0][0],mode); q0=await g.evaluate("__LIVETS.pos()"); s=await g.evaluate(RJS,[r[k]['cells'],3000])
        e=await g.evaluate(FIDX,list(FIRST[k][1]))
        print('%-6s %-4s from %s: read %s, reached %s (expected end %s) on=%s | alarms %d red %d orange %d grey %d | %s | %s'%(mode,k,FIRST[k][0][0],e+1-q0,s['q']-q0,s['at'],s['on'],s['al'],len(s['redw']),len(s['orw']),len(s['grw']),s['redw'][:5]+s['orw'][:5]+s['grw'][:5],s['rep'][:5]),g.errs,flush=True)
        await g.context.close()
    await b.close()
if __name__=='__main__': asyncio.run(m())
