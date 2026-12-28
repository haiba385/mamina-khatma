"""Shared data: Warsh rows as the app builds them, Hafs words+phonemes (tilawa ref), wordmap toG re-implemented from qengine.js:31-36."""
import json,re,unicodedata,os
S=os.environ.get('AUDIT','/tmp/claude-0/s/785542743540/scratchpad/audit')+'/'
SRC=S+'src236/public/'
def sk(w):
    w=unicodedata.normalize('NFC',str(w)); w=re.sub('[\u064b-\u0670\u06df-\u06ed\u06d6-\u06db\u0640]' if 0 else '[ً-ٰٟۖ-ۭـ]','',w)
    w=w.replace('ؤ','و').replace('ئ','ي'); w=re.sub('[ٱأإآءا]','',w); w=re.sub('[ىےۓ]','ي',w).replace('ة','ه')
    return re.sub('[^ء-ي]','',w)
rows=json.load(open(SRC+'qd/warsh/data/warshData_v10.json'))
ROWS=[(int(str(x['page']).split('-')[0]),x['sura_no'],x['aya_no'],str(x['aya_text']).strip()) for x in rows]
W={}
for p,s,a,t in ROWS:
    for i,w in enumerate(re.split('[\\s\u00a0]+',re.sub('[\u0660-\u0669]','',t))):
        if w and sk(w): W.setdefault(s,[]).append(dict(k='%d:%d'%(s,a),i=i,w=w,p=p))
R=json.load(open(S+'tilawa/package/assets/ref-v6-45.json')); D=R['dict']
H=[(x[0],x[1],x[2],x[3] if len(x)>3 else None) for x in R['packedAyahs']]
WM=json.load(open(SRC+'data/wordmap.json'))
def toG(s,a,w):
    m=WM['m'].get(str(s))
    if not m or (s==1 and a==1): return None
    if a-1>=len(m['g']) or m['g'][a-1] is None: return None
    g=m['g'][a-1]+w-1
    d=0
    for x in m.get('x') or []:
        if x[0]==a and w>=x[1]: d=x[2]
    g+=d
    return max(0,min(len(W[s])-1,g))
def imlai(t):
    t=t.replace('وٰ','ا').replace('ىٰ','ى').replace('ٱ','ا').replace('ـٰ','ا').replace('ۥ','').replace('ۦ','').replace('ٰ','ا')
    t=re.sub('[\u064b-\u065f\u06d6-\u06ed\u0640]','',t)
    return re.sub('ا+','ا',t.replace('ءا','آ'))
