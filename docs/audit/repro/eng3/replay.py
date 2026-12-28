"""Replays recorded engine cells (real audio) at true speed into the real app (virtual clock)."""
from h import *; from audio import *
_W=json.load(open(HERE+'/../work/warsh.json'))
PG={k:p for s in json.load(open(HERE+'/../work/warsh.json')).values() for k,_,_,p in s}
RJS=r"""async ([cells,extra])=>{var al0=__al,lastQ=__LIVETS.pos(),log=[],t=0;
 for(var c of cells){await __run(320);t+=320;__cell(c);if(window.__each)window.__each(t,log);var q=__LIVETS.isOn()?__LIVETS.pos():-1;if(q!==lastQ){log.push([t,q]);lastQ=q}}
 await __run(extra||3000);var s=__st();s.al=__al-al0;s.log=log;
 var T=function(c){return [...document.querySelectorAll('#rBody .'+c)].map(e=>e.textContent.trim())};s.redw=T('t-miss');s.orw=T('t-hint');s.grw=T('t-soft');s.rep=__LIVETS.report().split('\n').filter(x=>/jump|phrase|qe-check|watchdog|error/.test(x));return s}"""
async def openq(b,key,mode='easy',base=None):
    """mushaf at the page of the first ayah, live tasmee with the Quran engine; position forced to that ayah"""
    g=await page(b,"localStorage.setItem('mk_lt_mode','%s');"%mode,q=True,base=base); await g.evaluate("__QE.load().then(()=>1)"); await openlive(g,PG[key])
    await g.evaluate("k=>{var L=__LIVETS;for(var i=0;i<L.count();i++)if(L.ref(i).k===k){L.setPos(i);return i}return -1}",key); return g

def span(clips):
    """Warsh (key,index) of first and last word of a list of clips named rec/SSSAAA (Hafs numbering), skipping 1:1"""
    ids=[(int(c[-6:-3]),int(c[-3:])) for c in clips if isinstance(c,str)]; ids=[x for x in ids if x!=(1,1)]
    k=lambda s,g:(lambda z:(z[0],z[1]))(_W[str(s)][g]); a,b=ids[0],ids[-1]
    return k(a[0],HF[a]['g'][0]),k(b[0],HF[b]['g'][-1])
FIDX="([k,i])=>{var L=__LIVETS,c=-1;for(var x=0;x<L.count();x++)if(L.ref(x).k===k&&++c===i)return x;return -1}"
