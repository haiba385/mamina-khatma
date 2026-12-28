import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2)
        reqs=[]
        ctx.on('request', lambda r: reqs.append(r.url) if 'jsdelivr' in r.url or '/qd/' in r.url else None)
        await ctx.add_init_script("localStorage.setItem('cycle_start','2026-12-10');localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');")
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1500)
        await pg.evaluate("window.scrollTo(0,document.body.scrollHeight)"); await pg.wait_for_timeout(300)
        print('footer:', await pg.evaluate("document.querySelector('footer.foot').innerText.replace(/\\n/g,' | ')"))
        await pg.screenshot(path='t66_foot.png')
        await pg.evaluate("document.querySelector('[data-about]').click()"); await pg.wait_for_timeout(500)
        t=await pg.evaluate("document.getElementById('mBody').innerText")
        print('about chars', len(t), '| report btn', await pg.evaluate("!!document.getElementById('abRep')"), '| dua', 'رحم الله من دعا' in t, '| name', 'Ahmed' in t or 'أحمد' in t)
        await pg.screenshot(path='t66_about.png')
        await pg.evaluate("document.getElementById('mClose').click()")
        await pg.evaluate("window.__MK.openPage(10)"); await pg.wait_for_timeout(2500)
        print('quran text loaded:', await pg.evaluate("document.querySelectorAll('#rBody .aya').length"), '| requests:', [('CDN ' if 'jsdelivr' in r else 'LOCAL ')+r.split('/')[-1] for r in reqs][:6])
        print('font:', await pg.evaluate("document.fonts.check('20px warsh10')"))
        print('errors', errs); await b.close()
asyncio.run(main())
