#!/usr/bin/env python3
"""V1 (engineer 7, independent). Real UI only, one simulated day at a time, a user who ONLY presses «تمّ».
Days 1,2 done; day 3 missed; days 4..N done, each on its own day (page reloaded). Next day: catch up day 3.
paths: end = delay line > «ابدأ الاستدراك» > button at the end of the ward; grid = tap day 3 > «تمّ هذا الورد»; mark = same reader, bookmark only
usage: v1.py port N path [reps]"""
import asyncio, sys, json, re
from datetime import date, timedelta
from playwright.async_api import async_playwright
PORT, N, PATH = sys.argv[1], int(sys.argv[2]), sys.argv[3]; REPS = int(sys.argv[4]) if len(sys.argv) > 4 else 3
OUT = '/tmp/claude-0/s/785542743540/scratchpad/audit/verify/eng7/'
S = """()=>{var c=JSON.parse(localStorage.completed_pages||'{}'),d=Object.keys(c).filter(k=>c[k].length).map(k=>+k.slice(4)).sort((a,b)=>a-b);
return {days:document.getElementById('sDays').textContent,pages:document.getElementById('sPages').textContent,streak:document.getElementById('sStreak').textContent,done:d.join(','),rec:JSON.parse(localStorage.mk_rec||'null')&&JSON.parse(localStorage.mk_rec).page,lag:document.getElementById('wLagLine').hidden?document.getElementById('wBarT').textContent:document.getElementById('wLagLine').innerText.replace(/\\n/g,' '),act:Object.values(JSON.parse(localStorage.mk_act||'{}')).map(x=>x.p||0).join('/')}}"""
D0 = date(2026, 12, 1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for rep in range(REPS):
            c = await b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
            await c.add_init_script("localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_tip_inst','9e15');localStorage.setItem('mk_inv_w','1');localStorage.setItem('mk_tip_bk','9e15');if(!localStorage.cycle_start)localStorage.setItem('cycle_start','2026-12-01')")
            g = await c.new_page(); errs = []; g.on('pageerror', lambda e: errs.append(str(e)))
            async def day(n):
                await g.clock.set_fixed_time(f'{D0+timedelta(days=n-1)}T17:30:00Z'); await g.goto(f'http://localhost:{PORT}/'); await g.wait_for_function("window.__MK && document.querySelectorAll('#dayGrid .dcell').length==30 && document.getElementById('sDays')"); await g.wait_for_timeout(500)
            async def ok():
                await g.wait_for_selector('#dnYes'); t = await g.locator('#mBody').inner_text(); await g.wait_for_selector('#dnYes:not([disabled])'); await g.tap('#dnYes'); await g.wait_for_timeout(500); return t
            for n in range(1, N + 1):
                if n == 3: continue
                await day(n); await g.tap('#btnDone'); await ok()
            await day(N + 1); s0 = await g.evaluate(S); warn = ''
            if PATH == 'grid':
                await g.locator('#dayGrid [data-d="3"]').tap(); await g.wait_for_timeout(400); btn = await g.locator('#btnDone').inner_text(); await g.tap('#btnDone'); warn = await ok()
            else:
                await g.tap('#wLagLine'); await g.wait_for_timeout(300); warn = 'SHEET: ' + await g.locator('#mBody').inner_text(); await g.tap('#lgGo'); await g.wait_for_selector('#rBody .aya'); await g.wait_for_timeout(1200)
                if PATH == 'end': btn = await g.locator('#rDone').inner_text(); await g.locator('#rDone').scroll_into_view_if_needed(); await g.wait_for_timeout(300); await g.locator('#rDone').tap(); warn += ' || DIALOG: ' + await ok()
                else:
                    btn = 'bookmark'; await g.evaluate("document.querySelector('.qpage[data-p=\"44\"]').scrollIntoView()"); await g.wait_for_timeout(700); await g.tap('#rEdge'); await g.wait_for_timeout(500); await g.tap('#rRec'); await g.wait_for_timeout(500)
                    if await g.locator('#cYes').count(): warn += ' || CONFIRM: ' + await g.locator('#mBody').inner_text(); await g.tap('#cYes'); await g.wait_for_timeout(400)
            ban = await g.evaluate("(document.getElementById('recBan')||{}).innerText"); s1 = await g.evaluate(S)
            print(f'== {PORT} N={N} {PATH} rep {rep+1}\n before', s0, '\n button', btn, '| texts:', re.sub(r'\s+', ' ', warn), '\n banner', re.sub(r'\s+', ' ', ban or ''), '\n after ', s1, '\n LOST later wards:', len(set(s0['done'].split(',')) - set(s1['done'].split(','))), errs, flush=True)
            if rep == 0: await g.screenshot(path=OUT + f'v1_{PORT}_{PATH}.png')
            # undo: rep1 banner (at once) ; rep2 after reload, from the log ; rep3 after k more records
            await g.evaluate("document.getElementById('rClose').click()") if PATH == 'mark' else None
            if rep == 0:
                await g.wait_for_timeout(1500); await g.evaluate("document.getElementById('recBanUndo').click()"); how = 'banner'; await g.wait_for_timeout(300)
            else:
                if rep == 2:
                    for n in range(N + 1, N + 7):
                        await day(n); await g.evaluate("(k)=>__MK.openPage(k)", 62 + (n - N)); await g.wait_for_timeout(1500); await g.tap('#rEdge'); await g.wait_for_timeout(500); await g.tap('#rRec'); await g.wait_for_timeout(400)
                    how = '6 records later'; await day(N + 7)
                else: how = 'after reload'; await day(N + 1)
                await g.locator('#btnResume').tap(); await g.wait_for_timeout(400)
                if not await g.locator('#rcUndo').count(): print(' log window has no undo button:', re.sub(r'\s+', ' ', await g.locator('#mBody').inner_text())[:200])
            k = 0; direct = how == 'banner' and not await g.locator('#unYes').count()
            if direct: k = 1; print(' banner undo acts at once, no window')
            while k < 12 and not direct:
                if how != 'banner' or k:
                    if not await g.locator('#rcUndo').count():
                        await g.evaluate("__MK.closeModal()"); await g.locator('#btnResume').tap(); await g.wait_for_timeout(300)
                    if not await g.locator('#rcUndo').count(): break
                    await g.tap('#rcUndo')
                await g.wait_for_selector('#unYes'); t = await g.locator('#mBody').inner_text(); await g.wait_for_selector('#unYes:not([disabled])'); await g.tap('#unYes'); await g.wait_for_timeout(400); k += 1; s2 = await g.evaluate(S)
                if s2['done'] == s0['done'] or how == 'banner' or how == 'after reload': break
            s2 = await g.evaluate(S); print(' undo', how, 'x', k, '->', s2, 'equal to before:', {q: s2[q] == s0[q] for q in ('done', 'pages', 'rec')}, flush=True); await c.close()
        await b.close()
asyncio.run(main())
