"""With the Quran engine: prayer mode at 41:37 stops at once (stale index), and the microphone prepared inside the tap (prepareMicrophone) is never released: livetasmee.js start() returns early without QE().close()."""
from prayer_lib import *
async def m():
  bad=0; PG['41:37']=480
  async with async_playwright() as p:
    b=await launch(p)
    for rep in range(3):
        g=await openpray(b,'41:37','amen',q=True); await tick(g,60000); z=await g.evaluate("[__PRAY.state().st,__LIVETS.isOn(),__M.prep,__M.rel,__M.open]"); bad+=z[2]>z[3]; print('run',rep+1,'prayer',z[0],'live',z[1],'| prepared',z[2],'released',z[3],'opened',z[4],'(60 s later)',g.errs); await g.context.close()
    await b.close()
  print('REPRODUCED' if bad else 'NOT REPRODUCED')
asyncio.run(m())
