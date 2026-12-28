"""Live tasmee in the mushaf (phone recogniser, perfect recognition, no noise): recite ~45 words, SKIP one whole ayah (>=8 words), go on for ~50 words.
Expected: the skipped ayah is signalled (alarm + red words). Actual in 2.36.0: locate() silently jumps over it: no alarm, no red, words stay hidden, the summary says no remark.
args: [url] n=10 mode=easy|mid|strict ; default compares 9236 and 9231"""
import live_sim as L; from live_sim import *
n=int(A.get('n','8'))
async def one(b,base,pg,r):
    g=await page(b,"localStorage.setItem('mk_lt_mode','%s');"%MODE,base=base); await openlive(g,pg)
    st=await g.evaluate("()=>{var L=__LIVETS,q=L.pos(),r=L.ref(q);if(!r)return null;var c=0;while(q-c-1>=0&&L.ref(q-c-1).k===r.k)c++;return [r.k,c,L.count()-q]}")
    if not st or st[2]<220: await g.context.close(); return None
    a=at[st[0]]+st[1]; m=a+45
    while G[m]['k']==G[m-1]['k']: m+=1
    e=m
    while G[e]['k']==G[m]['k']: e+=1
    if e-m<8 or e-m>45 or m-a>90: await g.context.close(); return None
    ref=list(range(a,m))+list(range(e,e+50)); ws=[h for x in ref for h in (G[x]['h'] or [G[x]['w']])]
    U=[dict(w=u,ms=420,end=i%3==2) for i,u in enumerate(utter(ws,r))]; z=(await g.evaluate(JS,[U,'ios',MODE]))[-1]
    sk=await g.evaluate("([k])=>{var o={red:0,hidden:0,n:0};document.querySelectorAll('#rBody .aya[data-k=\"'+k+'\"] .mw:not(.ano)').forEach(e=>{o.n++;if(e.classList.contains('t-miss')||e.classList.contains('t-hint'))o.red++;if(!e.classList.contains('rev'))o.hidden++});return o}",[G[m]['k']])
    await g.evaluate("__LIVETS.stop()"); await tick(g,300); su=await g.evaluate("(document.querySelector('.ts-panel')||{innerText:''}).innerText.replace(/\\s+/g,' ').slice(0,130)")
    print(' %s page %d skipped %s (%d words): alarms %d, marked %d/%d, still hidden %d | follows after: %s | %s'%(base[-4:],pg,G[m]['k'],e-m,z['al'],sk['red'],sk['n'],sk['hidden'],z['at'],su),g.errs,flush=True); await g.context.close(); return z['al']==0 and sk['red']==0
async def mm():
  async with async_playwright() as p:
    b=await launch(p)
    for base in ([BASE] if any(x.startswith('http') for x in sys.argv) else ['http://localhost:9236','http://localhost:9231']):
        r=random.Random(77); out=[]
        while len(out)<n:
            pg=r.randint(3,590); z=await one(b,base,pg,random.Random(pg))
            if z is not None: out.append(z)
        print(base,'mode',MODE,'REPRODUCED' if any(out) else 'NOT REPRODUCED','silent omission in %d of %d'%(sum(out),len(out)),flush=True)
    await b.close()
if __name__=='__main__': asyncio.run(mm())
