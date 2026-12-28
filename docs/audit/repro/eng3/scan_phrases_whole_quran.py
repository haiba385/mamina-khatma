"""Experiment #7 (phoneme path): recites the WHOLE Quran (reference phonemes of the engine, one 1 s pause after each ayah) through the real
qengine.js phrases() and lists every ayah where a prayer word is emitted.  Usage: python3 scan_phrases_whole_quran.py [url] [gap=1|2]"""
from h import *
GAP=next((int(a[4:]) for a in sys.argv if a.startswith('gap=')),1); PAUSE=next((int(a[6:]) for a in sys.argv if a.startswith('pause=')),25)
H=json.load(open(HERE+'/../work/hafs.json'))
JS="""async ([L,GAP,PAUSE])=>{var hits=[],cur='',last=[];__QE.setLog(function(t,d){if(t==='qe-phrase')hits.push([d,cur,last.slice(-3).join(' | ')])});
 var r=new __QE.SR(),txt=[];r.onresult=function(){};r.onend=function(){mk()};function mk(){r=new __QE.SR();r.onresult=function(){};r.onend=mk;r.start()}r.start();await __run(200);
 var f=8,buf=[],end=8;
 async function flush(to){while(end<=to){var c=buf.filter(function(x){return x.end<end});buf=buf.filter(function(x){return x.end>=end});__cell({end:end,ph:c,ev:[]});end+=8;await __run(320)}}
 for(var x of L){cur=x[0];last.push(x[1]);var s=x[1];for(var p of s){buf.push({p:p,start:f,end:f,conf:.9});f+=1+GAP}f+=PAUSE;await flush(f-2)}
 return hits}"""
async def m():
  async with async_playwright() as p:
    b=await launch(p); out={}
    async def part(ss):
        g=await page(b,q=True); await g.evaluate("__QE.load().then(()=>1)")
        for s in ss:
            L=[['%d:%d'%(x['s'],x['a']),''.join(x['c'][:-1])+x['wq']] for x in H if x['s']==s]
            for k,a,_ in await g.evaluate(JS,[L,GAP,PAUSE]): out.setdefault(k,[]).append(a)
            await g.evaluate("__QE.close()"); await g.clock.run_for(100)
        assert not g.errs,g.errs
    await asyncio.gather(part(range(1,16)),part(range(16,115)))
    print('gap',GAP,'pause',PAUSE)
    for k in out: print(k,len(out[k]),sorted(set(out[k]),key=lambda z:tuple(map(int,z.split(':')))))
    await b.close()
asyncio.run(m())
