"""Experiment #6 with the phone's recogniser: whole pages read from the real Warsh text, heard as Hafs dictation text with recognition noise.
 usage: live_sim.py [url] style=ios|and err=none|skipaya|skip2|skip1|wrong|repeat|similar p=0.1 mode=easy|mid|strict n=20 seed=1"""
from h import *; import random
A=dict(a.split('=') for a in sys.argv[1:] if '=' in a and not a.startswith('http'))
STY,ERR,P,MODE,N,SEED=A.get('style','ios'),A.get('err','none'),float(A.get('p','0')),A.get('mode','easy'),int(A.get('n','20')),int(A.get('seed','1'))
Wd=json.load(open(HERE+'/../work/warsh.json')); HH=json.load(open(HERE+'/../work/hafs.json'))
G=[];at={}
for s in sorted(Wd,key=int):
    b=len(G)
    for i,(k,_,w,p) in enumerate(Wd[s]): at.setdefault(k,len(G)); G.append(dict(k=k,w=w,p=p,h=[]))
    for x in HH:
        if x['s']==int(s):
            for h,g in zip(x['h'],x['g']):
                if g is not None: G[b+g]['h'].append(h)
# Warsh ayah 1:1 = Hafs 1:2 ; words with no Hafs source are read as written
SIM={'ق':'كغ','ك':'ق','ص':'س','س':'صث','ط':'ت','ت':'طد','ض':'دظ','د':'ضت','ذ':'زد','ز':'ذس','ث':'سف','ح':'هع','ه':'ح','ع':'اح','غ':'قخ','خ':'غح','ن':'مل','م':'نب','ل':'نر','ر':'لو','ب':'مف','ف':'بث'}
VOC=[h for g in G for h in g['h']]
def noisy(ws,p,r):
    o=[]
    for w in ws:
        x=r.random()
        if x<p*.15: o.append(r.choice(VOC)); continue
        if x<p*.35: continue
        if x<p*.85: k=r.randrange(len(w)); w=w[:k]+(r.choice(SIM[w[k]]) if w[k] in SIM else '')+w[k+1:]
        elif x<p and o: o[-1]+=w; continue
        if w: o.append(w)
    return o
JS=r"""async ([U,STY,mode])=>{ /* U : utterances [{w:[..words], drop}] */
 localStorage.setItem('mk_lt_mode',mode);var al0=__al,S=STY==='and'?__and:__ios,tr=[];
 for(var u of U){var k0=0;for(var i=1;i<=u.w.length;i++){await __run(u.ms||420);if(!__LIVETS.isOn()&&!document.getElementById('reader').hidden){await __run(1500)}S(u.w.slice(k0,i).join(' '),false)}
  await __run(u.sil||300);S(u.w.join(' '),true);if(STY==='and'||u.end){await __run(150);__srend()}await __run(u.gap||350);var s=__st();s.al=__al-al0;tr.push(s)}
 await __run(1600);var s=__st();s.al=__al-al0;tr.push(s);var rep=__LIVETS.report?__LIVETS.report():'';s.jumps=(rep.match(/ jump /g)||[]).length;return tr}"""
def utter(ws,r):
    o=[];i=0
    while i<len(ws): n=r.randint(5,11); o.append(ws[i:i+n]); i+=n
    return o
async def session(b,pg,r):
    g=await page(b,"localStorage.setItem('mk_lt_mode','%s');"%MODE,ua=AUA if STY=='and' else IUA); await openlive(g,pg)
    st=await g.evaluate("()=>{var L=__LIVETS,q=L.pos(),r=L.ref(q);if(!r)return null;var c=0;while(q-c-1>=0&&L.ref(q-c-1).k===r.k)c++;return [r.k,c,L.count()-q]}")
    if not st: await g.context.close(); return None
    a=at[st[0]]+st[1]; n=min(st[2]-1,130); ref=list(range(a,a+n)); info=None; mid=a+n//2
    while mid<a+n-30 and G[mid]['k']==G[mid-1]['k']: mid+=1   # start of an ayah near the middle
    if ERR=='skipaya':
        e=mid
        while G[e]['k']==G[mid]['k']: e+=1
        if e-mid<3 or e>a+n-8: await g.context.close(); return None
        ref=[x for x in ref if not mid<=x<e]; info=(mid,e)
    if ERR in('skip1','skip2','wrong'):
        m=mid+2+r.randrange(4); k={'skip1':1,'skip2':2,'wrong':1}[ERR]; info=(m,m+k)
        if ERR!='wrong': ref=[x for x in ref if not m<=x<m+k]
    if ERR=='repeat':
        e=mid
        while G[e]['k']==G[mid]['k']: e+=1
        i=ref.index(mid); ref=ref[:i+e-mid]+ref[i:] if e-mid<60 else ref; info=(mid,e)
    ws=[]
    for x in ref:
        if ERR=='wrong' and x==info[0]: ws.append(r.choice(VOC)); continue
        ws+=G[x]['h'] or [G[x]['w']]
    U=[dict(w=noisy(u,P,r) or ['و'],ms=r.randint(330,560),end=r.random()<.35) for u in utter(ws,r)]
    if not hasattr(session,'x'): session.x=1
    tr=await g.evaluate(JS,[U,STY,MODE]); z=tr[-1]
    bad=await g.evaluate("()=>[...document.querySelectorAll('#rBody .t-miss,#rBody .t-hint')].map(e=>e.textContent).slice(0,8)")
    end=await g.evaluate("([k,c])=>{var L=__LIVETS,q=L.pos();for(var i=0;i<L.count();i++)if(L.ref(i).k===k)return q-i-c;return null}",[st[0],st[1]])
    res=dict(page=pg,start=st[0],want=n,got=end,al=z['al'],red=z['red'],hint=z['hint'],grey=z['grey'],jumps=z['jumps'],on=z['on'],bad=bad,err=g.errs)
    await g.context.close(); return res
async def m():
  r=random.Random(SEED); out=[]
  async with async_playwright() as p:
    b=await launch(p); pages=[r.randint(2,600) for _ in range(N*2)]
    for pg in pages:
        if len(out)>=N: break
        z=await session(b,pg,random.Random(SEED*1000+pg))
        if z: out.append(z)
    await b.close()
  w=sum(z['want'] for z in out)
  print('style=%s err=%s p=%.2f mode=%s | sessions %d words %d | with alarm %d, alarms %d | red %d orange %d grey %d | jumps %d | lost(position >15 words off) %d | js errors %d'%(STY,ERR,P,MODE,len(out),w,sum(z['al']>0 for z in out),sum(z['al'] for z in out),sum(z['red'] for z in out),sum(z['hint'] for z in out),sum(z['grey'] for z in out),sum(z['jumps'] for z in out),sum(z['got'] is None or abs(z['got']-z['want'])>15 for z in out),sum(len(z['err']) for z in out)))
  if 'v' in A:
    for z in out: print('  ',z)
if __name__=='__main__': asyncio.run(m())
