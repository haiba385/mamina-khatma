import sys; sys.path.insert(0,__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'regression')); import run as _R
_RT=_R.fake()
# عدّ الأذكار بالصوت
import asyncio, random
src=open('/home/claude/mamina-khatma/tests/t98.py').read(); exec(src.split("S=\"()=>")[0].split("TK='")[0]); 
MAPC=dict(h='ه',k='ك',b='ب',r='ر',m='م',n='ن',s='س',l='ل',y='ي',w='و',t='ت',d='د',q='ق',f='ف',z='ز',H='ح',S='ص',c='ع',x='خ',Z='ظ',g='غ',j='ج')
ar=lambda x:''.join(MAPC.get(c,c) for c in x)
D={'subhan':'subHānaɫɫāh','hamd':'ءalHamdulillāh','akbar':'ءaɫɫāhuءakbar','tahlil':'lāءilāhaءillaɫɫāh','istighfar':'ءastagfiruɫɫāhawaءatūbuءilayh','subhanbihamdih':'subHānaɫɫāhiwabiHamdihsubHānaɫɫāhilcaZīm','hawqala':'lāHawlawalāqūwataءillābillāh','salat':'ءaɫɫāhummaSalliwasallimcalānabīyinamuHammad'}
D={k:ar(v) for k,v in D.items()}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    async def new(x='',tab='tasbih'):
        c=await b.new_context(viewport={'width':390,'height':844}); await c.add_init_script(_RT+INIT+"localStorage.setItem('mk_dv_ok','1');localStorage.setItem('mk_dv_mode','q');"+x); g=await c.new_page(); g.errs=[]; g.on('pageerror',lambda e:g.errs.append(str(e))); await g.goto('http://localhost:8766/'); await g.wait_for_timeout(1700); await g.evaluate("document.querySelector('#tabbar [data-tab=%s]').click()"%tab); await g.wait_for_timeout(700); return g
    N="()=>document.getElementById('tsbText').textContent+' = '+document.getElementById('tsbNum').textContent+' | '+((document.getElementById('dvChip')||{}).textContent||'')"
    g=await new()
    print(await g.evaluate("(D)=>Object.keys(D).map(k=>{var it=JSON.parse(localStorage.mk_tasbih||'null');var t={subhan:'سُبْحَانَ اللَّهِ',hamd:'الْحَمْدُ لِلَّهِ',akbar:'اللَّهُ أَكْبَرُ',tahlil:'لَا إِلَهَ إِلَّا اللَّهُ',istighfar:'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ',subhanbihamdih:'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',hawqala:'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',salat:'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ'}[k];var P=__DV._t.letters(t),S=__DV._t.phon([...D[k]].map((p,i)=>({p:p,start:i,end:i}))).map(x=>x.f).join('');var row={};return k+': '+P+' / '+S+' x7='+__DV._t.countIn(P,S.repeat(7))})",D))
    # جدول التمييز : كل نمط على كل ذكر مكرّر 5
    print(await g.evaluate("(D)=>{var ks=Object.keys(D),T=['سُبْحَانَ اللَّهِ','الْحَمْدُ لِلَّهِ','اللَّهُ أَكْبَرُ','لَا إِلَهَ إِلَّا اللَّهُ','أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ','سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ','لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ','اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ'];return ks.map((k,a)=>k+' heard: '+T.map(t=>__DV._t.countIn(__DV._t.letters(t),__DV._t.phon([...D[k].repeat(5)].map((p,i)=>({p:p,start:i,end:i}))).map(x=>x.f).join(''))).join(' ')).join('\\n')}",D))
    async def ph(x,wait=0): await g.evaluate("x=>__ph(x)",x); await g.wait_for_timeout(wait or 330)
    await g.evaluate("document.getElementById('tsbVoice').click()"); await g.wait_for_timeout(600); print('engine modal',await g.evaluate("(document.getElementById('qeGo')||{}).textContent")); await g.evaluate("document.getElementById('qeGo').click()"); await g.wait_for_timeout(700); print('start',await g.evaluate(N),g.errs)
    for _ in range(35): await ph(D['subhan'],260)
    await g.wait_for_timeout(700); print('35 subhan',await g.evaluate(N))
    for _ in range(5): await ph(D['hamd'],400)
    await g.wait_for_timeout(600); print('then 5 hamd',await g.evaluate(N)); await g.screenshot(path='/tmp/dv1.png')
    await g.evaluate("document.querySelector('[data-dh=tahlil]').click()"); await ph(D['tahlil']*10,900); print('10 tahlil in one breath',await g.evaluate(N))
    await ph(ar('walākinnahumlāyaclamūnamāqultu'),900); print('ordinary speech',await g.evaluate(N)); await g.evaluate("document.getElementById('tsbVoice').click()"); await g.wait_for_timeout(200); print('stopped',await g.evaluate("[__DV.isOn(),document.getElementById('dvChip').hidden,document.getElementById('tsbVoice').textContent]"),g.errs)
    # خدمة الهاتف : نص متراكم يعاد كتابته
    TXT="localStorage.setItem('mk_lt_eng','b');window.SpeechRecognition=window.webkitSpeechRecognition=function(){var me=this;this.start=function(){window.__sr=me;setTimeout(function(){me.onstart&&me.onstart({type:'start'})},20)};this.abort=function(){}};window.__say=function(t,f){var a=[{transcript:t,confidence:.9}];a.isFinal=!!f;window.__sr.onresult({results:[a],resultIndex:0})};window.__end=function(){window.__sr.onend()};"
    g=await new(TXT); await g.evaluate("document.querySelector('[data-dh=tahlil]').click();document.getElementById('tsbVoice').click()"); await g.wait_for_timeout(500)
    for t in ['لا','لا اله','لا اله الا الله','لا اله الا الله لا اله','لا اله الا الله لا اله الا الله','لا إله إلا الله لا إله إلا الله لا إله إلا الله','لا إله إلا الله لا إله إلا الله لا إله إلا الله لا اله الله']: await g.evaluate("t=>__say(t)",t); await g.wait_for_timeout(120)
    await g.evaluate("__end()"); await g.wait_for_timeout(300); await g.evaluate("__say('لا اله الا الله لا اله الا الله',true)"); print('phone text: 4 + 2',await g.evaluate(N),g.errs)
    # بطاقات الأذكار
    g=await new('','adhkar'); await g.evaluate("window.scrollTo(0,0);document.getElementById('adkVoice').click()"); await g.wait_for_timeout(500); await g.evaluate("document.getElementById('qeGo').click()"); await g.wait_for_timeout(700)
    A="()=>document.getElementById('adkCount').textContent+' | '+((document.getElementById('dvChip')||{}).textContent||'')"
    k=await g.evaluate("+[].filter.call(document.querySelectorAll('#adkList .dk'),d=>/^100 /.test((d.querySelector('.dk-cnt')||{}).textContent||''))[0].dataset.k"); await g.evaluate("k=>document.querySelector('.dk[data-k=\"'+k+'\"]').click()",k); print('card',k,await g.evaluate(A))
    for _ in range(6): await ph(ar('subHānaɫɫāhiwabiHamdih'),350)
    await g.wait_for_timeout(500); print('after 1 tap + 6 spoken',await g.evaluate("k=>document.querySelector('.dk[data-k=\"'+k+'\"] .dk-num').textContent",k),await g.evaluate(A),g.errs); await g.screenshot(path='/tmp/dv2.png')
    await g.evaluate("document.querySelector('#tabbar [data-tab=ward]').click()"); await g.wait_for_timeout(200); print('leaves tab -> off',await g.evaluate("!__DV.isOn()"))
    await b.close()
asyncio.run(main())
