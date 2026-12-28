from lib import *
FSR="""if(!window.SRX){window.SRX={n:0,abort:0,live:0,log:[]};window.SpeechRecognition=window.webkitSpeechRecognition=function(){const me=this;let on=false,t;this.start=()=>{SRX.n++;SRX.live++;on=true;window.__sr=me;setTimeout(()=>{on&&me.onstart&&me.onstart({type:'start'})},10);t=setTimeout(()=>{if(on){on=false;SRX.live--;me.onend&&me.onend()}},8000)};
this.abort=this.stop=()=>{SRX.abort++;clearTimeout(t);if(on){on=false;SRX.live--}}}}"""
TIL="""window.TRK=[];window.__TILAWA={prepareMicrophone(){const p=navigator.mediaDevices.getUserMedia({audio:true}).then(s=>{TRK.push(...s.getTracks());return s});return {p,release(){p.then(s=>s.getTracks().forEach(t=>t.stop()))}}},createTilawa:async()=>({startFreeRecitation:()=>({subscribe(){},evidence:()=>[],dispose(){}}),listen:async(s,o)=>{const st=await (o.prepared?o.prepared.p:navigator.mediaDevices.getUserMedia({audio:true}).then(x=>{TRK.push(...x.getTracks());return x}));return {stop:async()=>st.getTracks().forEach(t=>t.stop())}}})};"""
Q="""()=>{const c=document.getElementById('ltChip'),v=e=>{if(!e||e.hidden)return false;const r=e.getBoundingClientRect();return r.width>0&&r.bottom>0&&r.top<innerHeight&&getComputedStyle(e).visibility!='hidden'};let top='';if(v(c)){const r=c.getBoundingClientRect();const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);top=e===c?'on top':'covered by '+(e&&(e.id||e.className))}
return {on:__LIVETS.isOn(),reader:!reader.hidden,live:SRX.live,starts:SRX.n,aborts:SRX.abort,tracks:(window.TRK||[]).map(t=>t.readyState),chip:v(c)?c.textContent.slice(0,45)+' ['+top+']':'none',modal:modal.hidden?'':mTitle.textContent}}"""
def begin(b,port,q):
    a=phone(b,port,n=1); a.p.add_init_script(FSR+(TIL if q else '')); 
    if q: a.ctx.grant_permissions(['microphone'],origin=a.base.rstrip('/')); a.js("localStorage.setItem('mk_lt_eng','q');localStorage.setItem('mk_qe_ok','1')")
    a.js("localStorage.setItem('mk_lt_ok','1')"); a.reload()
    if q: a.js("__QE.load().then(()=>1)")
    a.click('#btnRead'); a.p.wait_for_selector('#rBody .aya'); a.tick(800); a.click('#rLive'); a.tick(200); a.click('#rLtGo'); a.p.wait_for_timeout(300); a.tick(600); a.p.wait_for_timeout(200); a.tick(300); return a
def hide(a): a.js("()=>{Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});Object.defineProperty(document,'visibilityState',{get:()=>'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('blur'))}")
WAYS={'control: mic button':lambda a:a.click('#rLive'),'X button':lambda a:a.click('#rClose'),'Escape':lambda a:a.p.keyboard.press('Escape'),'other tab':lambda a:a.click('.tab[data-tab="adhkar"]'),'X then hifz tab':lambda a:(a.click('#rClose'),a.click('.tab[data-tab="hifz"]')),'settings window':lambda a:a.click('#btnSettings'),'hidden (background)':hide,'X then hidden':lambda a:(a.click('#rClose'),hide(a)),'open another wird':lambda a:a.js("__MK.openPage(300)"),'back button':lambda a:a.p.go_back()}
def f(b,port):
    for q in ([0,1] if port==9236 else [0]):
        print('=====',port,'quran engine' if q else 'phone speech service')
        for w,fn in WAYS.items():
            if q and w not in('control: mic button','X button','hidden (background)','other tab'): continue
            for i in range(3):
                a=begin(b,port,q); x=a.js(Q)
                try:
                    fn(a); a.tick(60000); a.p.wait_for_timeout(100); y=a.js(Q)
                except Exception as e: y='page left: '+a.p.url
                if i==0: print(w,'\n   start',x,'\n   +60s ',y)
                else: print('   again',y if isinstance(y,str) else (y['on'],y['live'],y['starts'],y['tracks'],y['chip'][:20]))
                if w=='X button' and i==0: a.p.screenshot(path=f'v5_{port}_{q}.png')
                if w=='X button' and not q and i==0:
                    a.js("()=>{const r=[{transcript:'كلام خاص بعد الإغلاق',confidence:.9}];r.isFinal=true;__sr.onresult({results:[r],resultIndex:0})}"); a.tick(300); print('   speech after closing ->',a.js(Q)['chip'])
                    for m in (10,50,30,60): 
                        a.tick(m*60000); z=a.js(Q); print('   later +%d min'%m,z)
                a.ctx.close()
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    for p in sys.argv[1:] or ['9236','9231']: f(b,int(p))
    b.close()
