"""Live tasmee in the mushaf: start it, tap the small edge tab to bring the bar back, tap the X of the reader (real mouse clicks, real time).
Expected: listening stops when the mushaf closes. Actual: recognition stays active and is restarted for ever; sound goes on being sent to Apple/Google.
Prints REPRODUCED / NOT REPRODUCED for each base url (default 9236 and 9231)."""
from h import *
async def one(b,base,n):
    g=await page(b,clock=False,base=base); await g.evaluate("__MK.openPage(50)"); await g.wait_for_selector('#rBody .aya[data-k]'); await g.wait_for_timeout(1500)
    if not await g.is_visible('#rLive'):
        for s in ('#rBody','#rEdge'):
            if await g.is_visible('#rLive'): break
            await g.click(s,timeout=3000,force=True); await g.wait_for_timeout(500)
    await g.evaluate("document.getElementById('rLive').click()"); await g.wait_for_timeout(400); await g.click('#rLtGo'); await g.wait_for_timeout(1200)
    st0=await g.evaluate("[__LIVETS.isOn(),__M.active]"); vis0=await g.is_visible('#rClose')
    if not vis0: await g.click('#rEdge',position={'x':8,'y':20},timeout=4000,force=True); await g.wait_for_timeout(700)
    vis=await g.is_visible('#rClose'); 
    if vis: await g.click('#rClose')
    await g.wait_for_timeout(1500); r=[await g.evaluate("[document.getElementById('reader').hidden,__LIVETS.isOn(),__M.active,__M.starts]")]
    for _ in range(3): await g.evaluate("__srend()"); await g.wait_for_timeout(700)
    r.append(await g.evaluate("[document.getElementById('reader').hidden,__LIVETS.isOn(),__M.active,__M.starts,(document.getElementById('ltChip')||{hidden:1}).hidden?'':document.getElementById('ltChip').textContent]"))
    if n==1: await g.screenshot(path=HERE+'/../work/mic_%s.png'%base[-4:])
    print(base,'run',n,'started',st0,'X visible via edge tab',vis,'after closing [readerHidden,listening,activeSR,starts]',r[0],'after 3 session ends',r[1],g.errs); await g.context.close(); return r[1][0] and r[1][2]>0
async def m():
  async with async_playwright() as p:
    b=await launch(p)
    for base in ([BASE] if any(a.startswith('http') for a in sys.argv) else ['http://localhost:9236','http://localhost:9231']):
        z=[await one(b,base,i) for i in (1,2,3)]; print(base,'REPRODUCED' if any(z) else 'NOT REPRODUCED',z)
    await b.close()
asyncio.run(m())
