"""EN-1 (MAJOR). A complete copy of the app is on the phone; a new version is published; the link drops while the first opening is loading.
steps : 1 install OLD, wait 11 s. 2 publish NEW. 3 reopen, the link drops after the HTML and a few files. 4 reopen with no network.
expected : the complete OLD copy opens at 3 and at 4.   actual : 3 the shell shows 0% and "تعذّر تشغيل التطبيق"; 4 the same when OLD = 2.31.0 (its service worker saved the new HTML), OK when OLD = 2.36.0.
Also prints the opening time on 50 kbit/s with the same version and with a new one.  run : python3 EN-1_... (about 2 min)"""
from lib import *
ST="()=>({version:window.__MK?__MK.VERSION:null,rescue:!!document.getElementById('rescue'),text:document.body.innerText.trim().slice(0,60)})"
async def main():
  app(D231); new=bumped(D236,'2.36.0','2.37.0'); bad=0
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CHROME)
    for name,old,nw in (('2.31.0 -> 2.36.0',D231,D236),('2.36.0 -> 2.37.0 (test copy)',D236,new)):
      ctl('mode=ok&kbps=0&delay=0&dist='+old); c,g=await page(b); await g.wait_for_timeout(11000)
      ctl('mode=except:/app.js,/adhkar.js,/hifz.js,/theme.css,/sw.js&dist='+nw); await g.reload(); await g.wait_for_timeout(3500); a=await g.evaluate(ST); ctl('mode=down'); await g.goto(BASE+'/'); await g.wait_for_timeout(3500); z=await g.evaluate(ST); await c.close()
      print(name,'\n  link drops while opening:',a,'\n  then opened offline     :',z); bad+=a['version'] is None
      for tag,d in (('same version',old),('new version',nw)):
        ctl('mode=ok&kbps=0&delay=0&dist='+old); c,g=await page(b); await g.wait_for_timeout(11000); await g.close(); ctl('kbps=50&delay=800&dist='+d); g=await c.new_page(); t=time.time(); await g.goto(BASE+'/',wait_until='commit',timeout=90000); await g.wait_for_function('window.__MK&&__MK.S.meta',timeout=180000); print('  50 kbit/s,',tag,': usable after',round(time.time()-t,1),'s'); await c.close()
    await b.close()
  verdict(bad==2)
asyncio.run(main())
