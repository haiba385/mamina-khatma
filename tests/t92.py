import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for dark in (0,1):
        c=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)
        await c.add_init_script("localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_theme','%s')"%('dark' if dark else 'light'))
        g=await c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); cdp=await c.new_cdp_session(g)
        await g.goto('http://localhost:8766/'); await g.wait_for_timeout(1500); await g.evaluate("document.querySelector('#tabbar [data-tab=adhkar]').click()"); await g.wait_for_timeout(700)
        k=await g.evaluate("+[].filter.call(document.querySelectorAll('#adkList .dk'),d=>/^100 /.test((d.querySelector('.dk-cnt')||{}).textContent||''))[0].dataset.k")
        n="()=>document.querySelector('#adkList .dk[data-k=\"%d\"] .dk-num').textContent"%k
        async def press(ms,move=0,sel=None):
            r=await g.evaluate("(s)=>{var e=document.querySelector(s);e.scrollIntoView({block:'center'});var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,r.height,r.left]}",sel or '#adkList .dk[data-k="%d"] .dk-more'%k)
            await g.wait_for_timeout(300); r=await g.evaluate("(s)=>{var e=document.querySelector(s);var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,r.height,r.left]}",sel or '#adkList .dk[data-k="%d"] .dk-more'%k)
            await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r[0],'y':r[1]}]})
            if move: await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':r[0]+3,'y':r[1]+move}]})
            await g.wait_for_timeout(ms); 
            if ms>250 and not dark and not move: await g.screenshot(path='/tmp/hold.png')
            await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); await g.wait_for_timeout(450); return r
        M="()=>document.getElementById('modal').hidden"
        r=await press(40); print('D%d short tap on dots -> counts:'%dark,await g.evaluate(n),'modal hidden',await g.evaluate(M),'size',r[2:])
        await press(40); print(' again:',await g.evaluate(n))
        await press(700); print(' long press -> count unchanged:',await g.evaluate(n),'modal hidden',await g.evaluate(M),await g.evaluate("[].map.call(document.querySelectorAll('.dks b'),e=>e.textContent)"))
        await g.screenshot(path='/tmp/sheet%d.png'%dark)
        await press(40,0,'#dksUndo'); print(' undo:',await g.evaluate(n),'open still',not await g.evaluate(M),await g.evaluate("document.querySelector('#dksUndo small').textContent"))
        await press(40,0,'#dksSkip'); await g.wait_for_timeout(400); print(' skip: hidden',await g.evaluate(M),'deferred',await g.evaluate("document.querySelector('.dk.defer').dataset.k")==str(k))
        await g.screenshot(path='/tmp/adk%d.png'%dark)
        await press(700,40); print(' hold with scroll move -> modal hidden',await g.evaluate(M))
        await press(700); await press(40,0,'#dksBack'); print(' back: deferred left',await g.evaluate("document.querySelectorAll('.dk.defer').length"))
        await g.focus('#adkList .dk[data-k="0"] .dk-more'); await g.keyboard.press('Enter'); await g.wait_for_timeout(200); print(' keyboard opens:',not await g.evaluate(M)); print(' errors',errs); await c.close()
    await b.close()
asyncio.run(main())
