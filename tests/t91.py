import asyncio
from playwright.async_api import async_playwright
exec(open('t87.py').read().split('ST=')[0].split('import async_playwright')[1])
JS="""async function(){var R=window.__PRAY,L=window.__LIVETS,o=[],W=function(m){return new Promise(r=>setTimeout(r,m))};
 function feed(t,f){var r=[{transcript:t}];r.isFinal=f;window.__sr.onresult({results:[r],resultIndex:0})} function st(n){o.push(n+'='+R.state().st+'/'+R.state().phase+'@'+L.pos())}
 function ws(a,b){var w=[];for(var i=a;i<b;i++)w.push(L.ref(i).w);return w.join(' ')}
 async function fresh(){window.__sr.onend();await W(250)}
 feed('امين',true);await fresh();var s=L.pos();st('open');
 for(var i=1;i<=10;i++){feed(ws(s,s+i),false);await W(60)} var t=ws(s,s+10)+' الله أكبر';
 feed(t,false);await W(300);feed(t,false);await W(300);feed(t,true);await W(300);st('0.9s');await W(900);st('REAL resend -> dark');
 await fresh();feed('الله أكبر',true);await W(100);await fresh();feed('الحمد لله رب العالمين امين',true);await W(200);await fresh();st('rak2');
 s=L.pos();for(i=1;i<=8;i++){feed(ws(s,s+i),false);await W(60)} feed(ws(s,s+8)+' الله أكبر',false);await W(400);feed(ws(s,s+13),false);await W(1500);st('MISHEARD then corrected -> stays');
 await fresh();s=L.pos();feed('الله أكبر',false);await W(1500);st('forced dark');await fresh();feed(ws(s,s+5),false);await W(500);st('wird heard in dark -> back');
 return o.join('\\n')}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.add_init_script(init('amen',30).replace('2026-12-25','2026-12-26')+"localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');")
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1500); await pg.evaluate("document.getElementById('btnPray').click()"); await pg.wait_for_timeout(2300)
        await pg.evaluate("document.getElementById('prGo').click()"); await pg.wait_for_timeout(300)
        print(await pg.evaluate(JS)); print('errors',errs); await b.close()
asyncio.run(main())
