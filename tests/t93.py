import asyncio, http.server, threading, functools, os, json
from playwright.async_api import async_playwright
ROOT={'d':'/tmp/old/dist'}; NET=[]
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=ROOT['d'],**k)
    def do_GET(s):
        if 'If-Modified-Since' in s.headers: del s.headers['If-Modified-Since']
        super().do_GET()
    def log_message(s,*a): NET.append(s.path)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8791),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome'); c=await b.new_context(viewport={'width':390,'height':844}); await c.add_init_script("localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never')")
    g=await c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)))
    await g.goto('http://localhost:8791/'); await g.wait_for_timeout(5000)
    await g.evaluate("localStorage.setItem('completed_pages',JSON.stringify({day_1:['prayer_0','prayer_1','prayer_2','prayer_3','prayer_4']}));localStorage.setItem('mk_rec',JSON.stringify({page:21,k:'2:134',t:Date.now()}))")
    print('old:',await g.evaluate("caches.keys()")); ROOT['d']='/home/claude/mamina-khatma/dist'; NET.clear()
    await g.reload(); await g.wait_for_timeout(1000); print('upd',await g.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update()).then(r=>JSON.stringify([!!r.installing,!!r.waiting,r.active&&r.active.state]),e=>String(e))")); await g.wait_for_timeout(6000); print([x for x in NET if 'sw.js' in x or 'v=2.33' in x][:6], await g.evaluate("fetch('/sw.js',{cache:'no-store'}).then(r=>r.text()).then(t=>t.slice(0,60))"), await g.evaluate("document.querySelector('script[src*=app]').src"))
    print('new:',await g.evaluate("caches.keys()"),'mushaf re-downloaded:',[x for x in NET if '/qd/' in x])
    await c.set_offline(True); await g.reload(); await g.wait_for_timeout(1500)
    print('offline after update: ward',await g.evaluate("document.querySelectorAll('#dayGrid .done').length"),'rec',await g.evaluate("localStorage.mk_rec.slice(0,24)"),'mushaf data ok',await g.evaluate("fetch('/qd/warsh/data/warshData_v10.json').then(r=>r.json()).then(j=>j.length)"))
    # restore + undo
    await g.evaluate("document.dispatchEvent(new Event('x'))"); await c.set_offline(False)
    await g.evaluate("localStorage.setItem('mk_before_import',JSON.stringify({app:'MAMINA-Khatma',exportedAt:'2026-12-28',data:{cycle_start:'2026-12-01'}}))")
    print('quota toast:',await g.evaluate("(()=>{var o=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new Error('q')};window.__MK.LS.set('zz','1');Storage.prototype.setItem=o;return new Promise(r=>setTimeout(()=>r(document.getElementById('toast').textContent),80))})()"))
    # rescue screen
    d=await b.new_context(); await d.route('**/app.js*',lambda r:r.abort()); q=await d.new_page(); await q.goto('http://localhost:8791/'); await q.wait_for_timeout(3500); print('rescue:',await q.evaluate("(document.getElementById('rescue')||{}).textContent")); print('errors',errs); await b.close()
asyncio.run(main())
