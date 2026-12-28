import asyncio, json
from playwright.async_api import async_playwright
KF='/home/claude/ext/kfg/repo/warsh/'
ARCH=[{"id":1,"month":"جمادى الأولى","year":1448,"completedPages":600,"totalPages":600,"dateArchived":"2026-11-12T10:00:00Z","manuallyAdded":True},
      {"id":2,"month":"جمادى الأولى","year":1448,"startDate":"2026-10-23","completedPages":604,"totalPages":604,"dateArchived":"2026-11-20T10:00:00Z"},
      {"id":3,"month":"جمادى الآخرة","year":1448,"startDate":"2026-11-20","completedPages":604,"totalPages":604,"dateArchived":"2026-12-19T10:00:00Z"}]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':390,'height':700})
        await ctx.route('https://cdn.jsdelivr.net/**',lambda r: r.abort())
        await ctx.add_init_script("localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('archived_khatmas',"+json.dumps(json.dumps(ARCH,ensure_ascii=False))+");}")
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1000)
        fn=await pg.evaluate("Object.keys(window.__MK||{}).filter(function(k){return /arch/i.test(k)})")
        print('api',fn)
        await pg.evaluate("(document.getElementById('btnArchive')||document.querySelector('[data-act=archive]')).click()")
        await pg.wait_for_timeout(500)
        print(await pg.evaluate("document.getElementById('mTitle').textContent"))
        for t in await pg.evaluate("[].map.call(document.querySelectorAll('#mBody .arch-item'),function(x){return x.innerText.replace(/\\n+/g,' | ')})"): print(' -',t)
        await pg.evaluate("document.querySelector('.modal-box').scrollTop=9999"); await pg.wait_for_timeout(200)
        print('head visible after scroll:', await pg.evaluate("(function(){var r=document.getElementById('mTitle').getBoundingClientRect(),b=document.querySelector('.modal-box').getBoundingClientRect();return r.top>=b.top-1 && r.bottom<=b.bottom && document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)&&document.getElementById('mTitle').contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))})()"))
        await pg.screenshot(path='t56_list.png')
        # edit the oldest (id 1)
        await pg.evaluate("document.querySelector('[data-edit=\"1\"]').click()"); await pg.wait_for_timeout(300)
        await pg.fill('#afName','ختمة جمادى الأولى (الأولى)'); await pg.fill('#afStart','2026-10-13'); await pg.fill('#afEnd','2026-11-11')
        await pg.evaluate("document.getElementById('afEnd').dispatchEvent(new Event('input'))")
        print('info:', await pg.evaluate("document.getElementById('afInfo').textContent"))
        await pg.screenshot(path='t56_edit.png')
        await pg.evaluate("document.getElementById('afOk').click()"); await pg.wait_for_timeout(400)
        for t in await pg.evaluate("[].map.call(document.querySelectorAll('#mBody .arch-item'),function(x){return x.innerText.replace(/\\n+/g,' | ')})"): print(' *',t)
        # add new
        await pg.evaluate("document.getElementById('aNew').click()"); await pg.wait_for_timeout(300)
        await pg.fill('#afStart','2026-09-23'); await pg.evaluate("document.getElementById('afStart').dispatchEvent(new Event('change'))")
        await pg.fill('#afEnd','2026-10-21')
        print('auto month:', await pg.evaluate("[document.getElementById('afMonth').value, document.getElementById('afYear').value]"))
        await pg.evaluate("document.getElementById('afOk').click()"); await pg.wait_for_timeout(400)
        print('count', await pg.evaluate("document.getElementById('mTitle').textContent"))
        print('stored', await pg.evaluate("JSON.parse(localStorage.archived_khatmas).map(function(k){return [k.id>10?'new':k.id,k.name||'',k.startDate||'',k.endDate||'',k.completedPages,k.totalPages].join(',')})"))
        print('errors',errs); await b.close()
asyncio.run(main())
