# ألفاظ أقرب إلى الواقع : مدّ مختلف، ونبرة، وبعد عن الهاتف، وصدى غرفة، ونفَس قبل اللفظ، وخفوت في آخره
src=open('genpr.py').read().split("wr=lambda")[0]; exec(src)
import librosa
def wr(n,x): sf.write(f'pr/{n}.wav',np.clip(x,-1,1),16000,subtype='PCM_16')
def madd(x,f):  # تمديد وسط اللفظ وحده
    n=len(x); a,b=int(n*rnd.uniform(.12,.25)),int(n*rnd.uniform(.55,.8)); return np.concatenate([x[:a],librosa.effects.time_stretch(x[a:b],rate=1/f),x[b:]])
def hard(k,st,lv=1):
    x=tok(k,rnd.uniform(.85,1.15)); x=madd(x,rnd.uniform(*st)); x=librosa.effects.pitch_shift(x,sr=16000,n_steps=rnd.uniform(-2.5,2.5)*lv)
    n=len(x); e=np.ones(n); m=int(n*.6); e[m:]=np.linspace(1,rnd.uniform(.25,.8),n-m); x=x*e*rnd.uniform(.5,1)
    t=rnd.uniform(-.5,.5)*lv; x=ss.lfilter([1,-t],[1],x); 
    if rnd.random()<.5: L=int(16*rnd.uniform(120,350)); br=ss.lfilter([1],[1,-.5],np.random.randn(L))*np.hanning(L)*.03; x=np.concatenate([br,Z(rnd.uniform(0,120)),x])
    return x
def env(items,snr,rt,gap=(800,1800),g=.1):
    o=[Z(1000)]
    for x in items: o+=[x,Z(rnd.uniform(*gap))]
    x=np.concatenate(o+[Z(900)]); L=int(16000*rt); r=np.exp(-np.arange(L)*6.9/L)*np.random.randn(L)*.09; r[0]=1; y=ss.fftconvolve(x,r)[:len(x)]
    p=np.sqrt(np.mean(y[np.abs(y)>2e-3]**2)); w=ss.lfilter([1],[1,-.9],np.random.randn(len(y))); w/=w.std(); return (y+w*p*10**(-snr/20))*g
for k in('takbir','amin'):
    for s in range(4): wr(f'H_{k}_{s}_L',env([hard(k,(1.2,1.8),.4) for _ in range(5)],25,.35,(600,1000)))
    wr(f'H_{k}_near_T',env([hard(k,(1,2.2),.6) for _ in range(40)],25,.35)); wr(f'H_{k}_far_T',env([hard(k,(1,2.2),1) for _ in range(40)],15,.7,g=.03))
wr('H_ay',env([madd(tok('v%d'%i,rnd.uniform(.8,1.1)),rnd.uniform(1,1.6)) for i in range(len(A))]*2,22,.5,(450,1200)))
