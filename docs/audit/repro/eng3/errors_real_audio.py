"""Experiment #6 with REAL audio and real engine: omissions, substitutions, order, repetition, silence, similar ayat, noise.
Audio is edited from everyayah Warsh clips (word cuts from the decoded phoneme times). args: group names among: err noise"""
from replay import *
from replay import _W
A67=R('warsh',67,1,10); Y2=R('yassin',2,2,12); A36=R('warsh',36,1,12)
def build():
    J={};M={}   # M[name]=(first key, mode note, expected marks [(hafs s,a,w)...])
    singles={c:pcm(c) for c in set(A67[:6]+Y2[:9]+A36[1:8])}; cel=run({'one_'+c.replace('/','_'):x for c,x in singles.items()})
    wt=lambda c:wtimes(cel['one_'+c.replace('/','_')]['cells'],int(c[-6:-3]),int(c[-3:]))
    def cut(c,w1,w2=None,rep=None):
        t=wt(c); x=singles[c]; w2=w2 or w1; a=int((t[w1][0]-40)*16); b=int(((t[w2+1][0]-40) if w2+1 in t else t[w2][1])*16); mid=rep if rep is not None else np.zeros(0,np.float32); return np.concatenate([x[:max(a,0)],mid,x[b:]])
    def word(c,w): t=wt(c); return singles[c][int((t[w][0]-40)*16):int((t[w+1][0]-40)*16 if w+1 in t else t[w][1]*16)]
    def add(n,items,first,exp): J[n]=join(items)[0]; M[n]=(first,exp)
    ex=lambda c,a,b=None:[(int(c[-6:-3]),int(c[-3:]),w) for w in range(a,(b or a)+1)]
    for tag,S,i,first in (('A',A67,3,'67:1'),('B',Y2,4,'2:1'),('C',A36,5,'36:1')): # omit a whole ayah
        c=S[i]; n=len(HF[(int(c[-6:-3]),int(c[-3:]))]['c']); add('skipaya_'+tag,S[:i]+S[i+1:i+4],first,ex(c,1,n))
    for k,(S,i,w,first) in enumerate(((A67,1,5,'67:1'),(A67,2,6,'67:1'),(Y2,1,5,'2:1'),(Y2,4,5,'2:1'),(A36,5,3,'36:1'),(A67,3,4,'67:1'))): # omit one word / two words
        c=S[i]; S2=list(S[:i+3]); S2[i]=cut(c,w); add('skip1_%d'%k,S2,first,ex(c,w)); S2=list(S[:i+3]); S2[i]=cut(c,w,w+1); add('skip2_%d'%k,S2,first,ex(c,w,w+1))
        S2=list(S[:i+3]); S2[i]=cut(c,w,w,word(Y2[2],5) if S is not Y2 else word(A67[1],6)); add('wrong_%d'%k,S2,first,ex(c,w))
    add('swap',A67[:2]+[A67[3],A67[2]]+A67[4:6],'67:1',None); add('repeat',A67[:3]+[A67[2]]+A67[3:5],'67:1',[]); add('silence30',A67[:2]+[30.0]+A67[2:4],'67:1',[])
    nz=lambda s:(np.random.default_rng(3).standard_normal(int(s*16000))*.03).astype(np.float32); add('noiseonly20',A67[:2]+[nz(20)]+A67[2:4],'67:1',[])
    add('similar_2_123',['warsh/002122','warsh/002048'],'2:121',None)
    return J,M
async def play(b,name,cells,first,exp,mode):
    g=await openq(b,first,mode); q0=await g.evaluate("__LIVETS.pos()"); s=await g.evaluate(RJS,[cells,3500]); mk=None
    if exp:
        mk=0
        for (a,z,w) in exp:
            G0=HF[(a,z)]['g'][w-1]; k=_W[str(a)][G0]; i=await g.evaluate(FIDX,[k[0],k[1]]); c=await g.evaluate("i=>{var e=__LIVETS.ref(i).el.classList;return e.contains('t-miss')?'R':e.contains('t-hint')?'O':e.contains('t-soft')?'G':e.contains('rev')?'-':'h'}",i); mk=(mk or '') if isinstance(mk,str) else ''; mk+=c
    await g.context.close(); return s,q0,mk,g.errs
async def m():
  J,M=build(); r=run(J)
  async with async_playwright() as p:
    b=await launch(p)
    for mode in ('easy','strict'):
      for n in J:
        s,q0,mk,er=await play(b,n,r[n]['cells'],M[n][0],M[n][1],mode)
        print('%-6s %-14s alarms %d red %s orange %s grey %s | target marks (R red O orange G grey - shown h hidden): %s | end %s | %s'%(mode,n,s['al'],s['redw'][:6],s['orw'][:4],s['grw'][:4],mk,s['at'],s['rep'][:4]),er,flush=True)
    await b.close()
async def noisy_runs():
  J={}; x67=join(A67[:5])[0]; x2=join(Y2[:6])[0]
  for snr in (20,10,5,0):
    for kind in ('white','pink'):
      for seed in (1,2,3): J['n67_%s_%d_%d'%(kind,snr,seed)]=noise(x67,snr,seed,kind)
    J['ny2_pink_%d'%snr]=noise(x2,snr,1,'pink')
  r=run(J)
  async with async_playwright() as p:
    b=await launch(p)
    for n in J:
      cl=A67[:5] if n.startswith('n67') else Y2[:6]; f=span(cl); g=await openq(b,f[0][0],'easy'); q0=await g.evaluate("__LIVETS.pos()"); s=await g.evaluate(RJS,[r[n]['cells'],3000]); e=await g.evaluate(FIDX,list(f[1])); await g.context.close()
      print('%-16s read %d reached %d | alarms %d red %d orange %d grey %d | %s'%(n,e+1-q0,s['q']-q0,s['al'],len(s['redw']),len(s['orw']),len(s['grw']),s['rep'][:3]),flush=True)
    await b.close()
if __name__=='__main__':
    if 'noise' in sys.argv: asyncio.run(noisy_runs())
    else: asyncio.run(m())
