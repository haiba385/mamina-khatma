#!/usr/bin/env python3
"""EN7-1 — A late NEW khatma: the first «تمّ ورد اليوم» (or the first bookmark) marks every missed day as read.
Steps (as a new user): first launch -> welcome -> «من أول شهر … (30 يوما)» (the app announces a delay "تستدركه")
 -> A: «✓ تمّ ورد اليوم» -> wait 1.5 s -> «نعم، قرأته كاملا» (dialog asks ONLY about today's ward)
 -> B: «اقرأ الورد» -> edge tab -> bookmark button, at the first ayah of today's ward (nothing read yet)
Expected: only today's ward (A) / nothing (B) counted; the missed days stay missed.
Actual: all previous days become complete, the delay line disappears.
Usage: script.py [baseURL ...]   (needs a Hijri day > 1; the clock is fixed to 2026-12-28 = 19 Rajab 1448)"""
import asyncio, sys
from playwright.async_api import async_playwright
URLS = sys.argv[1:] or ['http://localhost:9236/']
S = """()=>({pages:JSON.parse(localStorage.mk_read||'[]').length,
 days:Object.values(JSON.parse(localStorage.completed_pages||'{}')).filter(x=>x&&x.length).length,
 day:document.getElementById('wardDay').textContent, lag:(document.getElementById('wLagLine').hidden?'(no delay line) '+document.getElementById('wBarT').textContent:document.getElementById('wLagLine').innerText)})"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); bad = 0
        for u in URLS:
            for way in 'AB':
                for rep in range(3):
                    c = await b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
                    g = await c.new_page(); await g.clock.install(time='2026-12-28T10:00:00Z'); await g.goto(u)
                    await g.wait_for_selector('#wlNext'); await g.tap('#wlNext'); await g.locator('.sch-opt').nth(1).tap()
                    await g.tap('#wlSkip'); await g.tap('#wlDone'); await g.wait_for_timeout(500); s0 = await g.evaluate(S)
                    if way == 'A':
                        await g.tap('#btnDone'); t = await g.locator('#mBody').inner_text(); await g.wait_for_timeout(1700); await g.tap('#dnYes')
                    else:
                        t = ''; await g.tap('#btnRead'); await g.wait_for_timeout(2500); await g.tap('#rEdge'); await g.wait_for_timeout(500); await g.tap('#rRec')
                    await g.wait_for_timeout(700); s1 = await g.evaluate(S)
                    r = s1['days'] > (1 if way == 'A' else 0); bad += r
                    print(u, way, rep + 1, 'REPRODUCED' if r else 'NOT REPRODUCED', '\n  before', s0, '\n  dialog', t.replace('\n', ' ')[:110], '\n  after ', s1); await c.close()
        await b.close(); print('RESULT:', 'REPRODUCED' if bad else 'NOT REPRODUCED', bad)
asyncio.run(main())
