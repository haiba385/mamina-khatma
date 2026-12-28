import asyncio, sys
from playwright.async_api import async_playwright
exec(open('t87.py').read().split('ST=')[0].split('import async_playwright')[1])
PORT=sys.argv[1]
JS="""async function(how){var R=window.__PRAY,L=window.__LIVETS,o=[],W=function(m){return new Promise(r=>setTimeout(r,m))};
 function feed(t,f){var r=[{transcript:t}];r.isFinal=f;window.__sr.onresult({results:[r],resultIndex:0})} function st(n){o.push(n+'='+R.state().st+'/'+R.state().phase)}
 var s=0;for(var i=0;i<L.count()-20;i++)if(L.ref(i).k==='2:5'){s=i;break} L.setPos(s);
 if(how==='idle'){st('start');feed('انتهيت',true);await W(300);st('dark+antahayt');return o.join(' ')}
 feed(how==='amen'?'امين':'الله أكبر',true);await W(150);window.__sr.onend();await W(250);if(how==='takbir'){feed('الحمد لله رب العالمين امين',true);await W(150);window.__sr.onend();await W(250)} st('open');
 var w=[];for(i=s;i<s+3;i++)w.push(L.ref(i).w);w=w.join(' ');
 feed(w+' السلام عليكم',false);await W(500);st('sawaun>salam');feed(w+' السلام عليكم انتهيت',false);await W(500);st('andhartahum>antahayt');return o.join(' ')}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for c in ['amen','takbir','idle']:
            ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.add_init_script(init('takbir' if c=='takbir' else 'amen',30).replace('2026-12-25','2026-12-26')+"localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');")
            pg=await ctx.new_page()
            await pg.goto('http://localhost:%s/'%PORT); await pg.wait_for_timeout(1500); await pg.evaluate("document.getElementById('btnPray').click()"); await pg.wait_for_timeout(2300)
            await pg.evaluate("document.getElementById('prGo').click()"); await pg.wait_for_timeout(300)
            print(PORT,c,await pg.evaluate(JS,c),flush=True); await ctx.close()
        await b.close()
asyncio.run(main())
