import sys,asyncio; sys.path.insert(0,'/tmp/claude-0/s/785542743540/scratchpad/audit/eng4'); from common import *
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CH)
    for port in ('9236','9231'):
      for rep in (1,2,3):
        c=await b.new_context(viewport={'width':390,'height':844}); await c.add_init_script("if(location.protocol!='about:'){"+ST+"}"); g=await c.new_page(); await g.goto('about:blank'); await g.goto('http://localhost:%s/'%port); await g.wait_for_timeout(2500); ck=lambda q:g.evaluate("s=>document.querySelector(s).click()",q); n=lambda:g.evaluate("()=>document.getElementById('tsbTap').textContent.replace(/\\s+/g,' ')")
        await ck('#tabbar [data-tab=tasbih]'); await g.wait_for_timeout(500)
        for i in range(7): await ck('#tsbTap'); await g.wait_for_timeout(150)
        a=await n(); await g.go_back(); await g.goto('http://localhost:%s/'%port); await g.wait_for_timeout(2500); await ck('#tabbar [data-tab=tasbih]'); await g.wait_for_timeout(600); print(port,rep,'before Back',a,'| after reopening the tab',await n()); await c.close()
    await b.close()
asyncio.run(main())
