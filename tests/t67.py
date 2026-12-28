import asyncio, json
from playwright.async_api import async_playwright
import sys; sys.path.insert(0,'/home/claude/tests'); from mp3mock import mp3 as MP3
TIM=[{"ayah":i,"start_time":(i-1)*2500,"end_time":i*2500} for i in range(1,12)]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2)
        async def mp3(route): await route.fulfill(path='/home/claude/tests/silent30.mp3',headers={'content-type':'audio/mpeg','access-control-allow-origin':'*'})
        async def tim(route): await route.fulfill(body=json.dumps(TIM),headers={'content-type':'application/json','access-control-allow-origin':'*'})
        await ctx.route('https://cdn.mp3quran.net/**',MP3); await ctx.route('https://www.mp3quran.net/**',tim)
        await ctx.add_init_script("localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_view','big');localStorage.setItem('cycle_start','2026-12-22');")
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1200)
        await pg.evaluate("window.__MK.openPage(2)"); await pg.wait_for_timeout(2500)
        await pg.evaluate("document.getElementById('rPlay').click()"); await pg.wait_for_timeout(500)
        print('scroll on:', await pg.evaluate("[document.getElementById('rPlay').textContent, document.getElementById('rPlay').className]"))
        await pg.evaluate("document.getElementById('rListen').click()"); await pg.wait_for_timeout(1500)
        S="[document.getElementById('rcN').textContent, document.getElementById('rcA').textContent, document.getElementById('rcPP').textContent, document.getElementById('rPlay').classList.contains('on'), document.getElementById('rListen').className, [].map.call(document.querySelectorAll('.aya-play'),function(x){return x.dataset.k})[0], document.getElementById('rcRep').innerText, document.getElementById('rcStop').innerText, document.getElementById('rcRate').innerText]"
        print('listen:', await pg.evaluate(S))
        await pg.wait_for_timeout(3000); print('after 3s:', await pg.evaluate(S))
        await pg.evaluate("document.getElementById('rcRep').click()"); await pg.wait_for_timeout(200)
        a0=await pg.evaluate("window.__RECITE._cur().a"); await pg.wait_for_timeout(5500); a1=await pg.evaluate("window.__RECITE._cur().a")
        print('repeat x3: ayah before',a0,'after 5.5s',a1, await pg.evaluate("document.getElementById('rcRep').innerText"))
        await pg.evaluate("document.getElementById('rcRep').click();document.getElementById('rcRep').click()")
        await pg.evaluate("document.getElementById('rcNext').click()"); await pg.wait_for_timeout(400); print('next:', await pg.evaluate("window.__RECITE._cur().a"))
        await pg.evaluate("document.getElementById('rcRate').click()"); print('rate:', await pg.evaluate("[window.__RECITE._audio().playbackRate, document.getElementById('rcRate').innerText]"))
        await pg.screenshot(path='t67_bar.png')
        await pg.evaluate("document.getElementById('rPlay').click()"); await pg.wait_for_timeout(400)
        print('scroll pauses audio:', await pg.evaluate("window.__RECITE._audio().paused"))
        await pg.evaluate("document.getElementById('rcX').click()"); await pg.wait_for_timeout(300)
        print('stopped bar hidden:', await pg.evaluate("document.getElementById('rcBar').hidden"))
        # ayah modal listen
        await pg.evaluate("window.__AYAH.open(2,5,2)"); await pg.wait_for_timeout(600)
        await pg.evaluate("document.getElementById('ayListen').click()"); await pg.wait_for_timeout(1500)
        print('from ayah:', await pg.evaluate("window.__RECITE._cur() && window.__RECITE._cur().a"), await pg.evaluate("document.getElementById('rcA').textContent"))
        print('errors', errs); await b.close()
asyncio.run(main())
