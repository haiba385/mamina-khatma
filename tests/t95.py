import asyncio
src=open('t94.py').read(); exec(src.split('async def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    g=await page(b); await g.evaluate("document.getElementById('hdLt').click()"); await g.wait_for_timeout(900)
    for x in [A[0],A[1],A[1],A[2],A[3]]:
        await recite(g,[x]); print('E',x,'|',await g.evaluate(S))
    print(await g.evaluate("[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14].map(i=>__LIVETS.ref(i).w).join(' ')"))
    # وضع الصلاة على أندرويد
    for how in ('amen','takbir'):
        c=await b.new_context(viewport={'width':360,'height':780},user_agent=UA); await c.add_init_script(INIT+"localStorage.setItem('mk_pr_how','%s');localStorage.setItem('mk_pr_fat','0');localStorage.setItem('cycle_start','2026-12-28');"%how); g=await c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)))
        await g.goto('http://localhost:8766/'); await g.wait_for_timeout(1500); await g.evaluate("document.getElementById('btnPray').click()"); await g.wait_for_timeout(2300); await g.evaluate("document.getElementById('prGo').click()"); await g.wait_for_timeout(500)
        P="()=>{var s=__PRAY.state();return s.st+'/'+s.phase+' c'+s.c+' rak'+s.rak+' q'+__LIVETS.pos()}"
        async def say(t,end=True): await recite(g,[t],endeach=end)
        print(how,'start',await g.evaluate(P))
        await say('الله أكبر'); print(' ihram',await g.evaluate(P))
        await say('الحمد لله رب العالمين'); await say('ولا الضالين آمين'); print(' amen',await g.evaluate(P))
        w=await g.evaluate("(()=>{var p=__LIVETS.pos(),o=[];for(var i=p;i<p+14;i++)o.push(__LIVETS.ref(i).w);return o})()")
        await say(' '.join(w[:7])); await say(' '.join(w[7:14])); print(' read 14',await g.evaluate(P))
        await say('الله أكبر'); await g.wait_for_timeout(700); print(' ruku',await g.evaluate(P))
        await say('سمع الله لمن حمده')
        for i in range(3): await say('الله أكبر')
        print(' 3 sujud',await g.evaluate(P)); await say('الله أكبر'); print(' qiyam',await g.evaluate(P))
        await say('الحمد لله رب العالمين'); await say('آمين'); print(' amen2',await g.evaluate(P),errs)
    await b.close()
asyncio.run(main())
