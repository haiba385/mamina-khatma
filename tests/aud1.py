import asyncio, json
from playwright.async_api import async_playwright
U='http://localhost:8766/'
BASE="localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_lock_ask','never');"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    async def run(name,init,fn=None,**kw):
        ctx=await b.new_context(viewport={'width':390,'height':844},**kw); await ctx.add_init_script("if(!sessionStorage.i){sessionStorage.i=1;"+BASE+init+"}")
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:140]))
        try:
            await pg.goto(U,wait_until='domcontentloaded'); await pg.wait_for_timeout(1500)
            r=await fn(pg) if fn else await pg.evaluate("({ward:document.getElementById('wardPages').textContent.slice(0,40),grid:document.querySelectorAll('#dayGrid .dcell').length})")
        except Exception as e: r='EXC '+str(e)[:200]
        print(name,'|',r,'|',errs[:3],flush=True); await ctx.close()
    # corruption
    for k in ['completed_pages','mk_read','archived_khatmas','mk_log','mk_last','mk_bookmarks','mk_kh_active','mk_khatmas','mk_act','mk_rec','mk_rec_log','mk_adhkar','mk_adk_custom','mk_tasbih','mk_tslog','mk_notes','cycle_start','mk_hifz','mk_pt']:
        for v in ['null','{"a"','[null]','5']:
            async def f(pg):
                await pg.evaluate("document.querySelector('#tabbar [data-tab=adhkar]').click()"); await pg.wait_for_timeout(250)
                n=await pg.evaluate("document.querySelectorAll('#adkList .dk').length"); 
                await pg.evaluate("document.querySelector('#tabbar [data-tab=tasbih]').click();document.querySelector('#tabbar [data-tab=hifz]').click()"); await pg.wait_for_timeout(150)
                g=await pg.evaluate("document.querySelectorAll('#dayGrid .dcell').length"); return (g,n)
            ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.add_init_script(BASE+"localStorage.setItem(%s,%s);"%(json.dumps(k),json.dumps(v)))
            pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:110]))
            try:
                await pg.goto(U,wait_until='domcontentloaded'); await pg.wait_for_timeout(500); r=await f(pg)
            except Exception as e: r='EXC '+str(e)[:90]
            if errs or r[0]!=30 or r[1]<10: print('CORRUPT',k,v,r,errs[:2],flush=True)
            await ctx.close()
    # sizes
    for w,h in [(320,568),(360,640),(390,844),(844,390),(1280,800)]:
        ctx=await b.new_context(viewport={'width':w,'height':h},has_touch=True); await ctx.add_init_script(BASE); pg=await ctx.new_page()
        await pg.goto(U); await pg.wait_for_timeout(1200)
        for t in ['ward','mushaf','hifz','adhkar','tasbih']:
            await pg.evaluate("document.querySelector('#tabbar [data-tab=%s]').click()"%t); await pg.wait_for_timeout(900)
            r=await pg.evaluate("""()=>{var W=innerWidth,o={over:document.documentElement.scrollWidth-W,small:{},out:[]};document.querySelectorAll('button,a,summary,[role=button],input').forEach(e=>{var r=e.getBoundingClientRect();if(!r.width||!e.checkVisibility())return;if(r.height<36||r.width<36){var k=(e.id||e.className||e.tagName).toString().slice(0,18)+' '+Math.round(r.width)+'x'+Math.round(r.height);o.small[k]=(o.small[k]||0)+1}if(r.left<-1||r.right>W+1)o.out.push((e.id||e.className).toString().slice(0,20))});o.out=[...new Set(o.out)].slice(0,5);o.small=Object.keys(o.small).slice(0,9);o.noname=[...document.querySelectorAll('button')].filter(e=>e.checkVisibility()&&!e.textContent.trim()&&!e.getAttribute('aria-label')&&!e.title).map(e=>e.id||e.className).slice(0,5);return o}""")
            print('SIZE',w,t,json.dumps(r,ensure_ascii=False),flush=True)
        await ctx.close()
    await b.close()
asyncio.run(main())
