import asyncio, json
from playwright.async_api import async_playwright
def init(how,fat,extra=''): return """localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_lt_ok','1');localStorage.setItem('cycle_start','2026-12-25');localStorage.setItem('mk_view','big');localStorage.setItem('mk_pr_how','%s');localStorage.setItem('mk_pr_fat','%d');%s
window.SpeechRecognition = function(){ window.__sr=this; this.start=function(){}; this.abort=function(){}; };"""%(how,fat,extra)
ST="(function(){var s=window.__PRAY.state(),r=localStorage.getItem('mk_rec');return [s.st,s.phase,'rk'+s.rk,'c'+s.c,'pn'+s.pn,'rak'+s.rak,s.mode,'q'+window.__LIVETS.pos(),'top'+Math.round(document.getElementById('rBody').scrollTop),r?JSON.parse(r).k:null].join(' ')})()"
class H:
    async def go(s,b,how='takbir',fat=2):
        s.ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True); await s.ctx.add_init_script(init(how,fat))
        s.pg=await s.ctx.new_page(); s.errs=[]; s.pg.on('pageerror',lambda e:s.errs.append(str(e))); s.t=''
        await s.pg.goto('http://localhost:8766/'); await s.pg.wait_for_timeout(1500)
        await s.pg.evaluate("document.getElementById('btnPray').click()"); await s.pg.wait_for_timeout(2300)
        await s.pg.screenshot(path='t87_sheet%s.png'%('T' if how=='takbir' else '')); await s.pg.evaluate("document.getElementById('prGo').click()"); await s.pg.wait_for_timeout(400)
        await s.pg.evaluate("window.__sr.onstart()"); await s.pg.evaluate("Object.assign(window.__PRAY._cfg,{lit:1500,ghost:1500,sus:1500})")
    async def raw(s,alts,fin=False):
        await s.pg.evaluate("(function(a,f){var r=a.map(function(t){return {transcript:t}});r.isFinal=f;window.__sr.onresult({results:[r],resultIndex:0})})(%s,%s)"%(json.dumps(alts),'true' if fin else 'false')); await s.pg.wait_for_timeout(150)
    async def say(s,w): s.t+=' '+w; await s.raw([s.t])
    async def w(s,a,n): return await s.pg.evaluate("(function(){var L=window.__LIVETS,o=[];for(var i=%d;i<%d;i++)o.push(L.ref(i).w);return o.join(' ')})()"%(a,a+n))
    async def st(s,l): print(l,await s.pg.evaluate(ST),flush=True)
    async def end(s,l): print(l,'errors',s.errs,flush=True); await s.ctx.close()
K='الله أكبر'
FAT='الحمد لله رب العالمين الرحمن الرحيم ملك يوم الدين'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome'); W=lambda n:h.pg.wait_for_timeout(n)
        h=H(); await h.go(b); await h.st('A0 idle')
        await h.say(K); await h.st('A1 ihram -> fat'); await h.pg.screenshot(path='t87_fat.png')
        await W(3000); await h.st('A2 fat over -> auto'); await W(9000); await h.st('A3 silent'); await h.pg.screenshot(path='t87_auto.png')
        v=await h.pg.evaluate("window.__PRAY.state().vp"); await h.say(K); await h.st('A4 ruku (vp %.1f)'%v)
        for i in range(3): await h.say(K)
        await h.st('A5 3 sujud takbirs, dark'); await h.say(K); await h.st('A6 4th -> rk2')
        await h.say(FAT+' امين'); await h.st('A7 amen ends wait')
        q=await h.pg.evaluate("window.__LIVETS.pos()"); await h.say(await h.w(q,12)); await h.st('A8 loud 12')
        await h.say(K); await h.st('A9 ruku2 -> post')
        for i in range(4): await h.say(K)
        await W(2500); await h.st('A10 post stays dark'); await h.say('السلام عليكم ورحمة الله السلام عليكم ورحمة الله'); await h.st('A11 salam -> idle pn1'); await h.pg.screenshot(path='t87_idle.png')
        await h.say(K); await h.st('A12 new prayer'); await h.say('السلام عليكم'); await h.say('انتهيت'); await h.st('A13 done'); await h.end('A')
        h=H(); await h.go(b); await h.say(K); await h.say(await h.w(0,3)+' '+await h.w(3,20)); await h.st('B1 voice from fat')
        await h.say('سمع الله لمن حمده'); await h.st('B2 samia as ruku'); await h.say(K); await h.say(K); await W(2300); await h.st('B3 12s -> still')
        t0=await h.pg.evaluate("document.getElementById('rBody').scrollTop"); await W(3000); await h.st('B4 no motion'); await h.say('يا رب امين'); await h.st('B4b amen in dua ignored')
        await h.say(K); await h.st('B5 late takbir -> susp (rec same)'); await W(2300); await h.st('B6 no sujud -> back, same q'); await h.say(K); await h.st('B7 quick takbir = standing, fat')
        await h.say(FAT); await h.say('السلام عليكم'); await h.st('B8'); await h.end('B')
        h=H(); await h.go(b); await h.say(K); await h.say(await h.w(0,20)); await h.say(K); await h.say(K); await h.say(K); await W(2300); await h.st('C1 still'); await W(500); await W(1500)
        await h.say(K); await h.st('C2 susp'); await h.say(K); await h.st('C3 confirmed ruku'); await h.end('C')
        h=H(); await h.go(b,'amen'); await h.raw(['الله اكبر '+FAT+' اهدنا الصراط المستقيم ولا الضالين']); await h.raw(['الله اكبر '+FAT+' اهدنا الصراط المستقيم ولا الضالين امين']); await h.st('D1 amen')
        w=await h.w(0,20); await h.raw(['الله اكبر '+FAT+' امين '+w]); await h.raw(['الله اكبر '+FAT+' امين '+w+' الله اكبر']); await h.st('D2 ruku')
        await h.raw(['الحمد لله امين '+w]); await W(1200); await h.raw(['الحمد لله '+w]); await W(1200); await h.raw(['الحمد لله '+w+' ولا الضالين امين']); await h.st('D3 first amen after shrink -> read')
        await h.raw(['لله '+w,'لله '+w+' الله اكبر']); await h.st('D4 takbir via alternative')
        await W(1200); await h.raw(['لله '+w+' ولا الضالينآمين']); await h.st('D5 glued'); await h.end('D')
        h=H(); await h.go(b); await h.say(K); await h.pg.screenshot(path='t87_fat.png'); await W(4600); await h.st('E1 silent start')
        for i in range(4): await W(2000); await h.st('E2 +2s')
        await h.say(K); await h.say(K); await h.say(K); await W(2300); await h.st('E3 still'); await h.say('الحمد لله رب العالمين'); await h.st('E4 fatiha heard -> fat'); await W(12500); await h.st('E5 moves'); await h.end('E')
        await b.close()
asyncio.run(main())
