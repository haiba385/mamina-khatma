"""Build audio scenarios from the cached recitations and run the real engine (native) on them. jobs(names->pcm) returns name->cells"""
import json,os,subprocess,hashlib,difflib,numpy as np
from rec import pcm,sil,cat,noise,HERE,WORK
HF={(x['s'],x['a']):x for x in json.load(open(HERE+'/../work/hafs.json'))}
def C(rec,*ids): return ['%s/%s'%(rec,i) for i in ids]
def R(rec,s,a,b): return ['%s/%03d%03d'%(rec,s,i) for i in range(a,b+1)]
def join(items,gap=.35):
    """items: clip names | float (silence, s) | ndarray ; returns pcm, marks[(name,t0,t1)] in ms"""
    out=[];t=0;marks=[]
    for it in items:
        x=sil(it) if isinstance(it,(int,float)) else it if isinstance(it,np.ndarray) else pcm(it)
        marks.append((it if isinstance(it,str) else 'sil' if isinstance(it,(int,float)) else 'pcm',t/16,(t+len(x))/16)); out.append(x); t+=len(x)
        if isinstance(it,str) and gap: out.append(sil(gap)); t+=int(gap*16000)
    return np.concatenate(out),marks
def run(jobs,par=1):
    J=[]
    for n,x in jobs.items():
        h=hashlib.md5(x.astype('<f4').tobytes()).hexdigest()[:10]; f=WORK+n+'.'+h
        if not os.path.exists(f+'.json'): x.astype('<f4').tofile(f+'.f32'); J.append(dict(pcm=f+'.f32',out=f+'.json'))
    if J:
        import tempfile
        P=[]
        for k in range(par):
            t=WORK+'jobs%d_%d.json'%(os.getpid(),k); json.dump(J[k::par],open(t,'w')); P.append(subprocess.Popen(['node',HERE+'/engine_node.mjs',t],stdout=subprocess.DEVNULL))
        for p in P: assert p.wait()==0
        for j in J: os.remove(j['pcm'])
    return {n:json.load(open(WORK+n+'.'+hashlib.md5(x.astype('<f4').tobytes()).hexdigest()[:10]+'.json')) for n,x in jobs.items()}
def wtimes(cells,s,a,t0=0):
    """word -> (start ms, end ms) by aligning the decoded phonemes of one ayah clip with the reference"""
    ph=[p for c in cells for p in c['ph']]; o=''.join(p['p'] for p in ph); x=HF[(s,a)]; ref='';own=[]
    for i,c in enumerate(x['c']): ref+=c; own+=[i]*len(c)
    sm=difflib.SequenceMatcher(None,ref,o,autojunk=False); W={}
    for i,j,n in sm.get_matching_blocks():
        for k in range(n): W.setdefault(own[i+k]+1,[]).append(ph[j+k])
    return {w:(min(q['start'] for q in v)*40,max(q['end'] for q in v)*40+40) for w,v in W.items()}
