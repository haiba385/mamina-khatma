import asyncio, sys
from playwright.async_api import async_playwright
exec(open('t87.py').read().split('ST=')[0].split('import async_playwright')[1])
PORT=sys.argv[1] if len(sys.argv)>1 else '8766'
JS="""async function(a){var R=window.__PRAY,L=window.__LIVETS,out={},W=function(m){return new Promise(r=>setTimeout(r,m))};
 function feed(alts,f){var r=alts.map(function(t){return{transcript:t}});r.isFinal=f;window.__sr.onresult({results:[r],resultIndex:0})}
 function st(){return R.state().st+'/'+R.state().phase}
 var s=-1;for(var i=0;i<L.count()-20;i++)if(L.ref(i).k==='2:5'){s=i;break} if(s<0)return 'no 2:5';
 async function begin(p){L.setPos(p);feed(['امين'],true);await W(150);window.__sr.onend();await W(250)}
 var txt=[];for(i=s;i<s+16;i++)txt.push(L.ref(i).w); out.verse=txt.join(' ');
 await begin(s); out.open=st();
 var half=txt.slice(0,4).join(' ');
 for(const [n,x] of a){feed([half+' '+x,half+' '+x],false);await W(500);out[n]=st();await W(1500);out[n]+=' > '+st();if(R.state().st==='off')return out;if(R.state().st!=='read'){window.__sr.onend();await W(250);await begin(s)}else{window.__sr.onend();await W(250);L.setPos(s)}}
 return out}"""
CASES=[['salam','السلام عليكم'],['salam_antahayt','السلام عليكم انتهيت'],['antahayt','انتهيت'],['kafaru=akbar','الله أكبر سواء عليهم أنذرتهم'],['REAL takbir','الله أكبر'],['REAL samia','سمع الله لمن حمده'],['REAL full salam','السلام عليكم ورحمة الله']]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for c in CASES:
            ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.add_init_script(init('amen',30).replace('2026-12-25','2026-12-26')+"localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');")
            pg=await ctx.new_page()
            await pg.goto('http://localhost:%s/'%PORT); await pg.wait_for_timeout(1500); await pg.evaluate("document.getElementById('btnPray').click()"); await pg.wait_for_timeout(2300)
            await pg.evaluate("document.getElementById('prGo').click()"); await pg.wait_for_timeout(300)
            print(PORT,await pg.evaluate(JS,[c]),flush=True); await ctx.close()
        await b.close()
asyncio.run(main())
