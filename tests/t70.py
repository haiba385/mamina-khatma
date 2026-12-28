import asyncio, datetime
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for d in ['2026-12-22T09:00:00','2027-01-25T09:00:00','2027-03-01T09:00:00']:
            ctx=await b.new_context(viewport={'width':390,'height':844})
            await ctx.add_init_script("localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('cycle_start','2026-12-10');")
            pg=await ctx.new_page()
            await pg.clock.install(time=datetime.datetime.fromisoformat(d))
            await pg.goto('http://localhost:8766/'); await pg.clock.run_for(1500)
            await pg.evaluate("document.getElementById('btnSettings').click()"); await pg.clock.run_for(400)
            await pg.evaluate("document.getElementById('bResched').click()"); await pg.clock.run_for(400)
            print(d[:10], await pg.evaluate("[].map.call(document.querySelectorAll('.sch-opt b, .sch-opt strong, .sch-opt'),function(x){return x.innerText.split('\\n')[0]}).slice(0,3)"))
            await ctx.close()
        await b.close()
asyncio.run(main())
