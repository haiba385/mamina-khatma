import asyncio
from playwright.async_api import async_playwright
KF='/home/claude/ext/kfg/repo/warsh/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
        async def cdn(route):
            u=route.request.url
            if u.endswith('warshData_v10.json'): await route.fulfill(path=KF+'data/warshData_v10.json',headers={'access-control-allow-origin':'*'})
            elif u.endswith('.woff2'): await route.fulfill(path=KF+'font/warsh.10.woff2',headers={'access-control-allow-origin':'*','content-type':'font/woff2'})
            else: await route.abort()
        await ctx.route('https://cdn.jsdelivr.net/**',cdn)
        await ctx.add_init_script("localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_view','big');localStorage.setItem('cycle_start','2026-12-20');")
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        cdp=await ctx.new_cdp_session(pg)
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1000)
        await pg.evaluate("window.__MK.openPage(10)"); await pg.wait_for_timeout(2500)
        st=lambda: pg.evaluate("[document.getElementById('rPlay').textContent, document.getElementById('reader').className, Math.round(document.getElementById('rBody').scrollTop), !!document.querySelector('.modal:not([hidden])')]")
        await pg.evaluate("document.getElementById('rPlay').click()"); await pg.wait_for_timeout(1200)
        print('started   ', await st())
        await pg.tap('#rBody', position={'x':200,'y':400}); await pg.wait_for_timeout(1500)
        print('after tap ', await st())
        await pg.tap('#rBody', position={'x':200,'y':400}); await pg.wait_for_timeout(120); await pg.tap('#rBody', position={'x':205,'y':402}); await pg.wait_for_timeout(500)
        print('double tap', await st())
        # masked
        await pg.evaluate("document.getElementById('rHide').click()"); await pg.wait_for_timeout(400)
        await pg.evaluate("document.getElementById('rPlay').click()"); await pg.wait_for_timeout(800)
        s0=await st(); print('masked+play', s0, 'rehide visible:', await pg.evaluate("getComputedStyle(document.getElementById('rReHide')).display"))
        async def te(t,x,y): await cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':y}]})
        await te('touchStart',340,420)
        for i in range(12): await te('touchMove',340-i*20,420); await pg.wait_for_timeout(60)
        await te('touchEnd',0,0); await pg.wait_for_timeout(800)
        print('after swipe', await st(), 'revealed words:', await pg.evaluate("document.querySelectorAll('#rBody .rev').length"))
        print('errors', errs); await b.close()
asyncio.run(main())
