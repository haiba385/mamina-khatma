import asyncio
from playwright.async_api import async_playwright
UA_WA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/2.25.1'
UA_SAF='Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
async def run(p, ua, tag, welcomed=True):
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx=await b.new_context(viewport={'width':390,'height':844},user_agent=ua,has_touch=True,is_mobile=True,device_scale_factor=2)
    init="localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');" + ("localStorage.setItem('mk_welcomed','1');" if welcomed else "")
    await ctx.add_init_script(init)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1500)
    print(tag,'banner:', await pg.evaluate("(document.getElementById('igBanner')||{}).textContent||null"))
    if not welcomed:
        print(tag,'welcome title:', await pg.evaluate("document.getElementById('mTitle').textContent"))
        return b, pg, errs
    await pg.evaluate("document.querySelector('[data-about]').click()"); await pg.wait_for_timeout(500)
    await pg.screenshot(path=f't72_{tag}_about.png')
    await pg.evaluate("document.querySelector('#mBody .ab-ui').scrollIntoView()"); await pg.wait_for_timeout(200)
    await pg.screenshot(path=f't72_{tag}_ui.png')
    await pg.evaluate("document.querySelector('#mBody [data-install]').click()"); await pg.wait_for_timeout(500)
    print(tag,'install title:', await pg.evaluate("document.getElementById('mTitle').textContent"), 'warn:', await pg.evaluate("!!document.querySelector('.ig-warn')"), 'steps:', await pg.evaluate("document.querySelectorAll('.ig-step').length"), 'back:', await pg.evaluate("!!document.getElementById('igBack')"))
    await pg.screenshot(path=f't72_{tag}_inst.png')
    await pg.evaluate("document.querySelectorAll('.ig-step')[1].scrollIntoView()"); await pg.wait_for_timeout(200)
    await pg.screenshot(path=f't72_{tag}_inst2.png')
    await pg.evaluate("document.querySelector('[data-ig=and]').click()"); await pg.wait_for_timeout(200)
    print(tag,'android steps:', await pg.evaluate("document.querySelectorAll('.ig-step').length"))
    await pg.evaluate("document.querySelectorAll('.ig-step')[2].scrollIntoView()"); await pg.wait_for_timeout(200)
    await pg.screenshot(path=f't72_{tag}_and.png')
    await pg.evaluate("document.getElementById('igBack').click()"); await pg.wait_for_timeout(300)
    print(tag,'back ->', await pg.evaluate("document.getElementById('mTitle').textContent"))
    print(tag,'errors', errs); return b,pg,errs
async def main():
    async with async_playwright() as p:
        b,_,_=await run(p, UA_WA, 'wa'); await b.close()
        b,_,_=await run(p, UA_SAF, 'saf'); await b.close()
        b,pg,errs=await run(p, UA_SAF, 'new', welcomed=False)
        # skip to step 3
        await pg.evaluate("document.getElementById('wlNext').click()"); await pg.wait_for_timeout(300)
        await pg.screenshot(path='t72_new_1.png'); await b.close()
asyncio.run(main())
