#!/usr/bin/env python3
"""V2 (engineer 7, independent). Fresh profile, nothing set for the adhan. Prayer mode through the real buttons, fake SpeechRecognition,
the page clock is installed 45 s before a prayer time and ticks normally. Adhan file: 30 s local mp3 (Wikimedia is blocked here).
usage: v2.py port prayer(isha|fajr|...) state(read|dark) [reps]"""
import asyncio, sys, json
from playwright.async_api import async_playwright
PORT, K, STATE = sys.argv[1:4]; REPS = int(sys.argv[4]) if len(sys.argv) > 4 else 3
R = '/tmp/claude-0/s/785542743540/scratchpad/audit/'
INIT = """localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_tip_inst','9e15');if(!localStorage.cycle_start)localStorage.setItem('cycle_start','2026-12-27');
window.SpeechRecognition=window.webkitSpeechRecognition=function(){window.__sr=this;var m=this;this.start=function(){setTimeout(()=>m.onstart&&m.onstart({type:'start'}),20)};this.abort=function(){}};
window.__plays=[];(()=>{var p=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(!/^data:/.test(this.src))window.__plays.push(this.src.slice(0,60));window.__lastA=this;return p.apply(this,arguments)}})();"""
SEE = """()=>{var m=document.getElementById('modal'),r=m.hidden?null:document.querySelector('.modal-box').getBoundingClientRect(),top=(x,y)=>{var e=document.elementFromPoint(x,y);return e&&(e.closest('#prayOv')?'dark overlay':e.closest('#modal')?'adhan window/veil':e.closest('#rBody')?'mushaf':e.id)},b=document.getElementById('ptStop'),q=b&&b.getBoundingClientRect();
return {modal:m.hidden?null:document.getElementById('mTitle').textContent,box:r&&[Math.round(r.top),Math.round(r.height)],stopReachable:q?top(q.left+q.width/2,q.top+q.height/2):null,topOfScreen:top(195,120),pray:__PRAY.state().st+'/'+__PRAY.state().phase,q:__LIVETS.pos(),rec:localStorage.mk_rec&&JSON.parse(localStorage.mk_rec)&&JSON.parse(localStorage.mk_rec).k,plays:window.__plays.length,sounding:!!window.__lastA&&!window.__lastA.paused&&!window.__lastA.muted}}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=document-user-activation-required'])
        c0 = await b.new_context(); g0 = await c0.new_page(); await g0.goto(f'http://localhost:{PORT}/'); await g0.wait_for_timeout(1500)
        at = await g0.evaluate("k=>__PT.times(new Date('2026-12-28T12:00:00Z'))[k].getTime()", K); await c0.close()
        for rep in range(REPS):
            c = await b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, timezone_id='Africa/Nouakchott'); await c.add_init_script(INIT); g = await c.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e)))
            async def adh(r): await r.fulfill(path=R + 'eng7/tests/silent30.mp3', headers={'content-type': 'audio/mpeg', 'access-control-allow-origin': '*'})
            await g.route('https://upload.wikimedia.org/**', adh)
            await g.clock.install(time=(at - 45000) / 1000); await g.goto(f'http://localhost:{PORT}/'); await g.wait_for_timeout(1200)
            pt = await g.evaluate("localStorage.mk_pt||'(nothing stored: defaults)'")
            await g.tap('#btnPray'); await g.wait_for_selector('#prGo'); await g.locator('#prGo').scroll_into_view_if_needed(); await g.tap('#prGo'); await g.wait_for_timeout(700)
            say = lambda t: g.evaluate("t=>{var r=[{transcript:t}];r.isFinal=false;__sr.onresult({results:[r],resultIndex:0})}", t)
            T = 'امين'; await say(T); await g.wait_for_timeout(500)
            words = await g.evaluate("Array.from({length:40},(_,i)=>__LIVETS.ref(i).w)"); T += ' ' + ' '.join(words[:6]); await say(T); await g.wait_for_timeout(500)
            if STATE == 'dark': T += ' الله أكبر'; await say(T); await g.wait_for_timeout(1700)
            s0 = await g.evaluate(SEE)
            for _ in range(70):
                await g.wait_for_timeout(1000)
                if await g.evaluate("!document.getElementById('modal').hidden"): break
            await g.wait_for_timeout(600); s1 = await g.evaluate(SEE); late = await g.evaluate("a=>Math.round((Date.now()-a)/1000)", at)
            if rep == 0: await g.screenshot(path=R + f'verify/eng7/v2_{PORT}_{K}_{STATE}.png')
            print(f'== {PORT} {K} {STATE} rep {rep+1} | stored settings: {pt}\n before', s0, f'\n alert (~{late}s after the time)', s1, flush=True)
            if STATE == 'read' and s1['modal']:
                T += ' ' + ' '.join(words[6:14]); await say(T); await g.wait_for_timeout(700); print(' 8 more words read ->', await g.evaluate(SEE))
                T += ' الله أكبر'; await say(T); await g.wait_for_timeout(1700); print(' takbir ->', await g.evaluate(SEE))
                await say(T + ' امين'); await g.wait_for_timeout(600); print(' next rak`a, amin ->', await g.evaluate(SEE))
            await g.wait_for_timeout(33000); print(' 35 s later, untouched ->', await g.evaluate(SEE), er, flush=True)
            await c.close()
        await b.close()
asyncio.run(main())
