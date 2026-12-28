# V16: hifz recording in progress, then Back (or a normal stop as control): how many recordings are stored?
import sys,asyncio; sys.path.insert(0,'/tmp/claude-0/s/785542743540/scratchpad/audit/eng4'); from common import *
N="async()=>{var D=await indexedDB.databases(),o={};for(var d of D){var q=await new Promise((r,j)=>{var x=indexedDB.open(d.name);x.onsuccess=()=>r(x.result);x.onerror=j});for(var s of q.objectStoreNames)o[d.name+'/'+s]=await new Promise(r=>{var c=q.transaction(s).objectStore(s).count();c.onsuccess=()=>r(c.result)});q.close()}return o}"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CH,args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
    for port in ('9236','9231'):
      for how in ('back','stop'):
        for rep in (1,2,3):
          c=await b.new_context(viewport={'width':390,'height':844}); await c.add_init_script("if(location.protocol!='about:'){"+ST+"}"); g=await c.new_page(); await g.goto('about:blank'); await g.goto('http://localhost:%s/'%port); w=g.wait_for_timeout; await w(2500)
          await g.evaluate("()=>__HIFZ.openRange(1,1,1,7)"); await w(1500); await g.evaluate("()=>document.getElementById('hdRec').click()"); await w(5000); t=await g.evaluate("()=>document.getElementById('hdRec').textContent.trim()")
          if how=='stop': await g.evaluate("()=>document.getElementById('hdRec').click()"); await w(1500)
          await g.go_back(); u=g.url; await g.goto('http://localhost:%s/'%port); await w(2000); print(port,how,rep,'button while recording:',t,'| Back leads to',u,'| stored after reopening',await g.evaluate(N),flush=True); await c.close()
    await b.close()
asyncio.run(main())
