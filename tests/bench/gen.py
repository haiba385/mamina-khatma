import sherpa_onnx, numpy as np, soundfile as sf, random, os, scipy.signal as ss
D={'subhan':'سُبْحَانَ اللَّهِ','hamd':'الْحَمْدُ لِلَّهِ','akbar':'اللَّهُ أَكْبَرْ','tahlil':'لَا إِلَهَ إِلَّا اللَّهْ','istighfar':'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهْ','bihamdih':'سُبْحَانَ اللَّهِ وَبِحَمْدِهْ','salat':'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدْ','hawqala':'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهْ'}
T=[]
for m in ('medium',):
    d=f'vits-piper-ar_JO-kareem-{m}'
    for ns,nw in ((0.667,0.8),(0.9,1.1),(0.5,1.3)):
        T.append(sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=f'{d}/ar_JO-kareem-{m}.onnx',lexicon='',tokens=f'{d}/tokens.txt',data_dir=f'{d}/espeak-ng-data',noise_scale=ns,noise_scale_w=nw),num_threads=2))))
rnd=random.Random(1); np.random.seed(1); os.makedirs('w',exist_ok=True)
def tok(k,sp):
    a=T[rnd.randrange(3)].generate(D[k],sid=0,speed=sp); x=np.array(a.samples,dtype=np.float32); x=ss.resample_poly(x,16000,a.sample_rate); e=np.abs(x); i=np.where(e>0.02*e.max())[0]; return x[i[0]:i[-1]+1]
P={}
for k in D:
    for sp in (1.0,1.5,2.0,2.5):
        P[k,sp]=[tok(k,sp*rnd.uniform(.88,1.14)) for _ in range(16)]
    print(k,[round(np.mean([len(x) for x in P[k,s]])/16) for s in (1.0,1.5,2.0,2.5)],flush=True)
def stream(k,sp,n,gap,snr,lp=False):
    out=[np.zeros(8000)]; 
    for _ in range(n): out+= [rnd.choice(P[k,sp])*rnd.uniform(.5,1), np.zeros(int(16*rnd.uniform(*gap)))]
    x=np.concatenate(out+[np.zeros(8000)]); 
    r=np.exp(-np.arange(4800)/900.)*np.random.randn(4800)*.06; r[0]=1; x=ss.fftconvolve(x,r)[:len(x)]
    p=np.sqrt(np.mean(x[np.abs(x)>1e-3]**2)); w=np.random.randn(len(x)); w=ss.lfilter([1],[1,-.85],w); w/=w.std(); return (x+w*p*10**(-snr/20))*0.15
L=[]
for k in D:
    for sp in (1.0,1.5,2.0,2.5):
        for gn,gap in (('g',(100,500)),('c',(0,40))):
            for snr in (25,10):
                nm=f'{k}_{sp}_{gn}_{snr}'
                sf.write(f'w/{nm}_L.wav',stream(k,sp,5,gap,snr),16000,subtype='PCM_16'); sf.write(f'w/{nm}_T.wav',stream(k,sp,33,gap,snr),16000,subtype='PCM_16')
# كلام عادي
txt=['ذَهَبَ الْوَلَدُ إِلَى الْمَدْرَسَةِ صَبَاحًا ثُمَّ رَجَعَ إِلَى الْبَيْتِ','مَاذَا تُرِيدُ أَنْ تَأْكُلَ الْيَوْمَ يَا أَحْمَدْ','سَوْفَ نَلْتَقِي غَدًا إِنْ شَاءَ اللَّهُ بَعْدَ صَلَاةِ الْعَصْرِ','الطَّقْسُ حَارٌّ جِدًّا فِي هَذِهِ الْأَيَّامِ وَالرِّيحُ قَوِيَّةٌ','افْتَحِ الْبَابَ مِنْ فَضْلِكَ وَأَغْلِقِ النَّافِذَةَ']
s=[]; 
for r in range(3):
    for t in txt: a=T[r].generate(t,sid=0,speed=1.2); s+= [ss.resample_poly(np.array(a.samples),16000,a.sample_rate)*.12,np.zeros(6000)]
sf.write('w/speech.wav',np.concatenate(s)+np.random.randn(sum(map(len,s)))*.001,16000,subtype='PCM_16')
