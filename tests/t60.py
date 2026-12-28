import asyncio
from playwright.async_api import async_playwright
KF='/home/claude/ext/kfg/repo/warsh/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':390,'height':844})
        async def cdn(route):
            u=route.request.url
            if u.endswith('warshData_v10.json'): await route.fulfill(path=KF+'data/warshData_v10.json',headers={'access-control-allow-origin':'*'})
            elif u.endswith('.woff2'): await route.fulfill(path=KF+'font/warsh.10.woff2',headers={'access-control-allow-origin':'*','content-type':'font/woff2'})
            else: await route.abort()
        await ctx.route('https://cdn.jsdelivr.net/**',cdn)
        await ctx.add_init_script("localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('mk_view','big');localStorage.setItem('cycle_start','2026-11-20');localStorage.setItem('mk_rec',JSON.stringify({page:500,k:null,t:1}));}")
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1000)
        await pg.evaluate("window.__MK.openPage(589)"); await pg.wait_for_timeout(2500)
        await pg.evaluate("document.getElementById('rRec').click()"); await pg.wait_for_timeout(500)
        if await pg.evaluate("!!(document.getElementById('gpYes')||document.getElementById('cYes'))"): await pg.evaluate("(document.getElementById('gpYes')||document.getElementById('cYes')).click()"); await pg.wait_for_timeout(500)
        print('rec after record:', await pg.evaluate("localStorage.mk_rec"))
        print('undo disabled at once:', await pg.evaluate("document.getElementById('recBanUndo').disabled"))
        await pg.evaluate("document.getElementById('recBanUndo').click()"); await pg.wait_for_timeout(200)
        print('modal opened by early click:', await pg.evaluate("!!document.getElementById('unYes')"))
        await pg.wait_for_timeout(1200)
        await pg.evaluate("document.getElementById('recBanUndo').click()"); await pg.wait_for_timeout(300)
        print('modal:', await pg.evaluate("document.getElementById('mBody').innerText.replace(/\\n+/g,' | ')"))
        await pg.evaluate("document.getElementById('unYes').click()"); await pg.wait_for_timeout(200)
        print('rec after early confirm:', await pg.evaluate("JSON.parse(localStorage.mk_rec).page"))
        await pg.wait_for_timeout(2300)
        print('button:', await pg.evaluate("document.getElementById('unYes').textContent"))
        await pg.evaluate("document.getElementById('unYes').click()"); await pg.wait_for_timeout(400)
        print('rec after undo:', await pg.evaluate("JSON.parse(localStorage.mk_rec).page"), 'errors', errs)
        await b.close()
asyncio.run(main())
