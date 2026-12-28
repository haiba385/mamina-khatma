import asyncio, json
from playwright.async_api import async_playwright
BASE = """localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_tip_inst',String(Date.now()+9e9));localStorage.setItem('mk_lt_ok','1');localStorage.setItem('cycle_start','2026-12-25');localStorage.setItem('mk_view','print');"""
MOCK = "window.SpeechRecognition = function(){ window.__sr=this; var me=this; this.start=function(){ window.__srStarts=(window.__srStarts||0)+1; %s }; this.abort=function(){}; };"
def res(text, fin):
    return "(function(){var a=[{transcript:%s}];a.isFinal=%s;window.__sr.onresult({results:[a],resultIndex:0})})()" % (json.dumps(text), 'true' if fin else 'false')
ST="(function(){var s=window.__PRAY.state(),o=document.getElementById('prayOv'),k=document.getElementById('prKbr');return {st:s.st,rak:s.rak,ov:o&&!o.hidden,ear:o?document.getElementById('prEar').innerText:'',heard:o?document.getElementById('prHeard').innerText:'',kbr:k&&!k.hidden,q:window.__LIVETS.pos(),rec:localStorage.getItem('mk_rec')}})()"
async def run(b, startcode, label, steps):
    ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True); await ctx.add_init_script(BASE+(MOCK%startcode))
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1800)
    await pg.evaluate("document.getElementById('btnPray').click()"); await pg.wait_for_timeout(2500)
    await pg.evaluate("document.getElementById('prGo').click()"); await pg.wait_for_timeout(600)
    await steps(pg)
    print(label,'errors',errs); await ctx.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        async def s1(pg):
            print('E1 before onstart:', await pg.evaluate(ST))
            await pg.evaluate("window.__sr.onstart()"); await pg.wait_for_timeout(150)
            print('E2 after onstart:', await pg.evaluate(ST))
            await pg.evaluate(res("الحمد لله رب العالمين ولا الضالين أمين.",False)); await pg.wait_for_timeout(250)
            print('E3 hamza amen with period -> read:', await pg.evaluate(ST)); await pg.screenshot(path='t85_read.png')
            await pg.evaluate("document.getElementById('prKbr').click()"); await pg.wait_for_timeout(300)
            print('E4 button stop:', await pg.evaluate(ST))
            await pg.mouse.click(200,400); await pg.wait_for_timeout(120); await pg.mouse.click(200,400); await pg.wait_for_timeout(300)
            print('E5 double tap -> read:', await pg.evaluate(ST))
        await run(b,"", 'RUN1', s1)
        async def s2(pg):
            await pg.wait_for_timeout(200)
            print('F1 start throws -> message on overlay:', await pg.evaluate(ST)); await pg.screenshot(path='t85_err.png')
            await pg.evaluate("document.getElementById('prEnd').click()"); await pg.wait_for_timeout(400)
            print('F2 ended:', await pg.evaluate(ST), await pg.evaluate("document.getElementById('mTitle').textContent"))
        await run(b,"throw new Error('x');", 'RUN2', s2)
        async def s3(pg):
            await pg.evaluate("window.__sr.onerror({error:'network'})"); await pg.wait_for_timeout(200)
            print('G1 network error:', await pg.evaluate(ST))
        await run(b,"", 'RUN3', s3)
        await b.close()
asyncio.run(main())
