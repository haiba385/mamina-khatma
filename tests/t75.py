import asyncio, json
from playwright.async_api import async_playwright
P=["fajr","dhuhr","asr","maghrib","isha"]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':390,'height':844})
        comp=json.dumps({"day_1":P,"day_2":P})
        await ctx.add_init_script("""localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_tip_inst',String(Date.now()+9e9));
          Object.defineProperty(navigator,'standalone',{get:function(){return true}}); window.vai=true;""")
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(5500)
        q=await pg.evaluate("JSON.stringify((window.vaq||[]).map(function(x){return [x[0], typeof x[1]==='object'?x[1]:'fn']}))")
        print('vaq:', q, 'flag:', await pg.evaluate("!!localStorage.getItem('mk_inst_sent')"))
        await pg.reload(); await pg.wait_for_timeout(5000)
        print('vaq after reload:', await pg.evaluate("JSON.stringify((window.vaq||[]).filter(function(x){return x[0]==='pageview'}))"))
        # share invite after 3rd wird
        await pg.evaluate("localStorage.setItem('completed_pages', %s); var d=new Date(Date.now()-2*864e5); localStorage.setItem('cycle_start', d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'))" % json.dumps(json.dumps({"day_1":P,"day_2":P}))); await pg.reload(); await pg.wait_for_timeout(1500)
        print('btnDone:', await pg.evaluate("document.getElementById('btnDone').textContent"))
        await pg.evaluate("document.getElementById('btnDone').click()"); await pg.wait_for_timeout(1700); print('confirm:', await pg.evaluate("document.getElementById('mTitle').textContent+' | yes disabled='+document.getElementById('dnYes').disabled")); await pg.evaluate("document.getElementById('dnYes').click()"); await pg.wait_for_timeout(9500)
        print('invite:', await pg.evaluate("[document.getElementById('modal').hidden, document.getElementById('mTitle').textContent]"))
        await pg.screenshot(path='t75_invite.png')
        await pg.evaluate("document.getElementById('invNo').click()"); await pg.wait_for_timeout(300)
        print('errors', errs); await b.close()
asyncio.run(main())
