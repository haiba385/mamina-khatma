import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2)
        await ctx.add_init_script("localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('cycle_start','2026-12-22');")
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1200)
        await pg.evaluate("document.querySelector('[data-tab=adhkar]').click()"); await pg.wait_for_timeout(1200)
        info=await pg.evaluate("[].map.call(document.querySelectorAll('#adkList .dk'),function(d){return [d.dataset.k,(d.querySelector('.dk-cnt')||{}).textContent,/^1\\d\\d /.test((d.querySelector('.dk-cnt')||{}).textContent||'')]}).filter(function(x){return x[2]||x[0]==='0'||x[0]==='1'})")
        print('items with skip / first:', info[:6])
        one=await pg.evaluate("(function(){var L=[].slice.call(document.querySelectorAll('#adkList .dk'));for(var i=0;i<L.length;i++){if((L[i].querySelector('.dk-cnt')||{}).textContent==='مرة واحدة')return L[i].dataset.k}})()")
        print('count-1 item', one)
        await pg.evaluate("document.querySelector('#adkList .dk[data-k=\"%s\"]').click()"%one); await pg.wait_for_timeout(300)
        print('after tap: done', await pg.evaluate("document.querySelector('#adkList .dk[data-k=\"%s\"]').className"%one), 'undo btn', await pg.evaluate("(__DK.sheet(%s),!!document.getElementById('dksUndo'))"%one))
        await pg.evaluate("document.getElementById('dksUndo').click();document.getElementById('mClose').click()"); await pg.wait_for_timeout(300)
        print('after undo:', await pg.evaluate("document.querySelector('#adkList .dk[data-k=\"%s\"]').className"%one))
        sk=await pg.evaluate("([].filter.call(document.querySelectorAll('#adkList .dk'),function(d){return /^1\\d\\d /.test((d.querySelector('.dk-cnt')||{}).textContent||'')})[0]||{dataset:{}}).dataset.k||null")
        print('skip item', sk)
        if sk:
            await pg.evaluate("__DK.sheet(+([].filter.call(document.querySelectorAll('#adkList .dk'),function(d){return /^1\\d\\d /.test((d.querySelector('.dk-cnt')||{}).textContent||'')})[0]||{dataset:{}}).dataset.k);document.getElementById('dksSkip').click()"); await pg.wait_for_timeout(500)
            print('after skip:', await pg.evaluate("document.querySelector('#adkList .dk[data-k=\"%s\"]').className"%sk), await pg.evaluate("document.getElementById('adkCount').textContent"))
            await pg.evaluate("document.querySelector('#adkList .dk[data-k=\"%s\"]').scrollIntoView({block:'center'})"%sk); await pg.wait_for_timeout(200)
            await pg.screenshot(path='t69_skip.png')
            await pg.evaluate("__DK.sheet(+document.querySelector('.dk.defer').dataset.k);document.getElementById('dksBack').click()"); await pg.wait_for_timeout(300)
            print('after unskip:', await pg.evaluate("document.querySelector('#adkList .dk[data-k=\"%s\"]').className"%sk), await pg.evaluate("document.getElementById('adkCount').textContent"))
        print('errors', errs); await b.close()
asyncio.run(main())
