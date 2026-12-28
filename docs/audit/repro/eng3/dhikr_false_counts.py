"""Experiment #8 (b): ordinary phrases and neighbouring dhikrs: which ones are counted as the current dhikr (text path and phoneme path);
 (c) Android service that sends only settled finals (no drafts) in one session: identical utterances are merged by fold() -> under-count."""
from prayer_lib import ph
from dhikr_text_counts import *
TALKP={'إن شاء الله':"'in$A'aLAh",'ما شاء الله':"mA$A'aLAh",'والله':"waLAh",'لا والله':"lAwaLAh",'بإذن الله':"bi'i7niLAh",'جزاك الله خيرا':"jazAkaLAhuxayrA",'بسم الله الرحمن الرحيم':"bismiLAhiraHmAniraHIm",'السلام عليكم ورحمة الله':"'asalAmucalaykumwaraHmatuLAh",'بارك الله فيك':"bArakaLAhufIk",'يا الله':"yA'aLAh",'الله يهديك':"'aLAhyahdIk",'رحمه الله':"raHimahuLAh",'عبد الله':"cabduLAh",'أكبر من هذا':"'akbarminhA7A",'أستغفر الله':"'astagfiruLAh",'كيف حالك اليوم':"kayfaHAluka'alyawm",'نعم إن شاء الله غدا نذهب إلى السوق':"nacam'in$A'aLAhgadana7habu'ilasUq"}
TT=dict(subhan='سُبْحَانَ اللَّهِ',hamd='الْحَمْدُ لِلَّهِ',akbar='اللَّهُ أَكْبَرُ',tahlil='لَا إِلَهَ إِلَّا اللَّهُ',istighfar='أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ',subhanbihamdih='سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',hawqala='لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',salat='اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ')
DP=dict(subhan="suBHAnaLAh",hamd="'alHamdulilAh",akbar="'aLAhu'akBar",tahlil="lA'ilAha'ilaLAh",istighfar="'astagfiruLAhawa'atUbu'ilayh",subhanbihamdih="suBHAnaLAhiwabiHamdih",hawqala="lAHawlawalAquwata'ilAbilAh",salat="'aLAhumaSaliwasalimcalAnabiyinAmuHamaD")
async def m2():
  async with async_playwright() as p:
    b=await launch(p); g=await new(b,IUA)
    # pure matching
    r=await g.evaluate(r"""([TT,rows])=>{var D=__DV._t,nh=x=>x.replace(/ء/g,'').replace(/(.)\1+/g,'$1'),o=[];rows.forEach(function(q){var S=nh(D.letters(q[0])),F=D.phon([...q[1]].map((p,i)=>({p:p,start:i,end:i}))).map(x=>x.f).join('');Object.keys(TT).forEach(function(k){var P=D.letters(TT[k]);var a=D.countIn(nh(P),S),b=D.countIn(P,F);if(a||b)o.push([q[0],k,a,b])})});return o}""",[TT,[[t,ph(v)] for t,v in TALKP.items()]+[[D[k] if k!='subhanbihamdih' else 'سبحان الله وبحمده',ph(DP[k])] for k in DP]])
    print('heard phrase | current dhikr | text path counts | phoneme path counts')
    for x in r: print('  ',x)
    # full chain with ordinary talk
    for k,t in (('tahlil','ان شاء الله'),('subhan','ما شاء الله'),('tahlil','ما شاء الله')):
        for rep in range(3):
            await g.evaluate("k=>document.querySelector('[data-dh='+k+']').click()",k); await tick(g,200); await g.evaluate("document.getElementById('tsbVoice').click()"); await tick(g,500)
            n=await g.evaluate(JS,[t,5,'ios','slow',TALK]); await g.evaluate("__DV.stop()"); print('current',k,'| said 5x',t,'| counted',n, await g.evaluate("document.getElementById('tsbText').textContent"))
    g=await new(b,AUA)
    for k in ('subhan','subhanbihamdih','tahlil','istighfar'):
        for end in (False,True):
            await g.evaluate("k=>document.querySelector('[data-dh='+k+']').click()",k); await tick(g,200); await g.evaluate("document.getElementById('tsbVoice').click()"); await tick(g,500)
            n=await g.evaluate("async([t,end])=>{var a=+document.getElementById('tsbNum').textContent;for(var i=0;i<10;i++){__and(t,true);await __run(1200);if(end){__srend();await __run(400)}}return +document.getElementById('tsbNum').textContent-a}",[D[k] if k!='subhanbihamdih' else 'سبحان الله وبحمده',end]); await g.evaluate("__DV.stop()"); print('Android finals only, session ends each time=%s, %s: said 10 counted %d'%(end,k,n))
    await b.close()
asyncio.run(m2())
