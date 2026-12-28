import asyncio, json
from playwright.async_api import async_playwright
INIT = """localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_tip_inst',String(Date.now()+9e9));localStorage.setItem('mk_lt_ok','1');localStorage.setItem('cycle_start','2026-12-12');
window.SpeechRecognition = function(){ window.__sr=this; this.start=function(){ window.__srStarts=(window.__srStarts||0)+1; }; this.abort=function(){}; };"""
def res(text, fin):
    return "(function(){var a=[{transcript:%s}];a.isFinal=%s;window.__sr.onresult({results:[a],resultIndex:0})})()" % (json.dumps(text), 'true' if fin else 'false')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True); await ctx.add_init_script(INIT)
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1800)
        await pg.evaluate("document.querySelector('.tab[data-tab=\"adhkar\"]').click()"); await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('[data-adk=\"j\"]').click()"); await pg.wait_for_timeout(900)
        await pg.evaluate("document.getElementById('adkCont').click()"); await pg.wait_for_timeout(900)
        S="(function(){var b=document.getElementById('crBody'),W=b.querySelectorAll('.cr-p .mw');return {open:!document.getElementById('cRead').hidden,foot:getComputedStyle(document.getElementById('crFoot')).display,tip:!document.getElementById('crTip').hidden,words:W.length,masked:b.classList.contains('masked'),rev:b.querySelectorAll('.mw.rev').length,cnt:b.querySelectorAll('.cr-n .mw').length,title:document.getElementById('crT').textContent}})()"
        print('C1 opened:', await pg.evaluate(S)); await pg.screenshot(path='t82_open.png')
        await pg.evaluate("document.getElementById('crTipOk').click()")
        await pg.evaluate("document.getElementById('crHide').click()"); await pg.wait_for_timeout(300)
        r=await pg.evaluate("(function(){var e=document.querySelectorAll('#crBody .cr-p .mw')[5];var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
        await pg.touchscreen.tap(r[0],r[1]); await pg.wait_for_timeout(300)
        print('C2 hide + tap word 6:', await pg.evaluate(S)); await pg.screenshot(path='t82_hide.png')
        await pg.evaluate("document.getElementById('crTop').click()"); await pg.wait_for_timeout(200)
        print('C3 from start:', await pg.evaluate(S))
        await pg.evaluate("document.getElementById('crLive').click()"); await pg.wait_for_timeout(400)
        print('C4 live sheet:', await pg.evaluate("document.getElementById('mTitle').textContent"))
        await pg.evaluate("document.getElementById('crLtGo').click()"); await pg.wait_for_timeout(500)
        words=await pg.evaluate("[].map.call(document.querySelectorAll('#crBody .cr-p .mw'),function(e){return e.textContent}).slice(0,10).join(' ')")
        await pg.evaluate(res(words,True)); await pg.wait_for_timeout(400)
        L="(function(){var s=window.__LIVETS._state();return {on:s.on,q:s.q,n:s.n,ad:window.__LIVETS.adapter()&&window.__LIVETS.adapter().id,btn:document.querySelector('#crLive .d-l').textContent,rev:document.querySelectorAll('#crBody .mw.rev').length}})()"
        print('C5 live after 10 words:', await pg.evaluate(L)); await pg.screenshot(path='t82_live.png')
        await pg.evaluate("document.getElementById('crLive').click()"); await pg.wait_for_timeout(400)
        print('C6 summary:', (await pg.evaluate("document.getElementById('mTitle').textContent+' | '+document.getElementById('mBody').innerText"))[:160].replace('\n',' '))
        await pg.evaluate("document.getElementById('crLtShow').click()"); await pg.wait_for_timeout(200)
        await pg.evaluate("document.getElementById('crMove').click()"); await pg.wait_for_timeout(1500)
        print('C7 auto-scroll:', await pg.evaluate("({top:document.getElementById('crBody').scrollTop,on:document.getElementById('crMove').classList.contains('on')})"))
        await pg.evaluate("document.getElementById('crMove').click()"); await pg.wait_for_timeout(200)
        print('C8 stopped:', await pg.evaluate("document.getElementById('crMove').classList.contains('on')"))
        await pg.evaluate("document.getElementById('crAa').click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("document.getElementById('crAaV1').click()"); await pg.evaluate("document.getElementById('crAaB').click()")
        print('C9 Aa:', await pg.evaluate("({spd:localStorage.getItem('mk_crspd'),fs:document.getElementById('crBody').style.fontSize})")); await pg.screenshot(path='t82_aa.png')
        await pg.evaluate("window.__MK.closeModal()"); await pg.evaluate("document.getElementById('crX').click()"); await pg.wait_for_timeout(200)
        # duas group
        await pg.evaluate("document.querySelector('[data-adk=\"d\"]').click()"); await pg.wait_for_timeout(800)
        await pg.evaluate("(document.querySelector('[data-cont]')||{click:function(){}}).click()"); await pg.wait_for_timeout(700)
        print('C10 duas cont:', await pg.evaluate(S))
        print('errors', errs); await b.close()
asyncio.run(main())
