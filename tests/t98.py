import sys; sys.path.insert(0,__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'regression')); import run as _R
_RT=_R.fake()
# المحرّك القرآني : اختبار الوصلة بأحداث محاكاة بصيغة Tilawa (الموضع بترقيم حفص، وأصوات الحروف)
import asyncio, json
from playwright.async_api import async_playwright
INIT="""localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_lt_ok','1');localStorage.setItem('mk_lt_eng','q');localStorage.setItem('mk_qe_ok','1');localStorage.setItem('cycle_start','2026-12-28');delete window.SpeechRecognition;delete window.webkitSpeechRecognition;
window.__fake={ev:[],t:0,f:0,startFreeRecitation:function(){var F=window.__fake;F.subs=[];F.ev=[];return {subscribe:function(f){F.subs.push(f)},evidence:function(){return F.ev},dispose:function(){},now:function(){return F.t}}},listen:function(s,o){window.__opens=(window.__opens||0)+1;return Promise.resolve({stop:function(){window.__closes=(window.__closes||0)+1;return Promise.resolve()}})}};
window.__TILAWA={createTilawa:function(o){window.__opts=o;return Promise.resolve(window.__fake)},prepareMicrophone:function(){return {release:function(){}}}};
window.__pos=function(s,a,w,sa,sw,st){var F=window.__fake;F.t+=350;F.subs.forEach(f=>f({type:'position',state:st||'locked',timeMs:F.t,observed:[{word:{surah:s,ayah:a,word:w},span:{start:{surah:s,ayah:sa||a,word:sw||1},end:{surah:s,ayah:a,word:w}},confidence:.9}]}))};
window.__chk=function(s,a,w,c){var F=window.__fake;F.subs.forEach(f=>f({type:'checker',state:'confirmed',errorClass:c,timeMs:F.t,location:{surah:s,ayah:a,word:w}}))};
window.__ph=function(str){var F=window.__fake;[...str].forEach(function(p){F.ev.push({phonemes:[{p:p,start:F.f,end:F.f+1,conf:.9}],posteriors:{startFrame:F.f,nFrames:3}});F.f+=3})};window.__sil=function(){var F=window.__fake;F.f+=20;F.ev.push({phonemes:[],posteriors:{startFrame:F.f,nFrames:1}})};"""
TK='ءaɫɫāhuءakbar'; AM='ءāmīn'; TS='samiعaɫɫāhulimanحamidah'; SL='ءassalāmuعalaykum'; RH='waraحmatuɫɫāh'; DN='ءintahayt'
MAPC=dict(h='ه',k='ك',b='ب',r='ر',m='م',n='ن',s='س',l='ل',y='ي',w='و',t='ت',d='د',q='ق',f='ف')
MAPC['š']='ش'
ar=lambda x:''.join(MAPC.get(c,c) for c in x)
TK,AM,TS,SL,RH,DN=map(ar,(TK,AM,TS,SL,RH,DN))
S="()=>{var s=__LIVETS._state(),i=__LIVETS.pos(),r=__LIVETS.ref(Math.max(0,i-1));return 'on '+s.on+' at '+(r?r.k+' '+r.w:'-')+' red '+s.red+' orange '+s.hint+' grey '+s.grey+' | '+((document.getElementById('ltChip')||{}).textContent||'')}"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    async def new(x=''):
        c=await b.new_context(viewport={'width':390,'height':844}); await c.add_init_script(_RT+INIT+x); g=await c.new_page(); g.errs=[]; g.on('pageerror',lambda e:g.errs.append(str(e))); await g.goto('http://localhost:8766/'); await g.wait_for_timeout(1500); return g
    g=await new(); print('map',await g.evaluate("__QE.load().then(()=>[[2,2,1],[2,6,1],[57,24,11],[9,40,3],[1,1,2],[114,6,3]].map(x=>{var w=__QE._t.toG(...x);return x.join(':')+'='+(w?w.k+' '+w.w:null)}))"), 'telemetry',await g.evaluate("__opts.telemetry"))
    print('phrases',await g.evaluate("(L)=>L.map(function(x){var f=0,l=[...x].map(p=>({p:p,start:f+=3,end:f+1}));return __QE._t.phr(l,f+20)})",[ar(z) for z in (TK,AM,TS,'rabbanāwalakalحamd',SL,DN,'waɫɫāhuعalākullišayءinqadīr','ءilāحīn','ءinnallaذīnakafarū','ءamīn','walaذikruɫɫāhiءakbar')]))
    # تسميع في المصحف
    await g.evaluate("__MK.openPage(2)"); await g.wait_for_timeout(1800); await g.evaluate("document.getElementById('rLive').click()"); await g.wait_for_timeout(300); await g.screenshot(path='/tmp/q1.png'); await g.evaluate("document.getElementById('rLtGo').click()"); await g.wait_for_timeout(900); print('start',await g.evaluate(S),g.errs)
    for w in range(1,8): await g.evaluate("w=>__pos(2,2,w,2,1,w<4?'ambiguous':'locked')",w); await g.wait_for_timeout(120)
    for w in range(1,9): await g.evaluate("w=>__pos(2,3,w,2,1)",w); await g.wait_for_timeout(120)
    await g.wait_for_timeout(300); print('follows 2:2-3',await g.evaluate(S))
    await g.wait_for_timeout(2200); 
    for w in (1,2,3,4): await g.evaluate("w=>__pos(2,4,w,2,1)",w); await g.wait_for_timeout(120)
    await g.evaluate("__chk(2,4,3,'omitted_word')"); await g.wait_for_timeout(200); print('greys',await g.evaluate("[].map.call(document.querySelectorAll('#rBody .t-soft'),e=>e.textContent)")); print('after renewal + single omission',await g.evaluate(S),'mic opens',await g.evaluate("__opens"))
    await g.evaluate("__chk(2,4,2,'wrong_word')"); await g.wait_for_timeout(200); print('wrong word',await g.evaluate(S))
    for w in (1,2,3,4,5): await g.evaluate("w=>__pos(67,2,w,2,1)",w); await g.wait_for_timeout(150)
    for w in range(6,14): await g.evaluate("w=>__pos(67,2,w,2,1)",w); await g.wait_for_timeout(150)
    await g.wait_for_timeout(2500); print('moved far',await g.evaluate(S),g.errs)
    # اتلُ آية
    g=await new(); await g.evaluate("__QE.load()"); await g.evaluate("__FIND.sheet()"); await g.wait_for_timeout(500)
    for w in range(1,7): await g.evaluate("w=>__pos(48,29,w,29,1)",w); await g.wait_for_timeout(150)
    await g.wait_for_timeout(1800); print('find sheet ->',await g.evaluate("[document.getElementById('reader').hidden,document.getElementById('toast').textContent]"),g.errs)
    # وضع الصلاة
    for how in ('amen','takbir'):
        g=await new("localStorage.setItem('mk_pr_how','%s');localStorage.setItem('mk_pr_fat','0');"%how); await g.evaluate("document.getElementById('btnPray').click()"); await g.wait_for_timeout(2300); await g.evaluate("document.getElementById('prGo').click()"); await g.wait_for_timeout(1200)
        if how=='amen': print('ensure modal:',await g.evaluate("[document.getElementById('modal').hidden,(document.getElementById('qeGo')||{}).textContent]"))
        await g.evaluate("document.getElementById('qeGo').click()"); await g.wait_for_timeout(900)
        P="()=>{var s=__PRAY.state();return s.st+'/'+s.phase+' c'+s.c+' rak'+s.rak+' q'+__LIVETS.pos()}"
        async def say(x,wait=2300): await g.evaluate("x=>{__ph(x);__sil()}",x); await g.wait_for_timeout(wait)
        print(how,'start',await g.evaluate(P)); await say(TK); print(' ihram',await g.evaluate(P))
        for w in range(1,5): await g.evaluate("w=>__pos(1,2,w,2,1)",w); await g.wait_for_timeout(150)
        await say(AM); print(' amin',await g.evaluate(P))
        for w in range(1,8): await g.evaluate("w=>__pos(2,2,w,2,1)",w); await g.wait_for_timeout(250)
        print(' read',await g.evaluate(P)); await say(TK); print(' ruku',await g.evaluate(P)); await say(TS)
        for _ in range(3): await say(TK)
        print(' sujud',await g.evaluate(P)); await say(TK); print(' qiyam',await g.evaluate(P)); await say(AM); print(' amin2',await g.evaluate(P)); await say(TK); await say(SL+RH); print(' salam',await g.evaluate(P)); await say(DN); print(' done',await g.evaluate(P)); await g.wait_for_timeout(5500); print(' mic closed',await g.evaluate("[window.__opens,window.__closes]"),g.errs)
    await b.close()
asyncio.run(main())
