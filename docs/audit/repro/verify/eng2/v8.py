"""V8 (independent). SYNTHETIC phonemes: letters() of the dhikr text + a vowel after each consonant, streamed through the real dhikrvoice.js/adhkar.js
via a stub of __QE.raw (engine output replaced, module code untouched). Virtual clock: 80 ms per phoneme, a tick each 160 ms. usage: v8.py [url]"""
import sys,os,json
from playwright.sync_api import sync_playwright
url=(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:9236').rstrip('/')+'/'
SAY="""()=>{let now=Date.now();const D=Date.now;Date.now=()=>now;let cb=null,L=[],f=10;window.__QE._t.fake({});
 window.__QE.raw=(c,st)=>{cb=c;L=[];st('on');return()=>{cb=null}};window.__QE.supported=()=>true;
 const tick=()=>{now+=160;if(cb)cb(L.slice())};
 window.__SAY=(text,ms,gap)=>{const w=__DV._t.letters(text);for(const ch of w){for(const p of [ch,'a']){L.push({p:p,start:f,end:f+Math.max(1,Math.round(ms/80)-1)});f+=Math.round(ms/80);for(let t=0;t<ms;t+=160)tick()}}for(let t=0;t<gap;t+=160)tick();f+=Math.round(gap/80)};window.__ADV=x=>{now+=x}}"""
def boot(b,d):
    c=b.new_context(viewport={'width':390,'height':844},locale='ar',service_workers='block'); pg=c.new_page(); pg.er=[]; pg.on('pageerror',lambda e:pg.er.append(str(e)[:100]))
    pg.goto(url+'data/meta.json'); pg.evaluate("d=>{for(const k in d)localStorage.setItem(k,d[k])}",{'mk_welcomed':'1','mk_lock_ask':'never','mk_lt_eng':'q','mk_dv_ok':'1','mk_lt_ok':'1','mk_qe_ok':'1',**d})
    pg.goto(url); pg.wait_for_function("window.__MK&&window.__DV&&window.__QE&&window.__ABOUT",timeout=60000); pg.wait_for_timeout(900); return c,pg
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'])
    c,pg=boot(b,{}); pg.evaluate("document.querySelector('#tabbar [data-tab=tasbih]').click()"); pg.wait_for_timeout(300)
    ids=pg.evaluate("[...document.querySelectorAll('[data-dh]')].map(x=>x.dataset.dh)"); texts={}
    for i in ids: pg.evaluate("i=>document.querySelector('[data-dh=\"'+i+'\"]').click()",i); texts[i]=pg.inner_text('#tsbText')
    c.close(); print('letters',{i:None for i in []})
    print('== TASBIH: dhikr selected and said 10 times (3 speeds: slow 160 ms/phoneme, normal 80, continuous without pause)')
    for i in ids:
        for ms,gap,nm in ((160,1200,'slow'),(80,800,'normal'),(80,0,'nopause')):
            c,pg=boot(b,{}); pg.evaluate("i=>{document.querySelector('#tabbar [data-tab=tasbih]').click();document.querySelector('[data-dh=\"'+i+'\"]').click()}",i); pg.evaluate(SAY); pg.evaluate("document.querySelector('#tsbVoice').click()"); pg.wait_for_timeout(100)
            pg.evaluate("([t,m,g])=>{for(let i=0;i<10;i++)__SAY(t,m,g);for(let j=0;j<8;j++)__SAY('',80,160)}",[texts[i],ms,gap]); T=pg.evaluate("JSON.parse(localStorage.mk_tasbih||'{}')")
            n={k:v for k,v in (T.get('n') or {}).items() if v}; print('  %-14s %-8s -> %s now on: %s %s'%(i,nm,n,T.get('cur'),'' if n=={i:10} and T.get('cur')==i else '<<< WRONG'),pg.er[:1])
            if i=='subhanbihamdih' and nm=='normal':
                k=pg.evaluate("()=>{__DV.stop();let c=0;while(+document.querySelector('#tsbNum').textContent>0&&c<99){document.querySelector('#tsbUndo').click();c++}return c}"); print('     undo: %d presses of ↶ needed, current dhikr stays %s'%(k,pg.evaluate("JSON.parse(localStorage.mk_tasbih).cur")))
            c.close()
    print('== ADHKAR CARDS: each dhikr said its number of times, in order')
    for seg in ('m','e'):
        for ms,gap,nm in ((80,800,'normal'),(160,1200,'slow'),(80,320,'fast')):
            c,pg=boot(b,{}); pg.evaluate("s=>{document.querySelector('#tabbar [data-tab=adhkar]').click();document.querySelector('[data-adk=\"'+s+'\"]').click()}",seg); pg.wait_for_selector('#adkList .dk'); pg.evaluate(SAY)
            ch=pg.evaluate("s=>fetch('/data/adhkar.json').then(r=>r.json()).then(d=>(d.chapters||d)[s=='m'?26:27].i.map(x=>[x.x,x.c]))",seg)
            pg.evaluate("document.querySelector('#adkVoice').click()"); pg.wait_for_timeout(100); prev={}; bad=[]
            for k,(x,cn) in enumerate(ch):
                pg.evaluate("([t,m,g,n])=>{for(let i=0;i<n;i++)__SAY(t,m,g);for(let j=0;j<4;j++)__SAY('',80,160)}",[x,ms,gap,cn]); st=pg.evaluate("s=>JSON.parse(localStorage.mk_adhkar)[s]",seg); d={q:v-prev.get(q,0) for q,v in st.items() if v!=prev.get(q,0)}; prev=st
                if d!={str(k):cn}: bad.append((k+1,cn,x[:28],d))
                on=pg.evaluate("__DV.isOn()")
                if not on: bad.append((k+1,'counter stopped')); break
            print('  ',seg,nm,'items',len(ch),'wrong:',bad,pg.er[:1]); c.close()
    b.close()
