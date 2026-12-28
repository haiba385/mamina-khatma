import asyncio, json
from playwright.async_api import async_playwright
INIT = """localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('cycle_start','2026-12-22');localStorage.setItem('mk_lt_ok','1');
window.SpeechRecognition = function(){ var self=this; window.__sr=this; this.start=function(){ window.__srStarts=(window.__srStarts||0)+1; }; this.abort=function(){ window.__srAborted=1; }; };"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True)
        await ctx.add_init_script(INIT)
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1500)
        # ===== adhkar =====
        await pg.evaluate("document.querySelector('#tabbar .tab[data-tab=adhkar]').click()"); await pg.wait_for_timeout(2500)
        A="(function(){var t=document.getElementById('tabbar'),c=document.getElementById('adkCur'),e=document.getElementById('adkEdge'),m=document.getElementById('adkMini');return {fs:document.body.classList.contains('adk-fs'),tab:getComputedStyle(t).opacity,cur:c?getComputedStyle(c).display:null,edge:e&&!e.hidden,mini:m&&!m.hidden?m.textContent:null}})()"
        print('A1 adhkar counting opens hidden:', await pg.evaluate(A))
        await pg.screenshot(path='t78_adk_hidden.png')
        await pg.evaluate("document.getElementById('adkEdge').click()"); await pg.wait_for_timeout(400)
        print('A2 edge shows bars, no count:', await pg.evaluate(A))
        await pg.screenshot(path='t78_adk_shown.png')
        await pg.wait_for_timeout(10500); print('A3 auto-hidden after 10s:', await pg.evaluate(A))
        await pg.mouse.click(200,400); await pg.wait_for_timeout(400); print('A4 tap body counts:', await pg.evaluate(A))
        # ===== live tasmee =====
        await pg.evaluate("document.querySelector('#tabbar .tab[data-tab=hifz]')?document.getElementById('adkEdge').click():0"); await pg.wait_for_timeout(300)
        await pg.evaluate("window.__HIFZ.openRange(112,1,112,4)"); await pg.wait_for_timeout(3000)
        print('L0 hifz opens printed page:', await pg.evaluate("document.getElementById('hrBody').classList.contains('pv')"))
        await pg.evaluate("document.getElementById('hrEdge').click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("document.getElementById('hdLt').click()"); await pg.wait_for_timeout(1500)
        S="(function(){var b=document.getElementById('hrBody'),st=window.__LIVETS._state();return {pv:b.classList.contains('pv'),masked:b.classList.contains('masked'),live:b.classList.contains('live'),rev:b.querySelectorAll('.w.rev').length,miss:b.querySelectorAll('.w.t-miss').length,hint:b.querySelectorAll('.w.t-hint').length,q:st.q,n:st.n,on:st.on,fs:document.getElementById('hReader').classList.contains('fs'),starts:window.__srStarts,btn:document.getElementById('hdLt').innerText}})()"
        print('L1 live started (list view, masked):', await pg.evaluate(S))
        await pg.screenshot(path='t78_live_start.png')
        W=await pg.evaluate("window.__TASMEE.buildRef(window.__HIFZ.cur()).map(function(r){return r.w})"); print('ref words', len(W), W)
        def res(words, fin):
            return "(function(){var r=[{0:{transcript:%s},isFinal:%s,length:1}];window.__sr.onresult({results:r,resultIndex:0})})()" % (json.dumps(' '.join(words)), 'true' if fin else 'false')
        await pg.evaluate(res(W[:3],False)); await pg.wait_for_timeout(300); print('L2 interim 3 words:', await pg.evaluate(S))
        await pg.evaluate(res(W[:4],True)); await pg.wait_for_timeout(300); print('L3 final 4 words:', await pg.evaluate(S))
        await pg.screenshot(path='t78_live_4.png')
        # new session simulating restart
        await pg.evaluate("window.__sr.onend()"); await pg.wait_for_timeout(400)
        # skip word index 4 (if >=3 letters) then continue 5..7
        await pg.evaluate(res(W[5:8],True)); await pg.wait_for_timeout(300); print('L4 skipped one word:', await pg.evaluate(S))
        await pg.evaluate("window.__sr.onend()"); await pg.wait_for_timeout(400)
        await pg.evaluate(res(['كتاب','سماء','بحر','جبل'],True)); await pg.wait_for_timeout(300); print('L5 four wrong words -> hint:', await pg.evaluate(S))
        await pg.evaluate("window.__sr.onend()"); await pg.wait_for_timeout(400)
        st=await pg.evaluate("window.__LIVETS._state().q")
        await pg.evaluate(res(W[st:],False)); await pg.wait_for_timeout(1500); print('L6 rest interim, stable 0.9s commit:', await pg.evaluate(S))
        print('L7 panel:', await pg.evaluate("document.getElementById('hdTsP').innerText"))
        await pg.screenshot(path='t78_live_done.png')
        # unsupported path
        await pg.evaluate("window.__HIFZ.tsView(false)"); await pg.wait_for_timeout(800); print('L8 back to printed:', await pg.evaluate("document.getElementById('hrBody').classList.contains('pv')"))
        print('errors', errs); await b.close()
asyncio.run(main())
