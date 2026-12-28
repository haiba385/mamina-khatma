"""V10: harmless marker in a backup file, restored through the real import UI (file input + confirm button). args: url"""
import asyncio,sys,json
from playwright.async_api import async_playwright
U=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:9236'
P='<img src=x onerror="window.__x=1">'
tas=lambda **k:json.dumps(dict(dict(list=[dict(id='subhan',t='سبحان الله',g=33)],cur='subhan',n={},tot={},day=dict(d='',n=0)),**k))
CASES={'mk_khatmas[].days':dict(mk_khatmas=json.dumps([dict(id=2,name='b',days=P,start='2026-12-01',off=[],completed={})])),'mk_kh_active.days':dict(mk_kh_active=json.dumps(dict(id=1,name='a',days=P,start='2026-12-01',off=[])),mk_khatmas=json.dumps([dict(id=2,name='b',days=30,start='2026-12-01',off=[],completed={})])),'mk_tasbih.tot':dict(mk_tasbih=tas(tot=dict(subhan=P))),'mk_tasbih.n':dict(mk_tasbih=tas(n=dict(subhan=P))),'control escaped text':dict(mk_tasbih=tas(list=[dict(id='subhan',t=P,g=33)]))}
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,d in CASES.items():
      for r in range(int(sys.argv[2]) if len(sys.argv)>2 else 3):
        c=await b.new_context(viewport=dict(width=390,height=844),service_workers='block'); g=await c.new_page()
        await g.route(lambda u:not u.startswith(('http://localhost','data:','blob:')),lambda q:q.abort())
        await g.add_init_script("localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1')")
        await g.goto(U+'/'); await g.wait_for_function("!!window.__MK"); await g.wait_for_timeout(1500)
        x0=await g.evaluate("window.__x||0")
        await g.evaluate("document.getElementById('modal').hidden||__MK.closeModal()")
        await g.evaluate("(document.querySelector('#btnSettings,[data-act=settings],#bSettings,#tSettings,#btnSet')||{click(){}}).click()"); await g.wait_for_timeout(600)
        if not await g.locator('#bFile').count(): print('no settings screen; ids:',await g.evaluate("[...document.querySelectorAll('header button,.top button,[id*=et]')].map(e=>e.id+':'+(e.getAttribute('aria-label')||'')).join(' ')")); return
        f=json.dumps(dict(app='MAMINA-Khatma',version='2.36.0',exportedAt='2026-12-20T10:00:00Z',data=d))
        await g.set_input_files('#bFile',dict(name='backup.json',mimeType='application/json',buffer=f.encode())); await g.wait_for_timeout(700)
        warn=await g.evaluate("[...document.querySelectorAll('#modal,.confirm,[role=dialog],[role=alertdialog],#confirm')].filter(e=>e.offsetParent!==null||getComputedStyle(e).position==='fixed'&&!e.hidden).map(e=>e.innerText.replace(/\\s+/g,' ')).join(' || ').slice(-260)")
        await g.click('#cYes'); await g.wait_for_timeout(3500); x1=await g.evaluate("window.__x||0"); st=await g.evaluate("(localStorage.getItem('mk_tasbih')||'').slice(0,160)"); await g.evaluate("document.querySelector('#tabbar [data-tab=tasbih]').click()"); await g.wait_for_timeout(700); xt=await g.evaluate("window.__x||0"); await g.reload(); await g.wait_for_timeout(2500); x2=await g.evaluate("window.__x||0"); await g.reload(); await g.wait_for_timeout(2500); x3=await g.evaluate("window.__x||0")
        r or print('stored:',st);print(U[-4:],n,'run',r+1,'| marker before',x0,'| after restore',x1,'| after opening the tasbih tab',xt,'| 2nd start',x2,'| 3rd start',x3,'| warning:',warn,flush=True); await c.close()
    await b.close()
asyncio.run(m())
