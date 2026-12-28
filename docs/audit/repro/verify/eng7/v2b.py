#!/usr/bin/env python3
"""V2 complement: (a) ✕ on the adhan window: does the sound stop? (b) a tap on the right / left part of «إيقاف الأذان» in prayer mode;
(c) if the microphone hears the adhan itself («الله أكبر الله أكبر», simulated transcript), what does prayer mode do?   usage: v2b.py port"""
import re, asyncio, sys
port = sys.argv[1]; src = open(__file__.replace('v2b.py', 'v2.py')).read()
sys.argv = ['v2.py', port, 'isha', 'read', '1']
head = src.split('async def main')[0]; exec(head)
body = src.split('async def main():\n')[1].split('            await g.wait_for_timeout(600); s1')[0]
tail = """
            see = lambda: g.evaluate(SEE)
            if case == 'x': await g.tap('#mClose')
            elif case in ('right', 'left'):
                q = await g.evaluate("(()=>{var r=document.getElementById('ptStop').getBoundingClientRect();return [r.left,r.width,r.top+r.height/2]})()"); await g.touchscreen.tap(q[0] + q[1] * (.8 if case == 'right' else .2), q[2])
            else: await g.wait_for_timeout(3500); await say(T + ' الله أكبر الله أكبر')
            await g.wait_for_timeout(1800); print(port, case, rep + 1, await see(), flush=True); await c.close()
        await b.close()
"""
def ind(s): return s
body = body.replace('for rep in range(REPS):', 'for case, rep in [(k, r) for k in ("x", "right", "left", "adhan heard") for r in range(3)]:')
exec('async def main():\n' + body + tail); asyncio.run(main())
