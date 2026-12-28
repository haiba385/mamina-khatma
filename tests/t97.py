import asyncio, random
from playwright.async_api import async_playwright
exec(open('/home/claude/mamina-khatma/tests/t94.py').read().split("A=[")[0].split("PORT=")[0]); PORT='8766'
INIT="""localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_lt_ok','1');localStorage.setItem('cycle_start','2026-12-28');
window.SpeechRecognition=window.webkitSpeechRecognition=function(){var me=this;this.start=function(){window.__sr=me;setTimeout(function(){me.onstart&&me.onstart({type:'start'})},20)};this.abort=function(){}};
window.__say=function(t,f){var a=[{transcript:t,confidence:f?.9:.5}];a.isFinal=!!f;window.__sr.onresult({results:[a],resultIndex:0})};window.__end=function(){var s=window.__sr;s.onend&&s.onend()};"""
S="()=>{var s=__LIVETS._state(),i=__LIVETS.pos(),r=__LIVETS.ref(Math.max(0,i-1));return 'on '+s.on+' at '+(r?r.k+' '+r.w:'-')+' red '+s.red+' orange '+s.hint+' | '+((document.getElementById('ltChip')||{}).textContent||'')}"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    async def new():
        c=await b.new_context(viewport={'width':390,'height':844}); await c.add_init_script(INIT); g=await c.new_page(); g.errs=[]; g.on('pageerror',lambda e:g.errs.append(str(e))); await g.goto('http://localhost:8766/'); await g.wait_for_timeout(1500); return g
    async def say(g,t,step=1):
        w=t.split()
        for k in range(1,len(w)+1,step): await g.evaluate("t=>__say(t,false)",' '.join(w[:k])); await g.wait_for_timeout(130)
        await g.evaluate("t=>__say(t,true)",t); await g.wait_for_timeout(200)
    # 1. نافذة «اتلُ آية» بنص مغلوط
    g=await new(); await g.evaluate("document.querySelector('#tabbar [data-tab=mushaf]').click()"); await g.wait_for_timeout(900)
    await g.evaluate("document.querySelector('[data-recfind]').click()"); await g.wait_for_timeout(500); await g.screenshot(path='/tmp/af1.png')
    await say(g,'محمد رسول الله والدين معه اشداء على القفار'); await g.wait_for_timeout(1800)
    print('1 sheet ->',await g.evaluate("[document.getElementById('reader').hidden,document.getElementById('modal').hidden,document.getElementById('toast').textContent,document.getElementById('rTitle').textContent]"),g.errs); await g.wait_for_timeout(600); print('  ayah top px',await g.evaluate("Math.round(document.querySelector('.aya[data-k=\"48:29\"]').getClientRects()[0].top)")); await g.screenshot(path='/tmp/af2.png')
    # 2. آية مكرّرة
    g=await new(); await g.evaluate("__FIND.sheet()"); await g.wait_for_timeout(500); await say(g,'فبأي آلاء ربكما تكذبان'); await g.wait_for_timeout(300); print('2 repeated ->',await g.evaluate("[document.getElementById('afSt').textContent,document.querySelectorAll('[data-af]').length]")); await g.screenshot(path='/tmp/af3.png')
    # 3. تسميع في المصحف يبدأ من موضع آخر بعيد
    g=await new(); await g.evaluate("__MK.openPage(1)"); await g.wait_for_timeout(1800); await g.evaluate("document.getElementById('rLive').click()"); await g.wait_for_timeout(300); await g.evaluate("document.getElementById('rLtGo').click()"); await g.wait_for_timeout(900)
    print('3 start',await g.evaluate(S)); await say(g,'تبارك الذي بيده الملك وهو على كل شيء قدير'); await g.wait_for_timeout(3500); print('  jumped',await g.evaluate(S),await g.evaluate("document.getElementById('rTitle').textContent"))
    await say(g,'الذي خلق الموت والحياة ليبلوكم ايكم احسن عملا'); await g.wait_for_timeout(1200); print('  continues',await g.evaluate(S),g.errs); await g.screenshot(path='/tmp/af4.png')
    # 4. داخل الورد نفسه لكن بعيد
    g=await new(); await g.evaluate("__MK.openPage(2)"); await g.wait_for_timeout(1800); await g.evaluate("document.getElementById('rLive').click()"); await g.wait_for_timeout(300); await g.evaluate("document.getElementById('rLtGo').click()"); await g.wait_for_timeout(900)
    await say(g,'واتقوا يوما لا تجزي نفس عن نفس شيئا'); await g.wait_for_timeout(1200); print('4 same ward',await g.evaluate(S),g.errs)
    # 5. قراءة مستقرة ثم خلط بآية مشابهة : لا ينتقل
    g=await new(); await g.evaluate("__MK.openPage(2)"); await g.wait_for_timeout(1800); await g.evaluate("document.getElementById('rLive').click()"); await g.wait_for_timeout(300); await g.evaluate("document.getElementById('rLtGo').click()"); await g.wait_for_timeout(900)
    await say(g,'ذلك الكتاب لا ريب فيه هدى للمتقين الذين يؤمنون بالغيب ويقيمون الصلاة'); await g.wait_for_timeout(300); print('5 settled',await g.evaluate(S)); await g.evaluate("__end()"); await g.wait_for_timeout(300)
    await say(g,'ويؤتون الزكاة وهم بالاخرة هم يوقنون'); await g.wait_for_timeout(1300); print('  mixed verse',await g.evaluate(S),g.errs)
    # 6. كلمات مدموجة ومقطّعة
    g=await new(); await g.evaluate("__MK.openPage(2)"); await g.wait_for_timeout(1800); await g.evaluate("document.getElementById('rLive').click()"); await g.wait_for_timeout(300); await g.evaluate("document.getElementById('rLtGo').click()"); await g.wait_for_timeout(900)
    await say(g,'ذلكل كتاب لاريب فيهدى للمت قين الذينيو منون بالغيب ويق يمون الصلاه'); await g.wait_for_timeout(1300); print('6 garbled joins',await g.evaluate(S),g.errs)
    await b.close()
asyncio.run(main())
