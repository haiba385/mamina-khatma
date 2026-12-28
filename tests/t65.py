import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
        await ctx.route('https://cdn.jsdelivr.net/**',lambda r: r.abort())
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1500)
        T="(function(){var m=document.getElementById('modal');return m.hidden?'(no modal)':document.getElementById('mTitle').textContent+' || '+document.getElementById('mBody').innerText.replace(/\\n+/g,' | ').slice(0,160)})()"
        print('0:', await pg.evaluate(T)); await pg.screenshot(path='t65_0.png')
        await pg.click('#wlNext'); await pg.wait_for_timeout(400); print('1:', await pg.evaluate(T)); await pg.screenshot(path='t65_1.png')
        await pg.evaluate("document.querySelectorAll('.sch-opt')[1].click()"); await pg.wait_for_timeout(700); print('2:', await pg.evaluate(T))
        await pg.click('#wlNkc'); await pg.wait_for_timeout(400); print('3:', await pg.evaluate(T)); await pg.screenshot(path='t65_3.png')
        await pg.click('#wlDone'); await pg.wait_for_timeout(500)
        print('after:', await pg.evaluate(T), '| tip:', await pg.evaluate("document.getElementById('homeTip').hidden?'':document.getElementById('homeTip').innerText"), '| start', await pg.evaluate("localStorage.cycle_start"), await pg.evaluate("JSON.parse(localStorage.mk_pt||'{}').place"))
        await pg.screenshot(path='t65_home.png')
        await pg.reload(); await pg.wait_for_timeout(1500); print('reload:', await pg.evaluate(T))
        await pg.evaluate("document.querySelector('#homeTip .tip-go').click()"); await pg.wait_for_timeout(300); print('tip modal:', await pg.evaluate(T)[:0] if False else await pg.evaluate(T))
        print('errors', errs); await ctx.close()
        # existing user
        ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.route('https://cdn.jsdelivr.net/**',lambda r: r.abort())
        await ctx.add_init_script("localStorage.setItem('cycle_start','2026-12-10');localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');")
        pg=await ctx.new_page(); await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1500)
        print('existing user:', await pg.evaluate(T)); await b.close()
asyncio.run(main())
