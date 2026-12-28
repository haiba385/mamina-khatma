import asyncio, datetime
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)
        await ctx.add_init_script("localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('cycle_start','2026-12-22');localStorage.setItem('mk_tip_inst',String(Date.now()+9e9));")
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.clock.install(time=datetime.datetime(2026,12,23,10,0,0))
        await pg.goto('http://localhost:8766/'); await pg.clock.run_for(1500)
        await pg.evaluate("document.querySelector('[data-tab=adhkar]').click()"); await pg.clock.run_for(1500)
        cnt=lambda k: pg.evaluate("(function(){var a=JSON.parse(localStorage.mk_adhkar);var st=a.m;return JSON.stringify(st)})()")
        S="[document.getElementById('adkCount').textContent, (document.getElementById('adkCurT')||{}).textContent, (document.querySelector('.dk-active')||{dataset:{}}).dataset.k]"
        await pg.tap('#adkList .dk[data-k="0"] .dk-text'); await pg.clock.run_for(800)
        print('tap card0:', await pg.evaluate(S))
        # tap on another card (k=5) -> must count for active (k=1)
        await pg.evaluate("document.querySelector('#adkList .dk[data-k=\"5\"]').scrollIntoView({block:'center'})"); await pg.clock.run_for(300)
        await pg.tap('#adkList .dk[data-k="5"] .dk-text'); await pg.clock.run_for(300)
        print('tap card5 while active=1:', await pg.evaluate(S), await cnt(0))
        # tap on the header title area (non-button) 
        c0=await pg.evaluate("JSON.parse(localStorage.mk_adhkar).m['2']||0"); await pg.tap('#adkNote'); await pg.clock.run_for(300)
        print('tap note area counts for active 2:', c0, '->', await pg.evaluate("JSON.parse(localStorage.mk_adhkar).m['2']||0"))
        # choose other: banner button then tap card 3
        await pg.evaluate("document.getElementById('adkCurX').click()"); await pg.clock.run_for(200)
        await pg.evaluate("document.querySelector('#adkList .dk[data-k=\"3\"]').scrollIntoView({block:'center'})"); await pg.clock.run_for(200)
        await pg.tap('#adkList .dk[data-k="3"] .dk-text'); await pg.clock.run_for(300)
        print('chose 3:', await pg.evaluate(S))
        # skip a 100 item
        sk=await pg.evaluate("([].filter.call(document.querySelectorAll('#adkList .dk'),function(d){return /^1\\d\\d /.test((d.querySelector('.dk-cnt')||{}).textContent||'')})[0]||{dataset:{}}).dataset.k")
        await pg.evaluate("__DK.sheet(+([].filter.call(document.querySelectorAll('#adkList .dk'),function(d){return /^1\\d\\d /.test((d.querySelector('.dk-cnt')||{}).textContent||'')})[0]||{dataset:{}}).dataset.k);document.getElementById('dksSkip').click()"); await pg.clock.run_for(600)
        print('skipped',sk,'-> first dk in DOM:', await pg.evaluate("document.querySelector('#adkList .dk').dataset.k"), await pg.evaluate("document.querySelector('.dk-defhead').textContent"), await pg.evaluate(S))
        await pg.screenshot(path='t71_defer.png')
        # rotation guard
        await pg.set_viewport_size({'width':844,'height':390}); await pg.clock.run_for(100)
        before=await cnt(0)
        await pg.mouse.click(400,200); await pg.clock.run_for(100)
        print('tap during rotation ignored:', before==await cnt(0))
        await pg.clock.run_for(1000); await pg.mouse.click(400,200); await pg.clock.run_for(200)
        print('tap after rotation counted:', before!=await cnt(0))
        await pg.set_viewport_size({'width':390,'height':844}); await pg.clock.run_for(1000)
        # session change: evening -> morning list not deferred
        await pg.clock.fast_forward("06:30:00"); await pg.clock.run_for(500)
        await pg.evaluate("document.querySelector('[data-adk=m]').click()"); await pg.clock.run_for(500)
        print('morning list in evening, deferred header present:', await pg.evaluate("!!document.querySelector('.dk-defhead')"))
        print('errors', errs); await b.close()
asyncio.run(main())
