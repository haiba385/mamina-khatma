"""Experiment #7, phone recogniser path: two rak'as read aloud from random places with recognition noise (text of the real Quran).
Measures: opens on amin / takbir, screen going dark while reading, ruku' detected, and saved position vs the last word really read (ahead = words skipped).
args: how=amen|takbir style=ios|and p=0.1 n=20 seed=1"""
from live_sim import *; from prayer_lib import openpray,PG
HOW=A.get('how','amen')
PT=r"""async ([U,STY])=>{var S=STY==='and'?__and:__ios,log=[],last='',t0=Date.now(),out=[];
 function lg(tag){var s=__PRAY.state(),k=s.st+'/'+s.phase+'/'+(s.st==='read'?s.mode:'');if(k!==last){log.push([Math.round((Date.now()-t0)/100)/10,tag,k,__LIVETS.pos()]);last=k}}
 lg('start');for(var u of U){for(var i=1;i<=u.w.length;i++){await __run(u.ms||420);S(u.w.slice(0,i).join(' '),false);await __run(20);lg(u.tag)}
  await __run(u.sil||300);S(u.w.join(' '),true);lg(u.tag);if(STY==='and'||u.end){await __run(150);__srend()}for(var z=0;z<(u.gap||350);z+=200){await __run(200);lg(u.tag)}
  out.push([u.tag,__PRAY.state().st,__PRAY.state().phase,__LIVETS.pos()])}
 return {log:log,out:out,modal:document.getElementById('modal').hidden}}"""
FT='الحمد لله رب العالمين الرحمن الرحيم مالك يوم الدين اياك نعبد واياك نستعين اهدنا الصراط المستقيم صراط الذين انعمت عليهم غير المغضوب عليهم ولا الضالين'.split()
def raka(r,ref,a,n,P):
    U=[dict(tag='takbir',w=['الله','اكبر'],gap=1500)]
    U+=[dict(tag='fatiha',w=x,end=0) for x in (noisy(FT[:9],P,r),noisy(FT[9:13],P,r) or ['و'],noisy(FT[13:],P,r))]
    U+=[dict(tag='amin',w=['امين'],gap=1200)]
    ws=[h for g in range(a,a+n) for h in (G[g]['h'] or [G[g]['w']])]
    U+=[dict(tag='read',w=noisy(u,P,r) or ['و'],ms=r.randint(330,560),end=r.random()<.35) for u in utter(ws,r)]
    U+=[dict(tag='ruku',w=['الله','اكبر'],gap=2600),dict(tag='tasmi',w='سمع الله لمن حمده'.split(),gap=900),dict(tag='s1',w=['الله','اكبر'],gap=3500),dict(tag='s2',w=['الله','اكبر'],gap=2500),dict(tag='s3',w=['الله','اكبر'],gap=3500)]
    return U
async def main():
  r=random.Random(SEED); res=[]; dark=0; ahead=[];nof=0;late=0
  async with async_playwright() as p:
    b=await launch(p)
    for i in range(N):
        r=random.Random(SEED*977+i)
        while 1:
            a=r.randrange(100,len(G)-600)
            if G[a]['k']!=G[a-1]['k'] and G[a]['k'].split(':')[0]==G[a+300]['k'].split(':')[0]: break
        n1,n2=r.randint(40,110),r.randint(40,110); g=await openpray(b,G[a]['k'],HOW,q=False,ua=AUA if STY=='and' else IUA); q0=await g.evaluate("__LIVETS.pos()")
        U=raka(r,None,a,n1,P); x=await g.evaluate(PT,[U,STY]); m1=x['log'] and x['out']
        qs=[o for o in x['out'] if o[0]=='ruku'][-1]; sv1=qs[3]-q0; rd=[l for l in x['log'] if l[1]=='read']; dk=[l for l in rd if not l[2].startswith('read')]
        opened=[o for o in x['out'] if o[0]=='amin'][-1][1]=='read'
        stop=qs[1]=='wait'
        w=G[a+sv1]['k'] if 0<=sv1 else '?'; tr=G[a+n1]['k']; back=sum(1 for z in range(a+sv1,-1,-1) if G[z]['k']==w)-1; savedstart=sv1-back  # REC keeps the ayah: next opening is at pos
        res.append((G[a]['k'],n1,sv1,sv1-n1,opened,bool(dk),stop)); dark+=bool(dk)
        print(G[a]['k'],'read',n1,'saved',sv1,'diff',sv1-n1,'opened',opened,'dark while reading',dk,'ruku seen',stop,g.errs,flush=True)
        if dk or not opened or not stop: print('    ',x['log'])
        await g.context.close()
    await b.close()
  d=[x[3] for x in res if x[6]]
  print('prayer how=%s style=%s p=%.2f rakas=%d: not opened %d | dark while reading %d | ruku missed %d | saved ahead of the reader: %d (max +%d) , behind >12 words: %d (min %d)'%(HOW,STY,P,len(res),sum(not x[4] for x in res),dark,sum(not x[6] for x in res),sum(z>0 for z in d),max(d+[0]),sum(z<-12 for z in d),min(d+[0])))
if __name__=='__main__': asyncio.run(main())
