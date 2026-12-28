import asyncio, json
from playwright.async_api import async_playwright
KF='/home/claude/ext/kfg/repo/warsh/'
async def mk(b, view, night='0'):
    ctx=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)
    async def cdn(route):
        u=route.request.url
        if u.endswith('warshData_v10.json'): await route.fulfill(path=KF+'data/warshData_v10.json',headers={'access-control-allow-origin':'*'})
        elif u.endswith('.woff2'): await route.fulfill(path=KF+'font/warsh.10.woff2',headers={'access-control-allow-origin':'*','content-type':'font/woff2'})
        elif 'tafsir_api' in u: await route.fulfill(body=json.dumps({'text':'نص تجريبي للتفسير. '*120}),headers={'access-control-allow-origin':'*','content-type':'application/json'})
        else: await route.abort()
    await ctx.route('https://cdn.jsdelivr.net/**',cdn)
    await ctx.add_init_script("localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_view','%s');localStorage.setItem('mk_night','%s');localStorage.setItem('cycle_start','2026-12-21');"%(view,night))
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1000)
    await pg.evaluate("window.__MK.openPage(1)"); await pg.wait_for_timeout(2500)
    return ctx,pg,errs
ST="[document.getElementById('reader').className, document.getElementById('rEdge').hidden, document.getElementById('rEdge').className, getComputedStyle(document.querySelector('#reader .reader-bar')).display]"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for view in ['print','big','cont']:
            ctx,pg,errs=await mk(b,view)
            print(view,'open:', await pg.evaluate(ST))
            await pg.screenshot(path='t63_%s_fs.png'%view)
            await pg.evaluate("document.getElementById('rEdge').click()"); await pg.wait_for_timeout(300)
            print(view,'edge tap:', await pg.evaluate(ST))
            if view=='print':
                await pg.evaluate("document.getElementById('rViewB').click()"); await pg.wait_for_timeout(2500)
                print(view,'-> big via bar (bars kept?):', await pg.evaluate(ST))
                await pg.evaluate("document.getElementById('rViewP').click()"); await pg.wait_for_timeout(2500)
                await pg.evaluate("document.getElementById('rEdge').click()"); await pg.wait_for_timeout(300)
                # masked partial reveal
                await pg.evaluate("document.getElementById('rHide').click()"); await pg.wait_for_timeout(400)
                await pg.evaluate("document.querySelectorAll('#rBody .toast,.toast').forEach(function(t){t.remove()})")
                L=await pg.evaluate("(function(){var L=[].slice.call(document.querySelectorAll('#rBody .mw,#rBody .aya.pa'));var t=L[14];var r=t.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
                print('target', L, await pg.evaluate("(function(x,y){var e=document.elementFromPoint(x,y);return e?e.className+'|'+(e.closest('.mw,.aya.pa')?'word':'no'):'none'})(%f,%f)"%(L[0],L[1])), await pg.evaluate("document.getElementById('rBody').classList.contains('masked')"))
                await pg.touchscreen.tap(L[0],L[1]); await pg.wait_for_timeout(400)
                print('rev count', await pg.evaluate("document.querySelectorAll('#rBody .rev').length"))
                print('masked style:', await pg.evaluate("(function(){var a=document.querySelector('#rBody .mw:not(.rev),#rBody .aya.pa:not(.rev)'),c=document.querySelector('#rBody .rev');var s=getComputedStyle(a),t=getComputedStyle(c);return {hidden:[s.opacity,s.backgroundColor], shown:[t.opacity,t.backgroundColor,t.color,t.boxShadow]}})()"))
                await pg.screenshot(path='t63_masked.png')
            # tafsir
            await pg.evaluate("window.__AYAH.open(1,2,1)"); await pg.wait_for_timeout(1200)
            print(view,'tafsir modal:', await pg.evaluate("(function(){var m=document.querySelector('#modal .modal-box').getBoundingClientRect();return [document.getElementById('modal').className, Math.round(m.width), Math.round(m.height)]})()"))
            if view=='print':
                await pg.screenshot(path='t63_tafsir.png')
                await pg.evaluate("document.querySelector('#modal .modal-box').scrollTop=2000"); await pg.wait_for_timeout(200)
                await pg.screenshot(path='t63_tafsir2.png')
                await pg.evaluate("document.getElementById('mClose').click()"); await pg.wait_for_timeout(200)
                await pg.evaluate("window.__MK.showMyMarks ? 0 : 0")
            print(view,'errors',errs); await ctx.close()
        # night masked
        ctx,pg,errs=await mk(b,'print','1')
        await pg.evaluate("document.getElementById('rEdge').click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("document.getElementById('rHide').click()"); await pg.wait_for_timeout(300)
        L=await pg.evaluate("(function(){var L=[].slice.call(document.querySelectorAll('#rBody .mw,#rBody .aya.pa'));var r=L[14].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
        await pg.touchscreen.tap(L[0],L[1]); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='t63_night.png'); print('night errors', errs)
        await b.close()
asyncio.run(main())
