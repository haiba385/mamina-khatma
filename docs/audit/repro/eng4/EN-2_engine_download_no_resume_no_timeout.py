"""EN-2 (MAJOR). Quran engine download (25.7 + 13.7 + 0.6 + 6.7 MB on the wire), real @tilawa/core loader, real files.
A cut at 15 MB, then retry : expected, continue at 15 MB (the server accepts Range). actual, 25.7 MB start again from zero.
B the connection goes silent at 15 MB while the network is fine : expected, a time-out and "أعد المحاولة". actual, "لحظات…" for ever; closing and reopening the window sends no request; only restarting the app helps."""
from lib import *
async def main():
  app(D236); engine_host(); 
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CHROME,args=ARGS); Q="localStorage.setItem('mk_lt_eng','q');"; log=lambda:[(x['p'].split('/')[-1],x['sent'],x['range']) for x in get(TB+'/__log')]
    c,g=await page(b,Q); tctl('match=model.onnx&act=cut&at=15000000'); await g.evaluate('()=>__FIND.sheet()'); await g.wait_for_timeout(400); await g.evaluate(GO); m=await until(g,lambda m:not m['dis']); print('A cut   :',m,log()); tctl('match=&act=ok'); get(TB+'/__reset'); await g.evaluate(GO); m=await until(g,lambda m:m['ready'] or not m['dis']); L=log(); print('A retry :',m['ready'],L); A=any(x[0]=='model.onnx' and not x[2] and x[1]==25730001 for x in L); await c.close()
    c,g=await page(b,Q); tctl('match=model.onnx&act=dead&at=15000000'); await g.evaluate('()=>__FIND.sheet()'); await g.wait_for_timeout(400); await g.evaluate(GO); await g.wait_for_timeout(5000); tctl('match=&act=ok'); get(TB+'/__reset'); await g.wait_for_timeout(45000); m=await g.evaluate(MODAL); print('B 45 s after the network is fine again:',m); await g.evaluate('()=>__MK.closeModal()'); await g.evaluate('()=>__FIND.sheet()'); await g.wait_for_timeout(400); await g.evaluate(GO); await g.wait_for_timeout(10000); n=await g.evaluate(MODAL); print('B window closed and reopened, button pressed:',n,'requests',log()); B=not n['ready'] and not log(); await b.close()
  verdict(A and B)
asyncio.run(main())
