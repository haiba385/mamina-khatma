import asyncio, json, sys
from playwright.async_api import async_playwright
VIEW = sys.argv[1] if len(sys.argv)>1 else 'print'
INIT = """localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_tip_inst','1');localStorage.setItem('mk_lt_ok','1');localStorage.setItem('cycle_start','2026-12-12');localStorage.setItem('mk_view','%s');
window.SpeechRecognition = function(){ window.__sr=this; this.start=function(){ window.__srStarts=(window.__srStarts||0)+1; }; this.abort=function(){}; };""" % VIEW
def res(text, fin):
    return "(function(){var a=[{transcript:%s}];a.isFinal=%s;window.__sr.onresult({results:[a],resultIndex:0})})()" % (json.dumps(text), 'true' if fin else 'false')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True); await ctx.add_init_script(INIT)
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(2000)
        print('H1 home lateness line:', await pg.evaluate("(function(){var l=document.getElementById('wLagLine');return {shown:!l.hidden,text:l.innerText,bar:!document.getElementById('wBarBox').hidden,missedBanner:!document.getElementById('missedBanner').hidden}})()"))
        await pg.screenshot(path='t80_home.png')
        await pg.evaluate("document.getElementById('wLagLine').click()"); await pg.wait_for_timeout(500)
        print('H2 lateness sheet:', (await pg.evaluate("document.getElementById('mBody').innerText"))[:220].replace('\n',' | '))
        await pg.screenshot(path='t80_lagsheet.png')
        await pg.evaluate("document.querySelector('#mBody [data-lgd]') && 1"); 
        await pg.evaluate("window.__MK.closeModal ? window.__MK.closeModal() : 0"); await pg.wait_for_timeout(200)
        await pg.evaluate("window.__MK.openPage(1)"); await pg.wait_for_timeout(2500)
        print('D1 reader foot digits:', await pg.evaluate("document.getElementById('rFPage').textContent"))
        await pg.evaluate("document.getElementById('rEdge').click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("document.getElementById('rLive').click()"); await pg.wait_for_timeout(500)
        print('M0 start sheet:', (await pg.evaluate("document.getElementById('mTitle').textContent")))
        await pg.screenshot(path='t80_sheet_%s.png'%VIEW)
        await pg.evaluate("document.getElementById('rLtGo').click()"); await pg.wait_for_timeout(800)
        S="(function(){var b=document.getElementById('rBody'),st=window.__LIVETS._state();return {masked:b.classList.contains('masked'),live:b.classList.contains('live'),fs:document.getElementById('reader').classList.contains('fs'),q:st.q,n:st.n,on:st.on,rev:b.querySelectorAll('.rev').length,red:st.red,grey:st.grey,hint:st.hint,edge:document.getElementById('rEdge').classList.contains('lt-on')}})()"
        print('M1 started:', await pg.evaluate(S))
        await pg.evaluate(res("الحمد لله رب العالمين الرحمن الرحيم ملك يوم الدين",False)); await pg.wait_for_timeout(300)
        print('M2 interim:', await pg.evaluate(S))
        await pg.evaluate(res("الحمد لله رب العالمين الرحمن الرحيم ملك يوم الدين اياك نعبد واياك نستعين",True)); await pg.wait_for_timeout(300)
        print('M3 final:', await pg.evaluate(S)); await pg.screenshot(path='t80_live_%s.png'%VIEW)
        # finger jump: tap a later word
        await pg.evaluate("(function(){var L=document.querySelectorAll('#rBody .aya.pa, #rBody .mw:not(.ano)');var e=[].filter.call(L,function(x){return x._li===20})[0]; var r=e.getBoundingClientRect(); window.__jt=[r.left+r.width/2,r.top+r.height/2]; })()")
        jt=await pg.evaluate("window.__jt"); await pg.touchscreen.tap(jt[0],jt[1]); await pg.wait_for_timeout(400)
        print('M4 after finger tap on word 20:', await pg.evaluate(S))
        await pg.evaluate("window.__sr.onend()"); await pg.wait_for_timeout(300)
        await pg.evaluate(res("كتاب سماء بحر جبل",True)); await pg.wait_for_timeout(400)
        print('M5 wrong words:', await pg.evaluate(S))
        await pg.evaluate("document.getElementById('rEdge').click()"); await pg.wait_for_timeout(200)
        await pg.evaluate("document.getElementById('rLive').click()"); await pg.wait_for_timeout(500)
        print('M6 stopped, summary:', (await pg.evaluate("document.getElementById('mBody').innerText"))[:200].replace('\n',' | '))
        await pg.screenshot(path='t80_summary_%s.png'%VIEW)
        print('errors', errs); await b.close()
asyncio.run(main())
