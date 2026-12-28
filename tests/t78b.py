import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True)
        await ctx.add_init_script("localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');")
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1500)
        await pg.evaluate("document.querySelector('#tabbar .tab[data-tab=adhkar]').click()"); await pg.wait_for_timeout(2500)
        A="(function(){var t=document.getElementById('tabbar'),c=document.getElementById('adkCur'),e=document.getElementById('adkEdge'),m=document.getElementById('adkMini');return {fs:document.body.classList.contains('adk-fs'),tab:getComputedStyle(t).opacity,cur:c?getComputedStyle(c).display:null,edge:e&&!e.hidden,mini:m&&!m.hidden?m.textContent:null}})()"
        # pick the dhikr with count 3 (3rd) like the screenshot
        k=await pg.evaluate("(function(){var x=[].filter.call(document.querySelectorAll('#adkList .dk'),function(d){return /3/.test((d.querySelector('.dk-pills')||{}).textContent||'')||d.querySelectorAll('.dk-pills i, .dk-pills span').length===3})[0]; if(!x) x=document.querySelectorAll('#adkList .dk')[2]; x.scrollIntoView({block:'center'}); return x.getAttribute('data-k')})()")
        await pg.wait_for_timeout(400); box=await pg.evaluate("(function(){var r=document.querySelector('#adkList .dk[data-k=\"%s\"]').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()" % k)
        await pg.mouse.click(box[0],box[1]); await pg.wait_for_timeout(500)
        print('B1 after choosing dhikr', k, await pg.evaluate(A)); await pg.screenshot(path='t78_adk_hidden.png')
        await pg.mouse.click(5,422); await pg.wait_for_timeout(500)
        print('B2 edge tap (expect shown, count unchanged):', await pg.evaluate(A)); await pg.screenshot(path='t78_adk_shown.png')
        await pg.wait_for_timeout(10600); print('B3 after 10s:', await pg.evaluate(A))
        await pg.mouse.click(200,300); await pg.wait_for_timeout(700); print('B4 tap counts:', await pg.evaluate(A))
        await pg.mouse.click(200,300); await pg.wait_for_timeout(700); await pg.mouse.click(200,300); await pg.wait_for_timeout(900); print('B5 after completing:', await pg.evaluate(A))
        print('errors', errs); await b.close()
asyncio.run(main())
