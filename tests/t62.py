import asyncio
from playwright.async_api import async_playwright
KF='/home/claude/ext/kfg/repo/warsh/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for view in ['big','print','cont']:
            ctx=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
            async def cdn(route):
                u=route.request.url
                if u.endswith('warshData_v10.json'): await route.fulfill(path=KF+'data/warshData_v10.json',headers={'access-control-allow-origin':'*'})
                elif u.endswith('.woff2'): await route.fulfill(path=KF+'font/warsh.10.woff2',headers={'access-control-allow-origin':'*','content-type':'font/woff2'})
                else: await route.abort()
            await ctx.route('https://cdn.jsdelivr.net/**',cdn)
            await ctx.add_init_script("localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_view','%s');localStorage.setItem('cycle_start','2026-12-20');"%view)
            pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
            await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1000)
            await pg.evaluate("window.__MK.openPage(1)"); await pg.wait_for_timeout(2500)
            await pg.evaluate("document.getElementById('rHide').click()"); await pg.wait_for_timeout(400)
            # target: a word in the visible middle of screen, last word of its line
            info=await pg.evaluate("""(function(){var L=[].slice.call(document.querySelectorAll('#rBody .mw,#rBody .aya.pa'));var vis=L.filter(function(w){var r=w.getBoundingClientRect();return r.top>350&&r.bottom<600&&r.width>0});var t=vis[vis.length-1];var r=t.getBoundingClientRect();return {total:L.length,idx:L.indexOf(t),x:r.left+r.width/2,y:r.top+r.height/2}})()""")
            await pg.tap('#rBody', position={'x':info['x']-(await pg.evaluate("document.getElementById('rBody').getBoundingClientRect().left")),'y':info['y']-(await pg.evaluate("document.getElementById('rBody').getBoundingClientRect().top"))}); await pg.wait_for_timeout(300)
            rev=await pg.evaluate("document.querySelectorAll('#rBody .rev').length")
            print(view, 'words', info['total'], 'touched index', info['idx'], '-> revealed', rev, 'ok' if rev==info['idx']+1 else 'MISMATCH', errs)
            await pg.screenshot(path='t62_%s.png'%view); await ctx.close()
        await b.close()
asyncio.run(main())
