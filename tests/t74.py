import asyncio, datetime, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
        await ctx.add_init_script("localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_tip_inst',String(Date.now()+9e9));")
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.clock.install(time=datetime.datetime(2026,12,24,8,0,0))
        await pg.goto('http://localhost:8766/'); await pg.clock.run_for(1500)
        await pg.evaluate("document.querySelector('[data-tab=adhkar]').click()"); await pg.clock.run_for(1200)
        info=await pg.evaluate("""(function(){var r=[];document.querySelectorAll('#adkList .dk').forEach(function(d){var t=d.querySelector('.dk-top').textContent;var m=t.match(/(\\d+)\\s*مر/);r.push([+d.dataset.k, m?m[1]:'1', t.slice(0,40)])});return r})()""")
        print('items', info[:30])
        # first item with count>=11 and the next one
        k100=17; print("long k",k100)
        await pg.evaluate(f"document.querySelector('#adkList .dk[data-k=\"{k100}\"]').scrollIntoView({{block:'center'}})"); await pg.clock.run_for(200)
        await pg.tap(f'#adkList .dk[data-k="{k100}"] .dk-text'); await pg.clock.run_for(100)
        c=100
        for i in range(c+15):
            await pg.mouse.click(200,300); await pg.clock.run_for(30)
        await pg.clock.run_for(800)
        for i in range(5):
            await pg.mouse.click(200,300); await pg.clock.run_for(60)
        st=await pg.evaluate("JSON.parse(localStorage.mk_adhkar).m")
        print('state after overshoot:', {k:v for k,v in st.items()})
        print('banner:', await pg.evaluate("[document.getElementById('adkCurT').textContent, document.getElementById('adkCurX').textContent, document.getElementById('adkCur').className]"))
        await pg.tap('#adkCurX'); await pg.clock.run_for(500)
        print('after next:', await pg.evaluate("[document.getElementById('adkCurT').textContent, (document.querySelector('.dk-active')||{dataset:{}}).dataset.k]"))
        await pg.screenshot(path='t74_after.png')
        # short dhikr auto-advance (count<=10)
        # tasbih
        await pg.evaluate("document.querySelector('[data-tab=tasbih]').click()"); await pg.clock.run_for(800)
        g=await pg.evaluate("document.getElementById('tsbOf').textContent"); print('tsb goal text', g)
        for i in range(40):
            await pg.evaluate("document.getElementById('tsbTap').click()"); await pg.clock.run_for(40)
        print('tsb num', await pg.evaluate("document.getElementById('tsbNum').textContent"), 'pause:', await pg.evaluate("(document.getElementById('tsbPause')||{}).hidden"), await pg.evaluate("(document.getElementById('tsbPauseT')||{}).textContent"))
        await pg.clock.run_for(800); await pg.evaluate("document.getElementById('tsbPauseGo').click()"); await pg.clock.run_for(500)
        await pg.evaluate("document.getElementById('tsbTap').click()"); await pg.clock.run_for(100)
        print('after continue num', await pg.evaluate("document.getElementById('tsbNum').textContent"))
        print('errors', errs); await b.close()
asyncio.run(main())
