import asyncio, json, sys
sys.path.insert(0,'/home/claude/tests')
from mp3mock import mp3 as MP3
from playwright.async_api import async_playwright
TIM=[{"ayah":i,"start_time":(i-1)*2500,"end_time":i*2500} for i in range(1,12)]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2)
        async def tim(route): await route.fulfill(body=json.dumps(TIM),headers={'content-type':'application/json','access-control-allow-origin':'*'})
        await ctx.route('https://cdn.mp3quran.net/**',MP3); await ctx.route('https://www.mp3quran.net/**',tim)
        await ctx.add_init_script("localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_view','big');localStorage.setItem('cycle_start','2026-12-22');")
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(2500)
        await pg.reload(); await pg.wait_for_timeout(2000)   # SW controls page
        print('sw controlled:', await pg.evaluate("!!navigator.serviceWorker.controller"))
        await pg.evaluate("window.__MK.openPage(2)"); await pg.wait_for_timeout(2500)
        await pg.evaluate("window.__OFFL.choose()"); await pg.wait_for_timeout(500)
        print('options:', await pg.evaluate("[].map.call(document.querySelectorAll('.ofl-opts [data-o]'),function(b){return b.textContent.trim()})"))
        await pg.screenshot(path='t68_choose.png')
        await pg.evaluate("document.querySelector('[data-o=s]').click()"); await pg.wait_for_timeout(2500)
        print('progress:', await pg.evaluate("document.getElementById('oflT') && document.getElementById('oflT').textContent"))
        print('saved list:', await pg.evaluate("JSON.parse(localStorage.mk_offl||'[]').map(function(g){return [g.label,g.urls.length,g.bytes]})"))
        await pg.evaluate("document.getElementById('mClose').click()")
        await ctx.unroute('https://cdn.mp3quran.net/**'); await ctx.unroute('https://www.mp3quran.net/**')
        await ctx.set_offline(True)
        await pg.evaluate("window.__RECITE.start(2,5)"); await pg.wait_for_timeout(3000)
        print('offline play:', await pg.evaluate("(function(){var a=window.__RECITE._audio();return a?[Math.round(a.currentTime*10)/10,a.paused,a.error&&a.error.code]:'no audio'})()"), await pg.evaluate("document.getElementById('rcA').textContent"), await pg.evaluate("document.getElementById('rcRetry').hidden"))
        await pg.evaluate("window.__RECITE.stop()")
        await pg.evaluate("window.__OFFL.manage()"); await pg.wait_for_timeout(500)
        print('manage:', await pg.evaluate("document.getElementById('mBody').innerText.replace(/\\n+/g,' | ').slice(0,200)"))
        await pg.screenshot(path='t68_manage.png')
        print('errors', errs); await b.close()
asyncio.run(main())
