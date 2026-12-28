"""End to end in real Chrome, real time: the app's own /lab/auto.html (?clip=) with the WASM engine; tilawa.dev and everyayah.com answered from the cache. Reports load average."""
from h import *; from rec import route_model
CACHE='/tmp/claude-0/s/785542743540/scratchpad/audit/cache/'
CL=[('2:2-6 page 3','002002,002003,002004,002005,002006',3),('112+113 no basmala','112001,112002,112003,112004,113001,113002,113003,113004,113005',604),('67:1-5','067001,067002,067003,067004,067005',562)]
async def m():
  async with async_playwright() as p:
    b=await launch(p)
    for n,c,pg in CL:
      for rep in range(int(next((a[4:] for a in sys.argv if a.startswith('rep=')),'3'))):
        x=await b.new_context(service_workers='block'); g=await x.new_page(); await route_model(g); ext=[]
        async def ev(r):
            f=CACHE+'warsh/'+r.request.url.rsplit('/',1)[1]
            if os.path.exists(f): await r.fulfill(path=f,content_type='audio/mpeg',headers={'access-control-allow-origin':'*'})
            else: ext.append(r.request.url); await r.abort()
        await g.route('https://everyayah.com/**',ev); g.on('request',lambda r:ext.append(r.url) if not r.url.startswith(('http://localhost','blob:','data:','https://tilawa.dev','https://everyayah.com')) else None)
        await g.goto(BASE+'/lab/auto.html?clip=%s&page=%d'%(c,pg)); t=''
        for _ in range(170):
            await g.wait_for_timeout(1000); t=await g.evaluate("document.getElementById('o').textContent")
            if t.startswith(('DONE','ERR')): break
        print('==',n,'run',rep+1,'load %.1f'%os.getloadavg()[0],'other hosts asked:',sorted(set(ext)),'\n   ',t[:420].replace('\n',' | '),flush=True); await x.close()
    await b.close()
import os
asyncio.run(m())
