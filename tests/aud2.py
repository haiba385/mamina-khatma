import asyncio, json, http.server, threading, time, functools, os
from playwright.async_api import async_playwright
STATE={'mode':'ok'}
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        m=STATE['mode']; p=self.path.split('?')[0]
        if m=='slow': time.sleep(12)
        if m=='500' : self.send_response(500); self.end_headers(); self.wfile.write(b'<h1>oops</h1>'); return
        if m=='deploy' and p=='/':
            b=open('/home/claude/mamina-khatma/dist/index.html').read().replace('2.32.0','9.9.9').encode(); self.send_response(200); self.send_header('Content-Type','text/html; charset=utf-8'); self.end_headers(); self.wfile.write(b); return
        super().do_GET()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8790),functools.partial(H,directory='/home/claude/mamina-khatma/dist')); threading.Thread(target=srv.serve_forever,daemon=True).start()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    async def fresh():
        STATE['mode']='ok'; c=await b.new_context(viewport={'width':390,'height':844}); await c.add_init_script("localStorage.setItem('mk_welcomed','1')"); g=await c.new_page(); await g.goto('http://localhost:8790/'); await g.wait_for_timeout(4000); return c,g
    ok="()=>document.querySelectorAll('#dayGrid .dcell').length"
    c,g=await fresh(); await c.set_offline(True); await g.reload(); await g.wait_for_timeout(1200); print('offline after 1st visit:',await g.evaluate(ok)); await c.close()
    c,g=await fresh(); STATE['mode']='500'; await g.reload(); await g.wait_for_timeout(1000); a=await g.evaluate(ok); await c.set_offline(True); await g.reload(); await g.wait_for_timeout(1000); print('server 500 online:',a,' then offline:',await g.evaluate(ok)); await c.close()
    c,g=await fresh(); STATE['mode']='deploy'; await g.reload(); await g.wait_for_timeout(500); await c.set_offline(True); await g.reload(); await g.wait_for_timeout(1500); print('new deploy half-loaded then offline:',await g.evaluate(ok)); await c.close()
    c,g=await fresh(); STATE['mode']='slow'; t=time.time()
    try: await g.reload(wait_until='commit',timeout=30000)
    except Exception as e: print(str(e)[:80])
    print('very slow network: page after %.1fs'%(time.time()-t)); STATE['mode']='ok'; await c.close()
    c=await b.new_context(viewport={'width':844,'height':390}); await c.add_init_script("localStorage.setItem('mk_welcomed','1')"); g=await c.new_page(); await g.goto('http://localhost:8790/'); await g.wait_for_timeout(1500); await g.screenshot(path='/tmp/land.png')
    print(await g.evaluate("()=>[...document.querySelectorAll('#tabbar .tab')].map(e=>{var r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.right),Math.round(r.top)]})")); await c.close()
    # midnight
    for t0,t1,lab in [('2026-12-28T23:50:00','2026-12-29T00:10:00','evening adhkar over midnight')]:
        c=await b.new_context(viewport={'width':390,'height':844},timezone_id='Africa/Nouakchott'); await c.add_init_script("localStorage.setItem('mk_welcomed','1')"); g=await c.new_page(); await g.clock.install(time=t0); await g.goto('http://localhost:8790/'); await g.clock.run_for(2000)
        await g.evaluate("document.querySelector('#tabbar [data-tab=adhkar]').click()"); await g.wait_for_timeout(500); await g.evaluate("document.querySelectorAll('#adkList .dk')[0].click()"); await g.clock.run_for(1000)
        q="()=>document.getElementById('adkCount').textContent"; a=await g.evaluate(q); await g.clock.set_system_time(t1); await g.reload(); await g.clock.run_for(2000); await g.evaluate("document.querySelector('#tabbar [data-tab=adhkar]').click()"); await g.wait_for_timeout(500); print(lab,':',a,'->',await g.evaluate(q)); await c.close()
    await b.close()
asyncio.run(main())
