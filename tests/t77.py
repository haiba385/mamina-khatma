import asyncio, json
from playwright.async_api import async_playwright
import sys; sys.path.insert(0,'/home/claude/tests'); from mp3mock import mp3 as MP3
TIM=[{"ayah":i,"start_time":(i-1)*2500,"end_time":i*2500} for i in range(1,30)]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True)
        async def tim(route): await route.fulfill(body=json.dumps(TIM),headers={'content-type':'application/json','access-control-allow-origin':'*'})
        await ctx.route('https://cdn.mp3quran.net/**',MP3); await ctx.route('https://www.mp3quran.net/**',tim)
        await ctx.add_init_script("localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_view','"+sys.argv[1]+"');localStorage.setItem('mk_rc_rep','1');localStorage.setItem('cycle_start','2026-12-22');")
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1200)
        await pg.evaluate("window.__MK.openPage(2)"); await pg.wait_for_timeout(2500)
        await pg.evaluate("window.__RECITE.start(2,1)"); await pg.wait_for_timeout(500)
        P="(function(){var b=document.getElementById('rBody'),e=document.querySelector('.aya-play'),br=b.getBoundingClientRect();return [window.__RECITE._cur().a, Math.round(b.scrollTop), e?Math.round((e.getBoundingClientRect().top-br.top)/b.clientHeight*100):null]})()"
        seq=[]
        for i in range(16):
            await pg.wait_for_timeout(1000); seq.append(await pg.evaluate(P))
        print('smooth [ayah, scrollTop, ayah top % of screen]:', seq)
        await pg.mouse.wheel(0,-600); await pg.wait_for_timeout(1500); print('after manual scroll 1.5s:', await pg.evaluate(P), 'follow btn hidden:', await pg.evaluate("document.getElementById('rcFollow').hidden"))
        await pg.wait_for_timeout(5500); print('after 7s (resumed?):', await pg.evaluate(P), await pg.evaluate("document.getElementById('rcFollow').hidden"))
        await pg.evaluate("document.getElementById('rPlay').click()"); await pg.wait_for_timeout(300)
        print('rPlay during recitation -> smooth', await pg.evaluate("[localStorage.getItem('mk_rc_smooth'), window.__RECITE._audio().paused]"))
        print('errors', errs); await b.close()
asyncio.run(main())
