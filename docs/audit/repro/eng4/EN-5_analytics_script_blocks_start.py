"""EN-5 (MEDIUM, also in 2.31.0). index.html:59 <script defer src="/_vercel/insights/script.js"> stands before the app's deferred scripts and is not served by the service worker.
When it is not in the HTTP cache (first opening, after 31 days, cache cleaned) and the link is stuck, the app does not start although all its files are on the phone. No rescue screen either (load never fires).
expected : starts within a few seconds. actual : waits as long as that request hangs."""
from lib import *
async def main():
  R=[]
  app(D236)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CHROME)
    for name,d in (('2.36.0',D236),('2.31.0',D231)):
      ctl('mode=ok&dist='+d); c,g=await page(b); await g.wait_for_timeout(11000)
      for cached in (True,False):
        ctl('mode=vstall'); s=await c.new_cdp_session(g); await s.send('Network.enable')
        if not cached: await s.send('Network.clearBrowserCache')
        t=time.time(); await g.goto(BASE+'/',wait_until='commit'); u=None
        try: await g.wait_for_function('window.__MK',timeout=25000); u=round(time.time()-t,1)
        except Exception: pass
        print(name,'analytics file in HTTP cache' if cached else 'analytics file NOT in HTTP cache','-> app started after',u,'s','' if u else '(not after 25 s)'); R.append(u); await g.close(); g=await c.new_page(); ctl('mode=ok'); await g.goto(BASE+'/')  if cached else None
      await c.close()
    await b.close()
  verdict(R[1] is None)
asyncio.run(main())
