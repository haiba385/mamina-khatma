src=open('gen.py').read().split("L=[]")[0].replace("(1.0,1.5,2.0,2.5)","(3.0,3.8,4.6)"); exec(src)
# نسخة «مأكولة» : طبقة وصوت متغيّران وحذف أجزاء من الوسط
def slur(x):
    r=rnd.uniform(.9,1.12); x=ss.resample(x,int(len(x)/r)); n=len(x)
    if rnd.random()<.6: a=int(n*rnd.uniform(.25,.6)); d=int(n*rnd.uniform(.08,.2)); f=min(160,d//2); y=np.concatenate([x[:a],x[a+d:]]); return y
    return x
for k in D:
    for sp in (3.0,3.8,4.6):
        P[k,sp]=P[k,sp]; sf.write(f'w/F_{k}_{sp}.wav',stream(k,sp,33,(0,60),35),16000,subtype='PCM_16')
        P[k,sp]=[slur(x) for x in P[k,sp]]; sf.write(f'w/S_{k}_{sp}.wav',stream(k,sp,33,(0,60),35),16000,subtype='PCM_16')
