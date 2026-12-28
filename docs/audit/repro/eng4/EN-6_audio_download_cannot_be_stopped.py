"""EN-6 (MINOR/MEDIUM, also in 2.31.0). offline.js: saving recitations; one connection goes silent.
expected : "إيقاف التحميل" stops at once, a new download can start. actual : stop is only read between two files and there is no time-out: the window stays, and every new download answers "يوجد تحميل جارٍ؛ انتظر حتى ينتهي" until the app is restarted.
Needs a folder with warsh/001.mp3 and warsh/112.mp3 (any mp3): env ACACHE."""
import os,sys
os.environ['CACHE']=os.environ.get('ACACHE',os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/acache')
from lib import *
DL="(ss)=>{var r=__RECITE,rd=r.reads[0],u=ss.map(s=>r.urlOf(rd,s));__OFFL.download(u,'t'+ss,'t:'+ss)}"
async def main():
  R=[]
  app(D236); engine_host()
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CHROME,args=ARGS)
    for name,d in (('2.36.0',D236),('2.31.0',D231)):
      ctl('dist='+d); c,g=await page(b); tctl('match=112.mp3&act=dead&at=100000'); await g.evaluate(DL,[1,112]); await g.wait_for_timeout(5000); tctl('match=&act=ok'); await g.evaluate("()=>document.getElementById('oflStop').click()"); await g.wait_for_timeout(20000); print(name,'20 s after stop:',await g.evaluate("()=>[oflT.textContent,oflStop.textContent]")); await g.evaluate('()=>__MK.closeModal()'); await g.evaluate(DL,[1]); await g.wait_for_timeout(600); t=await g.evaluate("()=>document.getElementById('toast').textContent"); print('   new download:',t); R.append('يوجد تحميل جار' in t); await c.close()
    await b.close()
  verdict(all(R))
asyncio.run(main())
