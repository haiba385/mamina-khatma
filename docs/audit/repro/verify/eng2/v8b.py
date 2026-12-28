"""V8 part b: other pairs, block delivery, phone-service text path. SYNTHETIC phonemes: letters() of the dhikr text + a vowel after each consonant, streamed through the real dhikrvoice.js/adhkar.js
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

NOW=__import__('datetime').date.today().isoformat()
def one(b,cur,lst,text,block=160,textmode=False,n=10):
    c,pg=boot(b,{'mk_tasbih':json.dumps({'list':lst,'cur':cur,'n':{},'tot':{},'day':{'d':NOW,'n':0}}),**({'mk_lt_eng':'b'} if textmode else {})})
    pg.evaluate("document.querySelector('#tabbar [data-tab=tasbih]').click()"); pg.evaluate(SAY.replace("if(cb)cb(L.slice())","if(cb&&(now-t0)%%%d<160)cb(L.slice())"%block).replace("let cb=null","const t0=now;let cb=null"))
    if textmode: pg.evaluate("()=>{window.__cb=null;__LIVETS.wantQ=()=>false;__LIVETS.ensure=g=>g();__LIVETS.dictate=(cb,st)=>{window.__cb=cb;st('on');return()=>{}}}")
    pg.evaluate("document.querySelector('#tsbVoice').click()"); pg.wait_for_timeout(100)
    if textmode: pg.evaluate("([t,n])=>{const w=t.replace(/[\u064B-\u0652\u0670،.]/g,'').split(/\\s+/);let cur='';for(let i=0;i<n;i++)for(const x of w){cur=(cur+' '+x).trim();__ADV(400);__cb(cur,false,cur,1)}}",[text,n])
    else: pg.evaluate("([t,n])=>{for(let i=0;i<n;i++)__SAY(t,80,800);for(let j=0;j<10;j++)__SAY('',80,160)}",[text,n])
    T=pg.evaluate("JSON.parse(localStorage.mk_tasbih||'{}')"); r={k:v for k,v in T['n'].items() if v}; e=pg.er[:1]; c.close(); return r,T['cur'],e
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'])
    c,pg=boot(b,{}); src=pg.evaluate("fetch('/adhkar.js').then(r=>r.text())"); c.close()
    D=[['subhan','سُبْحَانَ اللَّهِ'],['hamd','الْحَمْدُ لِلَّهِ'],['akbar','اللَّهُ أَكْبَرُ'],['tahlil','لَا إِلَهَ إِلَّا اللَّهُ'],['istighfar','أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ'],['subhanbihamdih','سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ'],['hawqala','لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ'],['salat','اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ']]
    L=[{'id':i,'t':t,'g':100} for i,t in D]; tx=dict(D)
    for rep in range(3): print('rep',rep,'default list, long tasbih:',{bl:one(b,'subhanbihamdih',L,tx['subhanbihamdih'],bl) for bl in (160,640,1120)})
    print('phone service (text) same dhikr:',[one(b,'subhanbihamdih',L,tx['subhanbihamdih'],textmode=True) for _ in range(3)])
    print('phone service (text) subhan:',one(b,'subhan',L,tx['subhan'],textmode=True))
    print('start on «subhan», say the long one:',one(b,'subhan',L,tx['subhanbihamdih']))
    for t in ('سبحان الله وبحمده','الحمد لله رب العالمين','الله أكبر كبيرا','لا إله إلا الله وحده لا شريك له','لا إله إلا أنت سبحانك إني كنت من الظالمين','أستغفر الله','اللهم صل على محمد'):
        X=L+[{'id':'cX','t':t,'g':100,'custom':True}]; print('own dhikr «%s» said 10x:'%t,one(b,'cX',X,t),'| text service:',one(b,'cX',X,t,textmode=True))
    b.close()
