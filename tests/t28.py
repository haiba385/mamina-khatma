import asyncio, json, datetime
from playwright.async_api import async_playwright
KF='/home/claude/ext/kfg/repo/warsh/'
def iso(n): return (datetime.date.today()-datetime.timedelta(days=n)).isoformat()
async def setup(p, init):
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
    ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2)
    async def cdn(route):
        u=route.request.url
        if u.endswith('warshData_v10.json'): await route.fulfill(path=KF+'data/warshData_v10.json',headers={'access-control-allow-origin':'*'})
        elif u.endswith('.woff2'): await route.fulfill(path=KF+'font/warsh.10.woff2',headers={'access-control-allow-origin':'*','content-type':'font/woff2'})
        else: await route.abort()
    await ctx.route('https://cdn.jsdelivr.net/**',cdn)
    srcs=[]
    async def hm(r): srcs.append(r.request.url); await r.fulfill(path='/home/claude/tests/s.mp3',headers={'content-type':'audio/mpeg'})
    await ctx.route('https://www.hisnmuslim.com/**',hm)
    await ctx.add_init_script("if(!sessionStorage.s){localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');"+init+";sessionStorage.s=1}")
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    return b,pg,errs,srcs
async def state(pg):
    return await pg.evaluate("""({day:document.getElementById('wardDay').textContent,label:document.getElementById('wardLabel').textContent,lag:document.getElementById('wBarT').textContent,
      today:[].map.call(document.querySelectorAll('.dcell.today'),function(x){return x.dataset.d}).join(','),
      missed:[].map.call(document.querySelectorAll('.dcell.missed'),function(x){return x.dataset.d}).join(','),
      go:document.getElementById('wLagGo').hidden?'':document.getElementById('wLagGo').textContent})""")
async def main():
    async with async_playwright() as p:
        done={'day_%d'%i:['prayer_0','prayer_1','prayer_2','prayer_3','prayer_4'] for i in range(1,28)}
        # A : début il y a 33 jours (34e jour), 27 jours faits
        b,pg,errs,_=await setup(p,"localStorage.setItem('cycle_start','%s');localStorage.setItem('completed_pages',%s)"%(iso(33),json.dumps(json.dumps(done))))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1200)
        print('A overdue:', await state(pg))
        await pg.click('#btnSettings'); await pg.wait_for_timeout(300)
        print('A info:', await pg.inner_text('#cInfo'))
        await pg.click('#cQuick [data-cq="hm"]'); await pg.wait_for_timeout(300)
        print('A hijri month start ->', await pg.evaluate("localStorage.cycle_start"), '|', await pg.inner_text('#cInfo'))
        await pg.click('#cQuick [data-cq="hp"]'); await pg.wait_for_timeout(300)
        print('A previous hijri month ->', await pg.evaluate("localStorage.cycle_start"), '|', await pg.inner_text('#cInfo'))
        print('A progress kept:', len(json.loads(await pg.evaluate("localStorage.completed_pages"))))
        print('A section title:', await pg.evaluate("[].map.call(document.querySelectorAll('.set-sec h3, .set-sec summary, .set-sec .set-t'),function(x){return x.textContent}).join(' | ')"))
        print('errors A:', errs); await b.close()
        # B : jour 3
        b,pg,errs,_=await setup(p,"localStorage.setItem('cycle_start','%s')"%iso(2))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1200)
        print('B day3:', await state(pg)); print('errors B:', errs); await b.close()
        # C : début dans 2 jours
        b,pg,errs,_=await setup(p,"localStorage.setItem('cycle_start','%s')"%iso(-2))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1200)
        print('C future:', await state(pg)); print('errors C:', errs); await b.close()
        # D : أذكار خاصة + audio
        b,pg,errs,srcs=await setup(p,"")
        await pg.goto('http://localhost:8766/#adhkar'); await pg.wait_for_timeout(1500)
        await pg.click('[data-adk="m"]'); await pg.wait_for_timeout(600)
        n0=await pg.evaluate("document.querySelectorAll('#adkList .dk').length")
        await pg.evaluate("__DK.sheet(1);document.getElementById('dksPlay').click()"); await pg.wait_for_timeout(1200)
        print('D audio ayat al-kursi src:', srcs[-1:] , '| toast:', await pg.evaluate("document.getElementById('toast').hidden?'':document.getElementById('toast').textContent"))
        if await pg.locator('#apStop').is_visible(): await pg.click('#apStop')
        await pg.click('#adkAdd'); await pg.wait_for_timeout(300)
        await pg.fill('#owX','اللهم صل على محمد'); await pg.fill('#owC','3'); await pg.fill('#owP','1'); await pg.click('#owOk'); await pg.wait_for_timeout(500)
        await pg.click('#adkAdd'); await pg.wait_for_timeout(300)
        await pg.fill('#owX','حسبي الله لا إله إلا هو'); await pg.fill('#owC','7'); await pg.fill('#owP','3'); await pg.click('#owT [data-t="me"]'); await pg.click('#owOk'); await pg.wait_for_timeout(500)
        first=await pg.evaluate("[].slice.call(document.querySelectorAll('#adkList .dk')).slice(0,4).map(function(x){return x.querySelector('.dk-no').textContent+':'+x.querySelector('.dk-text').textContent.slice(0,18)+(x.classList.contains('dk-own')?'*':'')}).join(' || ')")
        print('D morning first 4:', first, '| count', n0, '->', await pg.evaluate("document.querySelectorAll('#adkList .dk').length"))
        for i in range(3): await pg.click('#adkList .dk[data-k="0"] .dk-text'); await pg.wait_for_timeout(150)
        print('D own done:', await pg.evaluate("document.querySelector('#adkList .dk[data-k=\"0\"]').classList.contains('done')"), '| head:', await pg.inner_text('#adkCount'), '| state:', await pg.evaluate("JSON.stringify(JSON.parse(localStorage.mk_adhkar).m)"))
        await pg.click('[data-adk="e"]'); await pg.wait_for_timeout(500)
        print('D evening pos3:', await pg.evaluate("(function(x){return x.querySelector('.dk-text').textContent+(x.classList.contains('dk-own')?'*':'')})(document.querySelector('#adkList .dk[data-k=\"2\"]'))"))
        await pg.evaluate("__DK.sheet(2);document.getElementById('dksEdit').click()"); await pg.wait_for_timeout(300)
        print('D edit form pos/count:', await pg.input_value('#owP'), await pg.input_value('#owC'))
        await pg.click('#owDel'); await pg.wait_for_timeout(200); await pg.click('#cYes'); await pg.wait_for_timeout(400)
        print('D after delete own:', await pg.evaluate("localStorage.mk_adk_custom"), '| evening dk-own:', await pg.evaluate("document.querySelectorAll('#adkList .dk-own').length"))
        await pg.click('[data-adk="m"]'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='/home/claude/tests/t28_adk.png')
        await pg.click('#btnSettings') if await pg.locator('#btnSettings').is_visible() else None
        print('errors D:', errs); await b.close()
asyncio.run(main())
