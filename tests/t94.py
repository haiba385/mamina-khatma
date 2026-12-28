# محاكاة Chrome على أندرويد : كل مسودّة نتيجة «نهائية» بثقة صفر في موضع جديد، ثم نص مؤكّد، ثم انتهاء الجلسة بعد كل نفَس
import asyncio, sys, random
from playwright.async_api import async_playwright
PORT=sys.argv[1] if len(sys.argv)>1 else '8766'
UA='Mozilla/5.0 (Linux; Android 14; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'
INIT="""localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_lt_ok','1');
window.__st=0;window.__err=null;window.SpeechRecognition=window.webkitSpeechRecognition=function(){var me=this;this.start=function(){window.__st++;window.__sr=me;me.res=[];if(window.__throw){window.__throw--;throw new DOMException('x','InvalidStateError')}setTimeout(function(){if(window.__err){var e=window.__err.shift();if(!window.__err.length)window.__err=null;if(e){me.onerror&&me.onerror({error:e});me.onend&&me.onend();return}}me.onstart&&me.onstart({type:'start'})},20)};this.abort=function(){}};
window.__say=function(t,conf){var s=window.__sr,a=[{transcript:t,confidence:conf}];a.isFinal=true;s.res=(s.res||[]).concat([a]);s.onresult&&s.onresult({results:s.res,resultIndex:s.res.length-1})};
window.__end=function(){var s=window.__sr;s.onend&&s.onend()};"""
A=["بسم الله الرحمن الرحيم","الحمد لله رب العالمين","الرحمن الرحيم مالك يوم الدين","إياك نعبد وإياك نستعين","اهدنا الصراط المستقيم صراط الذين أنعمت عليهم","غير المغضوب عليهم ولا الضالين"]
async def page(b,ua=UA):
    c=await b.new_context(viewport={'width':360,'height':780},user_agent=ua); await c.add_init_script(INIT); g=await c.new_page(); g.errs=[]; g.on('pageerror',lambda e:g.errs.append(str(e)))
    await g.goto('http://localhost:%s/'%PORT); await g.wait_for_timeout(1200); await g.evaluate("window.__HIFZ.openRange(1,1,1,7)"); await g.wait_for_timeout(2300)
    await g.evaluate("document.getElementById('hrEdge').click()"); await g.wait_for_timeout(200); return g
S="()=>{var s=window.__LIVETS._state();return 'on '+s.on+' q'+s.q+'/'+s.n+' red '+s.red+' orange '+s.hint+' grey '+s.grey}"
async def recite(g,parts,endeach=True,final=True,step=1):
    for t in parts:
        w=t.split()
        for k in range(1,len(w)+1,step):
            await g.evaluate("t=>__say(t,0)",' '.join(w[:k])); await g.wait_for_timeout(120)
        if final: await g.evaluate("t=>__say(t,.9)",t); await g.wait_for_timeout(60)
        if endeach: await g.evaluate("__end()"); await g.wait_for_timeout(220)
    await g.wait_for_timeout(1100)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    async def go(): 
        g=await page(b); await g.evaluate("document.getElementById('hdLt').click()"); await g.wait_for_timeout(900); return g
    g=await go(); await recite(g,A); print('A correct, session per breath |',await g.evaluate(S),g.errs)
    g=await go(); await recite(g,A,endeach=False); print('B correct, one long session   |',await g.evaluate(S),g.errs)
    g=await go(); await recite(g,A,final=False); print('C drafts only, no confidence   |',await g.evaluate(S),g.errs)
    g=await go(); await recite(g,[A[0],A[1],"الرحمن الرحيم",A[3],A[4]]); print('D skipped 3 words -> red       |',await g.evaluate(S),g.errs)
    g=await go(); await recite(g,[A[0],A[1],A[1],A[2]]); print('E ayah repeated -> no alarm    |',await g.evaluate(S),g.errs)
    if PORT=='8766':
        g=await page(b); await g.evaluate("__err=['network','network'];document.getElementById('hdLt').click()"); await g.wait_for_timeout(1200); print('F chip:',await g.evaluate("(document.getElementById('ltChip')||{}).textContent")); await g.wait_for_timeout(4200); await recite(g,A[:2]); print('F recovers from network        |',await g.evaluate(S))
        g=await page(b); await g.evaluate("__err=['language-not-supported'];document.getElementById('hdLt').click()"); await g.wait_for_timeout(1300); await recite(g,A[:2]); print('G language fallback            |',await g.evaluate(S), await g.evaluate("__LIVETS.report().split('\\n')[2]"))
        g=await go(); await recite(g,A[:2]); await g.screenshot(path='/tmp/and.png')
        g=await go()
        for _ in range(4): await g.evaluate("__sr.onerror({error:'no-speech'});__end()"); await g.wait_for_timeout(300)
        print('H silent chip:',await g.evaluate("document.getElementById('ltChip').textContent"))
        g=await page(b); await g.evaluate("__err=['audio-capture'];document.getElementById('hdLt').click()"); await g.wait_for_timeout(1200); print('I modal:',(await g.evaluate("document.getElementById('mBody').innerText"))[:120].replace('\n',' '))
        g=await go(); await recite(g,A[:1]); print(await g.evaluate("__LIVETS.report()"))
    await b.close()
asyncio.run(main())
