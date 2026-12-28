import asyncio, json
from playwright.async_api import async_playwright
import sys; sys.path.insert(0,'/home/claude/tests'); from mp3mock import mp3 as MP3
TIM=[{"ayah":i,"start_time":(i-1)*2500,"end_time":i*2500} for i in range(1,12)]
TF=json.dumps({"text":("هذا نص تفسير تجريبي طويل للاختبار. "*60+"\n\n")*6})
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2)
        async def tim(route): await route.fulfill(body=json.dumps(TIM),headers={'content-type':'application/json','access-control-allow-origin':'*'})
        async def tf(route): await route.fulfill(body=TF,headers={'content-type':'application/json','access-control-allow-origin':'*'})
        await ctx.route('https://cdn.mp3quran.net/**',MP3); await ctx.route('https://www.mp3quran.net/**',tim); await ctx.route('https://cdn.jsdelivr.net/gh/spa5k/**',tf)
        await ctx.add_init_script("localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_view','big');localStorage.setItem('cycle_start','2026-12-22');")
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1200)
        await pg.evaluate("window.__MK.openPage(2)"); await pg.wait_for_timeout(2500)
        E="(function(){var e=document.getElementById('rEdge'),r=e.getBoundingClientRect();return {fs:document.getElementById('reader').classList.contains('fs'),w:Math.round(r.width),h:Math.round(r.height),left:Math.round(r.left),rc:e.classList.contains('rc-on'),open:e.classList.contains('open')}})()"
        print('1 mushaf opens hidden:', await pg.evaluate(E))
        await pg.evaluate("document.getElementById('rListen').click()"); await pg.wait_for_timeout(1500)
        print('2 default rep label:', await pg.evaluate("document.getElementById('rcRep').innerText"), 'LS:', await pg.evaluate("localStorage.getItem('mk_rc_rep')"))
        print('3 edge dot while playing:', await pg.evaluate(E), 'bar display:', await pg.evaluate("getComputedStyle(document.getElementById('rcBar')).display"))
        await pg.wait_for_timeout(5000); print('4 default x3: ayah after ~6.5s =', await pg.evaluate("window.__RECITE._cur().a"), '(expect 1)')
        await pg.evaluate("document.getElementById('rEdge').click()"); await pg.wait_for_timeout(300)
        print('5 edge tap shows bars:', await pg.evaluate(E), 'bar display:', await pg.evaluate("getComputedStyle(document.getElementById('rcBar')).display"))
        await pg.wait_for_timeout(6000); await pg.evaluate("document.getElementById('rcRate').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))")
        await pg.wait_for_timeout(6000); print('6 after 12s with a touch at 6s (still shown):', await pg.evaluate(E))
        await pg.wait_for_timeout(4800); print('7 hidden after 10s idle:', await pg.evaluate(E))
        # modal: range 1-2 x2 gap 0
        await pg.evaluate("document.getElementById('rEdge').click()"); await pg.wait_for_timeout(200)
        await pg.evaluate("document.getElementById('rcRep').click()"); await pg.wait_for_timeout(500)
        print('8 modal chips:', await pg.evaluate("[].map.call(document.querySelectorAll('#rpU .chip,#rpN .chip,#rpG .chip'),function(x){return x.textContent+(x.classList.contains('on')?'*':'')}).join(' | ')"))
        await pg.screenshot(path='t76_modal.png')
        await pg.wait_for_timeout(11000); print('9 modal open keeps bars:', await pg.evaluate(E))
        await pg.evaluate("document.querySelector('[data-u=range]').click();document.getElementById('rpA1').value='1';document.getElementById('rpA2').value='2';document.querySelector('[data-n=\"2\"]').click();document.getElementById('rpOk').click()")
        await pg.wait_for_timeout(1200); print('10 range label:', await pg.evaluate("document.getElementById('rcRep').innerText"), await pg.evaluate("JSON.stringify(window.__RECITE._unit())"))
        seq=[]
        for i in range(14):
            await pg.wait_for_timeout(1000); c=await pg.evaluate("window.__RECITE._cur()"); seq.append(c and c['a'])
        print('11 range x2 sequence (1s steps):', seq, 'bar hidden at end:', await pg.evaluate("document.getElementById('rcBar').hidden"))
        # page unit + custom count + gap
        await pg.evaluate("window.__RECITE.start(2,1)"); await pg.wait_for_timeout(800)
        await pg.evaluate("window.__RECITE.repModal()"); await pg.wait_for_timeout(500)
        await pg.evaluate("document.querySelector('[data-u=page]').click();document.getElementById('rpC').value='15';document.getElementById('rpC').dispatchEvent(new Event('input'));document.querySelector('[data-g=\"2\"]').click();document.getElementById('rpOk').click()")
        await pg.wait_for_timeout(1000); print('12 page label:', await pg.evaluate("document.getElementById('rcRep').innerText"), await pg.evaluate("[localStorage.getItem('mk_rc_rep'),localStorage.getItem('mk_rc_unit'),localStorage.getItem('mk_rc_gap'),JSON.stringify(window.__RECITE._unit())]"))
        # aya unit with gap 2: repeat aya 3 with 2s gaps
        await pg.evaluate("localStorage.setItem('mk_rc_unit','aya');localStorage.setItem('mk_rc_rep','2');window.__RECITE.start(2,3)"); await pg.wait_for_timeout(400)
        seq=[]
        for i in range(9):
            await pg.wait_for_timeout(1000); seq.append(await pg.evaluate("[window.__RECITE._cur().a, window.__RECITE._audio().paused?'p':'']"))
        print('13 aya x2 gap2 sequence:', seq, 'dot during gap kept:', await pg.evaluate("document.getElementById('rEdge').classList.contains('rc-on')"))
        await pg.evaluate("window.__RECITE.stop()")
        # tafsir full
        await pg.evaluate("window.__AYAH.open(2,5,2)"); await pg.wait_for_timeout(800)
        await pg.evaluate("document.getElementById('ayFull').click()"); await pg.wait_for_timeout(1500)
        T="(function(){var v=document.getElementById('tfView');return {shown:!v.hidden,fs:v.classList.contains('fs'),bar:getComputedStyle(v.querySelector('.tfv-bar')).display,top:document.getElementById('tvBody').scrollTop,len:document.getElementById('tvBody').innerText.length,title:document.getElementById('tvT').textContent,modal:!document.getElementById('modal').hidden}})()"
        print('14 tafsir full:', await pg.evaluate(T))
        await pg.screenshot(path='t76_tafsir_fs.png')
        await pg.evaluate("document.getElementById('tvEdge').click()"); await pg.wait_for_timeout(300); print('15 edge shows bar:', await pg.evaluate(T)); await pg.screenshot(path='t76_tafsir_bar.png')
        await pg.evaluate("document.getElementById('tvPlay').click()"); await pg.wait_for_timeout(3000); print('16 autoscroll:', await pg.evaluate(T))
        await pg.evaluate("document.getElementById('tvPlay').click();document.getElementById('tvEdge').click();document.getElementById('tvNext').click()"); await pg.wait_for_timeout(1200); print('17 next ayah:', await pg.evaluate(T))
        await pg.evaluate("document.getElementById('tvX').click()"); await pg.wait_for_timeout(200)
        await pg.evaluate("document.getElementById('rClose').click()"); await pg.wait_for_timeout(300)
        # hifz
        await pg.evaluate("window.__HIFZ.openRange(81,1,81,29)"); await pg.wait_for_timeout(3500)
        Hz="(function(){var r=document.getElementById('hReader'),b=document.getElementById('hrBody'),pg=b.querySelector('.pl-page'),L=b.querySelector('.pl-lines');var pr=pg&&pg.getBoundingClientRect();return {fs:r.classList.contains('fs'),dock:getComputedStyle(document.getElementById('hrDock')).display,bodyH:b.clientHeight,pageH:pr&&Math.round(pr.height),pageW:pr&&Math.round(pr.width),vw:innerWidth,plfs:L&&L.style.getPropertyValue('--plfs'),pllh:L&&L.style.getPropertyValue('--pllh'),lines:L&&L.children.length}})()"
        print('18 hifz opens hidden, page fills:', await pg.evaluate(Hz))
        await pg.screenshot(path='t76_hifz_fs.png')
        await pg.evaluate("document.getElementById('hrEdge').click()"); await pg.wait_for_timeout(400); print('19 hifz edge shows tools:', await pg.evaluate(Hz)); await pg.screenshot(path='t76_hifz_tools.png')
        print('20 hifz per-aya options:', await pg.evaluate("[].map.call(document.querySelectorAll('#hdAr option'),function(o){return o.value+(o.selected?'*':'')}).join(',')"))
        await pg.wait_for_timeout(10600); print('21 hifz auto-hidden:', await pg.evaluate(Hz))
        # small phone and tall wide
        await pg.set_viewport_size({'width':360,'height':640}); await pg.wait_for_timeout(600); print('22 360x640:', await pg.evaluate(Hz)); await pg.screenshot(path='t76_hifz_360.png')
        await pg.set_viewport_size({'width':820,'height':1180}); await pg.wait_for_timeout(600); print('23 ipad 820x1180:', await pg.evaluate(Hz)); await pg.screenshot(path='t76_hifz_ipad.png')
        print('errors', errs); await b.close()
asyncio.run(main())
