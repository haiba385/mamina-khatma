import asyncio, json
from playwright.async_api import async_playwright
AXE=open('/tmp/esl/node_modules/axe-core/axe.min.js').read()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for th in ('light','night'):
        c=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2); await c.add_init_script("localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_theme','%s');localStorage.setItem('mk_night','%d')"%(th,th=='night'))
        g=await c.new_page(); await g.goto('http://localhost:8766/'); await g.wait_for_timeout(1500); await g.evaluate(AXE)
        for t in ['ward','mushaf','hifz','adhkar','tasbih','sheet','about']:
            if t=='sheet': await g.evaluate("document.querySelector('#tabbar [data-tab=adhkar]').click()"); await g.wait_for_timeout(500); await g.evaluate("__DK.sheet(0)")
            elif t=='about': await g.evaluate("document.getElementById('mClose').click();document.querySelector('.foot-about').click()"); 
            else: await g.evaluate("document.querySelector('#tabbar [data-tab=%s]').click()"%t)
            await g.wait_for_timeout(900)
            r=await g.evaluate("axe.run(document,{resultTypes:['violations']}).then(r=>r.violations.filter(v=>/serious|critical/.test(v.impact)).map(v=>v.id+' x'+v.nodes.length+' '+v.nodes.slice(0,4).map(n=>n.target.join(' ')+((n.any[0]&&n.any[0].data&&n.any[0].data.contrastRatio)?'='+n.any[0].data.contrastRatio:'')).join(' ; ')))")
            print(th,t,json.dumps(r,ensure_ascii=False)[:700],flush=True)
            if t in('sheet','about','adhkar'):
                if t=='about': await g.evaluate("[].filter.call(document.querySelectorAll('.ab-note'),e=>/بطاقة الذكر/.test(e.textContent))[0].scrollIntoView()"); await g.wait_for_timeout(200)
                await g.screenshot(path='/tmp/x_%s_%s.png'%(th,t))
        await c.close()
    c=await b.new_context(viewport={'width':390,'height':844}); await c.add_init_script("localStorage.setItem('mk_welcomed','1')"); g=await c.new_page(); s=await c.new_cdp_session(g); await s.send('Emulation.setCPUThrottlingRate',{'rate':6}); await s.send('Network.enable'); await s.send('Network.emulateNetworkConditions',{'offline':False,'latency':300,'downloadThroughput':90000,'uploadThroughput':50000})
    await g.goto('http://localhost:8766/',wait_until='load',timeout=90000); print('first visit slow3G+6xCPU', await g.evaluate("(()=>{var n=performance.getEntriesByType('navigation')[0],p=performance.getEntriesByName('first-contentful-paint')[0];return {fcp:Math.round(p&&p.startTime),dcl:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd),kb:Math.round(performance.getEntriesByType('resource').reduce((a,r)=>a+r.transferSize,0)/1024),top:performance.getEntriesByType('resource').sort((a,b)=>b.transferSize-a.transferSize).slice(0,7).map(r=>r.name.split('/').pop().slice(0,28)+' '+Math.round(r.transferSize/1024))}})()"))
    await b.close()
asyncio.run(main())
