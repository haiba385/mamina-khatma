import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg=await b.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.add_init_script("localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never')")
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1500)
        r=await pg.evaluate("""(function(){var q=window.vaq||[];var f=q.filter(function(x){return x[0]==='beforeSend'})[0];if(!f)return 'no beforeSend';return f[1]({type:'pageview',url:'http://localhost:8766/?x=1#about'}).url})()""")
        print('beforeSend ->', r)
        await pg.evaluate("document.querySelector('[data-about]').click()"); await pg.wait_for_timeout(400)
        print('privacy:', await pg.evaluate("[...document.querySelectorAll('.ab-small p')][0].textContent.slice(0,120)"))
        print('version:', await pg.evaluate("window.__MK.version"), 'errors', errs); await b.close()
asyncio.run(main())
