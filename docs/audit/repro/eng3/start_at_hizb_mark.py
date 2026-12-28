"""Starting prayer mode when the saved position is an ayah that begins with the quarter mark U+06DE (every hizb/juz start, i.e. the normal ward boundaries).
Expected: the mode starts at the first word of that ayah. Prints where it starts, for N such ayat. args: [url] n=24"""
from prayer_lib import *
A=dict(a.split('=') for a in sys.argv[1:] if '=' in a and not a.startswith('http')); N=int(A.get('n','24')); eng=False
async def m():
  L=json.load(open(HERE+'/../work/hizb.json')); L=L[::max(1,len(L)//N)]+[['41:37',480]]; off=[];dead=[]
  async with async_playwright() as p:
    b=await launch(p)
    for k,pg in L:
        PG[k]=pg; g=await openpray(b,k,'amen',q=eng); await tick(g,1000)
        z=await g.evaluate("k=>{var L=__LIVETS,q=L.pos(),f=-1;for(var i=0;i<L.count();i++)if(L.ref(i).k===k){f=i;break}return [__PRAY.state().st,q,f,L.count(),document.getElementById('toast').textContent]}",k)
        if z[0]=='off': dead.append(k)
        elif z[1]!=z[2]: off.append((k,z[1]-z[2]))
        print(k,'state',z[0],'starts at word',z[1],'first word of the ayah',z[2],'of',z[3],'offset',z[1]-z[2],z[4][:40],g.errs,flush=True); await g.context.close()
    await b.close()
  print('REPRODUCED' if off or dead else 'NOT REPRODUCED','late start:',off,'mode stops at once:',dead)
asyncio.run(m())
