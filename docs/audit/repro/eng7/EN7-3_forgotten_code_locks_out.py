#!/usr/bin/env python3
"""EN7-3 — A forgotten lock code leaves no way back to one's khatma.
Steps: on day 2 the app itself proposes «احمِ ختمتك» (green button «إنشاء الرمز الآن»). Create a code without a hint, reopen, type wrong codes.
Expected: some way out (forgotten-code help, copy/save a backup, or a delayed reset).
Actual: only an input and «فتح»; nothing else is reachable; clearing the browser data (= losing everything) is the only exit.
Usage: script.py [baseURL ...]"""
import asyncio, sys
from playwright.async_api import async_playwright
URLS = sys.argv[1:] or ['http://localhost:9236/']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for u in URLS:
            for rep in range(3):
                c = await b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
                await c.add_init_script("localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_tip_inst','9e15');if(!localStorage.cycle_start)localStorage.setItem('cycle_start','2026-12-27')")
                g = await c.new_page(); await g.goto(u); await g.wait_for_timeout(1200)
                await g.evaluate("window.__LOCK.setCode('1948','')"); await g.reload(); await g.wait_for_timeout(1200)
                for i in range(6): await g.fill('#lkIn', 'wrong%d' % i); await g.tap('#lkGo'); await g.wait_for_timeout(350)
                r = await g.evaluate("""()=>{var v=[...document.querySelectorAll('button,a,input,summary')].filter(e=>{var r=e.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>innerHeight)return 0;var t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return t&&(e===t||e.contains(t))}).map(e=>e.id||e.innerText);return {reachable:v,msg:document.getElementById('lkMsg').textContent,text:document.getElementById('lockOv').innerText}}""")
                ok = set(r['reachable']) <= {'lkIn', 'lkGo'}
                print(u, rep + 1, 'REPRODUCED' if ok else 'NOT REPRODUCED', r)
                if rep == 0: await g.screenshot(path='/tmp/claude-0/s/785542743540/scratchpad/audit/eng7/shots/lock.png')
                await c.close()
        await b.close()
asyncio.run(main())
