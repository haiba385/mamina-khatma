"""Prayers built from phonemes, decoded by the REAL Tilawa tracker (enginesim.mjs), or as text for the phone's recogniser; run in the real app."""
from replay import *; import tempfile,random
TR=dict(zip('hkbrmnsltdqfzHSTDcxZgjŠwyGʕ','هكبرمنسلتدقفزحصطضعخظغجشويقع'))
def ph(x):
    m={'h':'ه','k':'ك','b':'ب','B':'B','r':'ʀ','m':'م','n':'ن','s':'س','l':'ل','L':'ɫ','t':'ت','d':'د','q':'ق','f':'ف','z':'ز','H':'ح','S':'ص','T':'ط','D':'ض','c':'ع','x':'خ','Z':'ظ','g':'غ','j':'ج','$':'ش','w':'و','y':'ي',"'":'ء','D':'ض','a':'a','i':'i','u':'u','A':'ā','I':'ī','U':'ū','7':'ذ','6':'ث'}
    return ''.join(m[c] for c in x if c!=' ')
P=dict(takbir=ph("'aLAhu 'akBar"),amin=ph("'AmIn"),tasmi=ph("samica LAhuliman Hamidah"),tahmid=ph("rabanA walakal Hamd"),salam=ph("'asalAmucalaykum"),salamR=ph("'asalAmucalaykum waraHmatuLAh"),
 ruku=ph("suBHAna rabiyalcaZIm"),sujud=ph("suBHAna rabiyal'aclA"),rabbighfir=ph("rabigfirlI"),done=ph("'intahayt"),
 tash=ph("'ataHiyAtulilAh 'azAkiyAtulilAh 'aTayibAtuSalawAtulilAh 'asalAmucalayka 'ayuhanabiyu waraHmatuLAhi wabarakAtuh 'asalAmucalaynA wacalA cibAdiLAhiSAliHIn 'a$hadu'alA'ilAha'ilaLAh waHdahulA$arIkalah wa'a$hadu'anamuHamadancaBduhuwarasUluh"),
 iftitah=ph("suBHAnakaLAhumawabiHamdik watabArakasmuk watacAlAjaduk walA'ilAhagayruk"))
HAF=json.load(open(HERE+'/../work/hafs.json')); HI={(x['s'],x['a']):i for i,x in enumerate(HAF)}
def ayat(a,b,pause=20):
    """phoneme segments of Hafs ayat a..b ((s,a),(s,a)), waqf at each end"""
    return [(''.join(x['c'][:-1])+x['wq'],pause) for x in HAF[HI[a]:HI[b]+1]]
FAT=[(''.join(x['c'][:-1])+x['wq'],15) for x in HAF[1:7]]
def cells(segs_list,speed=1,gap=1):
    """[[ (phonemes|None, pause frames after), ...], ...] -> cells of the real tracker, for many independent streams"""
    J=[]
    for segs in segs_list:
        s=[]
        for x,pau in segs:
            if x: s+= [dict(p=c,d=speed,g=gap) for c in x]; s[-1]['g']=pau
            else: s.append(dict(p='',d=0,g=pau))
        J.append(s)
    t=tempfile.mkdtemp(); json.dump(J,open(t+'/j','w'))
    open(t+'/g.mjs','w').write("import fs from 'fs';import {run} from '%s/enginesim.mjs';fs.writeFileSync('%s/o',JSON.stringify(JSON.parse(fs.readFileSync('%s/j')).map(s=>run(s))));process.exit(0)"%(HERE,t,t))
    subprocess.run(['node',t+'/g.mjs'],check=True,stdout=subprocess.DEVNULL); return json.load(open(t+'/o'))
PJS=r"""async ([cells])=>{var log=[],last='',t=0;for(var c of cells){await __run(320);t+=320;__cell(c);var s=__PRAY.state(),k=s.st+'/'+s.phase+'/'+(s.st==='read'?s.mode:'')+' rk'+s.rk+' c'+s.c+' pn'+s.pn;if(k!==last){log.push([t,k,__LIVETS.pos()]);last=k}}
 var s=__PRAY.state(),L=__LIVETS,r=L.ref(L.pos());return {log:log,st:s,pos:L.pos(),at:r?r.k:'',rec:localStorage.getItem('last_page_record')||'',modal:document.getElementById('modal').hidden?'':document.getElementById('modal').innerText.slice(0,80),ph:L.report().split('\n').filter(x=>/phrase/.test(x)).map(x=>x.replace(' qe-phrase','')).join(',')}}"""
async def openpray(b,key,how='amen',q=True,fat=20,rk=2,speed=7,base=None,ua=IUA,clock=True):
    g=await page(b,"localStorage.setItem('mk_pr_how','%s');localStorage.setItem('mk_pr_fat','%d');localStorage.setItem('mk_pr_rk','%d');localStorage.setItem('mk_pr_speed','%d');"%(how,fat,rk,speed),q=q,base=base,ua=ua)
    if q: await g.evaluate("__QE.load().then(()=>1)")
    await g.evaluate("([k,p])=>__MK.recordAt(k,p)",[key,PG[key]]); await tick(g,300)
    await g.evaluate("document.getElementById('modal').hidden||__MK.closeModal();__PRAY.sheet()")
    for _ in range(40):
        await tick(g,150); await g.wait_for_timeout(20)
        if await g.evaluate("!!document.getElementById('prGo')&&!document.getElementById('modal').hidden"): break
    await g.evaluate("document.getElementById('prGo').click()"); await tick(g,900); await g.wait_for_timeout(30); await tick(g,300)
    return g
def show(r): return ' > '.join('%.1fs %s q%s'%(a/1000,k,q) for a,k,q in r['log'])
