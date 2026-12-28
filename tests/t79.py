import asyncio, json
from playwright.async_api import async_playwright
INIT = """localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_lt_ok','1');
window.SpeechRecognition = function(){ window.__sr=this; this.start=function(){ window.__srStarts=(window.__srStarts||0)+1; }; this.abort=function(){}; };
window.__plays=[]; var _p=HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play=function(){ if(!this.muted) window.__plays.push(this.src.slice(-6)); return _p.call(this).catch(function(){}); };"""
def res(text, fin, alts=None):
    return "(function(){var a=[{transcript:%s}].concat((%s).map(function(t){return {transcript:t}}));a.isFinal=%s;window.__sr.onresult({results:[a],resultIndex:0})})()" % (json.dumps(text), json.dumps(alts or []), 'true' if fin else 'false')
SEQ_OK = ["بسم","بسم الله الرحمن","بسم الله الرحمن الرحيم الحمد","بسم الله الرحمن الرحيم الحمد لله رب العالمين",
  "بسم الله الرحمن الرحيم الحمدلله رب العالمين الرحمن الرحيم مالك",
  "بسم الله الرحمن الرحيم الحمدلله رب العالمين الرحمن الرحيم مالك يوم الدين اياك نعبد",
  "بسم الله الرحمن الرحيم الحمد لله رب العالمين الرحمن الرحيم ملك يوم الدين إياك نعبد وإياك نستعين اهدنا الصراط المستقيم",
  "بسم الله الرحمن الرحيم الحمد لله رب العالمين الرحمن الرحيم ملك يوم الدين إياك نعبد وإياك نستعين اهدنا الصراط المستقيم صراط الذين أنعمت عليهم غير المغضوب عليهم ولا الضالين"]
async def run(p, seq, tag, final_last=True):
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.add_init_script(INIT)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1200)
    await pg.evaluate("window.__HIFZ.openRange(1,1,1,7)"); await pg.wait_for_timeout(2500)
    await pg.evaluate("document.getElementById('hrEdge').click()"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.getElementById('hdLt').click()"); await pg.wait_for_timeout(1500)
    print(tag,'ref:', ' '.join(await pg.evaluate("window.__TASMEE.buildRef(window.__HIFZ.cur()).map(function(r){return r.w})")))
    for k,t in enumerate(seq):
        await pg.evaluate(res(t, final_last and k==len(seq)-1)); await pg.wait_for_timeout(250)
        st=await pg.evaluate("window.__LIVETS._state()"); print(tag, k, 'q',st['q'],'/',st['n'],'red',st['red'],'grey',st['grey'],'hint',st['hint'])
    await pg.wait_for_timeout(1300)
    print(tag,'final', await pg.evaluate("window.__LIVETS._state()"))
    print(tag,'red words:', await pg.evaluate("[].map.call(document.querySelectorAll('#hrBody .w.t-miss'),function(x){return x.textContent}).join(' ')"), '| grey:', await pg.evaluate("[].map.call(document.querySelectorAll('#hrBody .w.t-soft'),function(x){return x.textContent}).join(' ')"), '| orange:', await pg.evaluate("[].map.call(document.querySelectorAll('#hrBody .w.t-hint'),function(x){return x.textContent}).join(' ')"))
    print(tag,'sounds:', await pg.evaluate("window.__plays"), 'flash:', await pg.evaluate("!!document.getElementById('ltFlash')"))
    print(tag,'summary:', (await pg.evaluate("document.getElementById('hdTsP').innerText")).replace('\n',' | ')[:400])
    print(tag,'errors', errs); await b.close()
async def main():
    async with async_playwright() as p:
        await run(p, SEQ_OK, 'OK')
        skip=[s.replace(' يوم الدين','') for s in SEQ_OK]
        await run(p, skip, 'SKIP2')
        one=[s.replace(' يوم','') for s in SEQ_OK]
        await run(p, one, 'SKIP1')
        wrong=SEQ_OK[:6]+[SEQ_OK[5]+" كتاب سماء بحر جبل"]
        await run(p, wrong, 'WRONG', final_last=False)
asyncio.run(main())
