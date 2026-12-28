# دقّة معرفة الآية مع نص إملائي (حفص) وأخطاء تشبه أخطاء خدمة الصوت العامة
import asyncio, json, random
from playwright.async_api import async_playwright
H=[x for x in json.load(open('/home/claude/asr/hafs.json'))]; random.seed(5)
SIM={'ق':'كغ','ك':'ق','ص':'س','س':'صث','ط':'ت','ت':'طد','ض':'دظ','د':'ضت','ذ':'زد','ز':'ذس','ث':'سف','ح':'هع','ه':'ح','ع':'اح','غ':'قخ','خ':'غح','ن':'مل','م':'نب','ل':'نر','ر':'لو','ب':'مف','ف':'بث','و':'','ي':''}
words=[w for x in H for w in x['text_clean'].replace('\ufeff','').split()]
def noise(ws,p):
    out=[]
    for w in ws:
        r=random.random()
        if r<p*0.35: out.append(random.choice(words)); continue      # كلمة أخرى تماما
        if r<p*0.5: continue                                          # كلمة لم تُسمع
        w=''.join((random.choice(SIM[c]) if SIM.get(c) and random.random()<p*0.45 else c) for c in w if random.random()>p*0.08)
        if out and random.random()<p*0.2: out[-1]+=w
        else: out.append(w)
    return ' '.join(out)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=await b.new_page(); await g.goto('http://localhost:8766/'); await g.wait_for_timeout(1500)
    print('build ms',await g.evaluate("(async()=>{var t=performance.now();await __FIND.ready();return Math.round(performance.now()-t)})()"))
    m=json.load(open('/home/claude/mamina-khatma/public/data/warsh2hafs.json')); h2w={}
    for s in m:
        for a,l in m[s].items():
            for h in l: h2w.setdefault((int(s),h),set()).add(int(a))
    for n in (3,4,5,7,10):
        for pr in (0,0.3,0.6):
            T=[]
            while len(T)<250:
                x=random.choice(H); w=x['text_clean'].replace('\ufeff','').split()
                if len(w)<n: continue
                T.append((x['surah'],x['ayah'],noise(w[:n],pr)))
            r=await g.evaluate("(T)=>{var t=performance.now();var o=T.map(x=>{var J=__FIND.judge(__FIND.find(x));return [J.state,J.best?J.best.k:'',J.best?J.best.endK:'',J.list?J.list.map(y=>y.k):[]]});return {o:o,ms:(performance.now()-t)/T.length}}",[t[2] for t in T])
            ok=wrong=many=manyok=none=0
            for t,o in zip(T,r['o']):
                want={'%d:%d'%(t[0],a) for a in h2w.get((t[0],t[1]),{t[1]})}
                near=lambda k: k in want or any(int(k.split(':')[0])==t[0] and abs(int(k.split(':')[1])-int(v.split(':')[1]))<=1 for v in want)
                if o[0]=='one':
                    if near(o[1]) or near(o[2]): ok+=1
                    else: wrong+=1
                elif o[0]=='many': many+=1; manyok+=any(near(k) for k in o[3])
                else: none+=1
            print('words %2d noise %.1f | direct %3d%% wrong %2d%% choose %2d%% (contains it %d/%d) none %2d%% | %.1f ms'%(n,pr,ok/2.5,wrong/2.5,many/2.5,manyok,many,none/2.5,r['ms']))
    await b.close()
asyncio.run(main())
