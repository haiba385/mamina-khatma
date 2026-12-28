"""EN-7 (MEDIUM, NEW in 2.36.0). sw.js:11 installs with cache:'reload': every file the page has just downloaded is downloaded a second time, on the first visit and at every update.
expected : as in 2.31.0, files already in the HTTP cache are only revalidated (304). actual : printed in KB on the wire (gzip). Also printed for a copy of 2.36.0 where only that option is removed."""
from lib import *
async def main():
  app(D236); X=bumped(D236,'2.36.0','2.37.0')
  def nor(d,n): t=TMP+'/'+n; shutil.copytree(d,t); f=t+'/sw.js'; s=open(f).read(); assert "{ cache: 'reload' }" in s; open(f,'w').write(s.replace("new Request(u, { cache: 'reload' })",'u')); return t
  A,B=nor(D236,'a'),nor(X,'b'); R={}
  kb=lambda:round(sum(x[2] for x in get(BASE+'/__log'))/1024)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CHROME)
    for name,o,n in (('2.31.0',D231,None),('2.36.0',D236,X),('2.36.0 without reload',A,B)):
      ctl('mode=ok&dist='+o); get(BASE+'/__reset'); c,g=await page(b); await g.wait_for_timeout(13000); f=kb(); u=None
      if n: ctl('dist='+n); get(BASE+'/__reset'); await g.reload(); await g.wait_for_timeout(14000); u=kb()
      R[name]=f; print(name,'| first visit KB',f,'| next update KB',u); await c.close()
    await b.close()
  verdict(R['2.36.0']>R['2.31.0']*1.25)
asyncio.run(main())
