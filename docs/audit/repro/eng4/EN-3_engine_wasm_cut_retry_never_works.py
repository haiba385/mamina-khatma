"""EN-3 (MEDIUM). The link drops during the last file (WebAssembly, 6.7 MB, shown as 100% / "يجهّز المحرّك…").
expected : "أعد المحاولة" downloads the missing file. actual : every retry fails at once WITHOUT any request, with "تحقّق من الاتصال", until the app is restarted."""
from lib import *
async def main():
  app(D236); engine_host()
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CHROME,args=ARGS); c,g=await page(b,"localStorage.setItem('mk_lt_eng','q');"); tctl('match=.wasm&act=cut&at=3000000'); await g.evaluate('()=>__FIND.sheet()'); await g.wait_for_timeout(400); await g.evaluate(GO); print('cut:',await until(g,lambda m:not m['dis'])); tctl('match=&act=ok'); get(TB+'/__reset'); r=[]
    for i in range(3): await g.evaluate(GO); await g.wait_for_timeout(300); m=await until(g,lambda m:m['ready'] or not m['dis']); r.append(m['ready']); print(' retry',i+1,m)
    n=len(get(TB+'/__log')); print('requests sent by the 3 retries:',n); await g.reload(); await g.wait_for_timeout(1500); await g.evaluate('()=>__FIND.sheet()'); await g.wait_for_timeout(400); await g.evaluate(GO); print('after restarting the app:',(await until(g,lambda m:m['ready'] or not m['dis']))['ready']); await b.close()
  verdict(not any(r) and n==0)
asyncio.run(main())
