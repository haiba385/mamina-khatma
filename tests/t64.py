import asyncio
from playwright.async_api import async_playwright
KF='/home/claude/ext/kfg/repo/warsh/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for view in ['print','big','cont']:
            ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2)
            async def cdn(route):
                u=route.request.url
                if u.endswith('warshData_v10.json'): await route.fulfill(path=KF+'data/warshData_v10.json',headers={'access-control-allow-origin':'*'})
                elif u.endswith('.woff2'): await route.fulfill(path=KF+'font/warsh.10.woff2',headers={'access-control-allow-origin':'*','content-type':'font/woff2'})
                else: await route.abort()
            await ctx.route('https://cdn.jsdelivr.net/**',cdn)
            await ctx.add_init_script("localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_view','%s');if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('cycle_start','2026-12-21');localStorage.setItem('mk_rec',JSON.stringify({page:2,k:'2:3',t:1}));}"%view)
            pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
            await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1000)
            await pg.evaluate("window.__MK.openPage(2)"); await pg.wait_for_timeout(2500)
            r1=await pg.evaluate("[].map.call(document.querySelectorAll('#rBody .rec-aya'),function(x){return x.dataset.k+':'+getComputedStyle(x).backgroundColor})")
            # record at another ayah then undo
            await pg.evaluate("document.querySelector('#rBody .aya[data-k=\"2:5\"]').scrollIntoView({block:'start'})"); await pg.evaluate("document.getElementById('rBody').scrollTop-=2"); await pg.wait_for_timeout(400)
            await pg.evaluate("document.getElementById('rRec').click()"); await pg.wait_for_timeout(500)
            if await pg.evaluate("!!document.getElementById('cYes')"): await pg.evaluate("document.getElementById('cYes').click()"); await pg.wait_for_timeout(400)
            r2=await pg.evaluate("[JSON.parse(localStorage.mk_rec).k].concat([].map.call(document.querySelectorAll('#rBody .rec-aya'),function(x){return x.dataset.k}))")
            await pg.screenshot(path='t64_%s.png'%view)
            await pg.evaluate("window.__MK && 0"); await pg.wait_for_timeout(1300)
            await pg.evaluate("document.getElementById('recBanUndo').click()"); await pg.wait_for_timeout(300); await pg.wait_for_timeout(2200)
            await pg.evaluate("document.getElementById('unYes').click()"); await pg.wait_for_timeout(400)
            r3=await pg.evaluate("[JSON.parse(localStorage.mk_rec).k].concat([].map.call(document.querySelectorAll('#rBody .rec-aya'),function(x){return x.dataset.k}))")
            print(view,'initial',r1,'| after record',r2,'| after undo',r3,errs); await ctx.close()
        await b.close()
asyncio.run(main())
