import asyncio, json
from playwright.async_api import async_playwright
INIT = """localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_tip_inst',String(Date.now()+9e9));localStorage.setItem('mk_lt_ok','1');localStorage.setItem('cycle_start','2026-12-25');localStorage.setItem('mk_view','big');localStorage.setItem('mk_font','26');localStorage.setItem('mk_speed','3');
window.SpeechRecognition = function(){ window.__sr=this; this.start=function(){}; this.abort=function(){}; };"""
def res(text, fin):
    return "(function(){var a=[{transcript:%s}];a.isFinal=%s;window.__sr.onresult({results:[a],resultIndex:0})})()" % (json.dumps(text), 'true' if fin else 'false')
ST="(function(){var b=document.getElementById('rBody'),m=document.getElementById('prMode');return {st:window.__PRAY.state().st,q:window.__LIVETS.pos(),top:Math.round(b.scrollTop),fs:getComputedStyle(document.documentElement).getPropertyValue('--qfs'),mode:m&&!m.hidden?m.textContent:'',rec:localStorage.getItem('mk_rec')}})()"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True); await ctx.add_init_script(INIT)
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1800)
        await pg.evaluate("document.getElementById('btnPray').click()"); await pg.wait_for_timeout(2500)
        print('S0 sheet steppers:', await pg.evaluate("document.getElementById('prF').textContent+'/'+document.getElementById('prV').textContent"))
        await pg.screenshot(path='t86_sheet.png')
        await pg.evaluate("document.getElementById('prGo').click()"); await pg.wait_for_timeout(500)
        await pg.evaluate("window.__sr.onstart()")
        print('S1 started (font 38?):', await pg.evaluate(ST))
        await pg.evaluate(res("امين",False)); await pg.wait_for_timeout(300)
        print('S2 read:', await pg.evaluate(ST))
        heard="امين"
        tops=[]
        for k in range(8):
            w=await pg.evaluate("(function(){var L=window.__LIVETS,o=[];for(var i=%d;i<%d;i++)o.push(L.ref(i).w);return o.join(' ')})()" % (k*4, k*4+4))
            heard+=" "+w; await pg.evaluate(res(heard,False))
            for j in range(4):
                await pg.wait_for_timeout(200); tops.append(await pg.evaluate("Math.round(document.getElementById('rBody').scrollTop)"))
        print('S3 voice follow tops (continuous?):', tops)
        print('S3b state:', await pg.evaluate(ST)); await pg.screenshot(path='t86_voice.png')
        await pg.wait_for_timeout(3600)
        s4=await pg.evaluate(ST); print('S4 silent -> auto:', s4); await pg.screenshot(path='t86_auto.png')
        await pg.wait_for_timeout(2000)
        s5=await pg.evaluate(ST); print('S5 auto 2s later (moved ~96px?):', s5['top']-s4['top'], 'q', s4['q'],'->',s5['q'])
        q=s5['q']
        w=await pg.evaluate("(function(){var L=window.__LIVETS,o=[];for(var i=%d;i<%d;i++)o.push(L.ref(i).w);return o.join(' ')})()" % (q, q+6))
        await pg.evaluate("window.__sr.onend()"); await pg.wait_for_timeout(200)
        await pg.evaluate(res(w,False)); await pg.wait_for_timeout(500)
        print('S6 voice resumes:', await pg.evaluate(ST))
        await pg.evaluate(res(w+" الله اكبر",True)); await pg.wait_for_timeout(400)
        print('S7 takbir:', await pg.evaluate(ST))
        await pg.evaluate("document.getElementById('prEnd').click()"); await pg.wait_for_timeout(400)
        print('S8 end, font restored:', await pg.evaluate(ST), await pg.evaluate("localStorage.getItem('mk_font')+'/'+localStorage.getItem('mk_speed')"))
        print('errors', errs); await b.close()
asyncio.run(main())
