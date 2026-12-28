#!/usr/bin/env python3
"""EN7-2 / EN7-4 / EN7-5 / EN7-6 — wrong taps and small habits of an elderly user.
 archive : mid-khatma (195 pages) -> «حفظ الختمة وبدء ختمة جديدة» -> «حفظ وبدء ختمة». Expected: a delay or an undo as for «تمّ ورد اليوم». Actual: position erased by 2 taps, no undo.
 leave   : read the ward (no bookmark) -> ✕ -> reopen. Expected: a question, or an offer to resume. Actual: reopens at page 1, no message.
 engine  : Quran engine chosen, «تابع هذه المرة بخدمة الهاتف». Expected: this time only. Actual: the stored choice becomes the phone service for good.
 far     : first ever bookmark, at page 400. Expected: confirmation (as for a far position). Actual: 399 pages and 19 days counted read at once (undo banner exists).
Usage: script.py [baseURL ...]"""
import asyncio, sys
from playwright.async_api import async_playwright
URLS = sys.argv[1:] or ['http://localhost:9236/']
I = "try{localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_tip_inst','9e15');if(!localStorage.cycle_start)localStorage.setItem('cycle_start','2026-12-28')}catch(e){}window.SpeechRecognition=window.webkitSpeechRecognition=function(){this.start=this.abort=this.stop=function(){}};"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        def say(u, n, ok, d): print(u, n, 'REPRODUCED' if ok else 'NOT REPRODUCED', d, flush=True)
        for u in URLS:
            for rep in range(3):
                async def new():
                    c = await b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True); await c.add_init_script(I); g = await c.new_page()
                    await g.clock.install(time='2026-12-28T10:00:00Z'); await g.goto(u); await g.wait_for_timeout(1300); return c, g
                c, g = await new(); await g.evaluate("__MK.recordAt('9:60',196)"); await g.wait_for_timeout(300)
                await g.evaluate("document.getElementById('btnArchiveNow').click()"); await g.wait_for_timeout(200); await g.tap('#cYes'); await g.wait_for_timeout(800)
                r = await g.evaluate("[localStorage.mk_rec,localStorage.mk_read,localStorage.mk_rec_log]"); say(u, 'archive', r[0] == 'null', r); await c.close()
                c, g = await new(); await g.tap('#btnRead'); await g.wait_for_timeout(1500); await g.mouse.move(200, 500)
                for _ in range(12): await g.mouse.wheel(0, 700); await g.wait_for_timeout(60)
                await g.wait_for_timeout(700); a = await g.evaluate("document.getElementById('rPage').textContent"); await g.tap('#rEdge'); await g.wait_for_timeout(400); await g.tap('#rClose'); await g.wait_for_timeout(500)
                m = await g.evaluate("[document.getElementById('modal').hidden,document.getElementById('toast').hidden]"); await g.reload(); await g.wait_for_timeout(1300); await g.tap('#btnRead'); await g.wait_for_timeout(1500)
                z = await g.evaluate("document.getElementById('rPage').textContent"); say(u, 'leave', a != z and m == [True, True], [a, 'reopened', z, 'silent', m]); await c.close()
                c, g = await new(); await g.evaluate("__MK.openPage(400)"); await g.wait_for_timeout(1500); await g.tap('#rEdge'); await g.wait_for_timeout(400); await g.tap('#rRec'); await g.wait_for_timeout(500)
                n = await g.evaluate("JSON.parse(localStorage.mk_read||'[]').length"); say(u, 'far', n > 300, n); await c.close()
                c, g = await new()
                if await g.evaluate("!!window.__QE"):
                    await g.evaluate("localStorage.setItem('mk_lt_eng','q');__PRAY.sheet()"); await g.wait_for_timeout(2500); await g.evaluate("document.getElementById('prGo').click()"); await g.wait_for_timeout(400)
                    t = await g.locator('#qeNo').inner_text(); await g.evaluate("document.getElementById('qeNo').click()"); await g.wait_for_timeout(300); e = await g.evaluate("localStorage.mk_lt_eng"); say(u, 'engine', e == 'b', [t, e])
                else: print(u, 'engine: not in this version')
                await c.close()
        await b.close()
asyncio.run(main())
