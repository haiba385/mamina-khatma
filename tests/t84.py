import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2)
        await ctx.add_init_script("localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_tip_inst',String(Date.now()+9e9));localStorage.setItem('cycle_start','2026-12-25');")
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1800)
        D="(function(){return {modal:!document.getElementById('modal').hidden,title:document.getElementById('mTitle').textContent,yesDis:document.getElementById('dnYes')?document.getElementById('dnYes').disabled:null,rec:localStorage.getItem('mk_rec'),btn:document.getElementById('btnDone').textContent.trim()}})()"
        await pg.evaluate("document.getElementById('btnDone').click()"); await pg.wait_for_timeout(200)
        print('D1 tap -> confirm, yes disabled:', await pg.evaluate(D)); await pg.screenshot(path='t84_confirm.png')
        await pg.evaluate("document.getElementById('dnYes').click()"); await pg.wait_for_timeout(200)
        print('D2 early yes ignored:', await pg.evaluate(D))
        await pg.evaluate("document.getElementById('dnNo').click()"); await pg.wait_for_timeout(200)
        print('D3 cancel -> not done:', await pg.evaluate(D))
        await pg.evaluate("document.getElementById('btnDone').click()"); await pg.wait_for_timeout(1700)
        print('D4 after 1.7s enabled:', await pg.evaluate(D))
        await pg.evaluate("document.getElementById('dnYes').click()"); await pg.wait_for_timeout(500)
        print('D5 done:', await pg.evaluate(D))
        print('errors', errs); await b.close()
asyncio.run(main())
