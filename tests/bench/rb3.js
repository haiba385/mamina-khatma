require('./dt.js');const fs=require('fs');const rd=f=>{const b=fs.readFileSync(f),i=b.indexOf('data')+8,n=(b.length-i)>>1,x=new Float32Array(n);for(let k=0;k<n;k++)x[k]=b.readInt16LE(i+2*k)/32768;return x};
const K=['subhan','hamd','akbar','tahlil','istighfar','bihamdih','salat','hawqala'],SP=__DT.all(rd('w/speech.wav')),Fz={},FF=f=>Fz[f]=Fz[f]||__DT.all(rd('w/'+f)),L={};
for(const k of K)for(const s of['1.0','1.5','2.0'])L[k+s]=__DT.learn(rd(`w/${k}_${s}_g_45_L.wav`),5).M;
const run=(M,F,o)=>{const l=new __DT.Loop(M,o);let c=0;for(const v of F)c+=l.frame(v);return [c,l]};
{
}
for(const o of [{EST:1.5}]){__DT._k(o);let e=[0,0,0,0],n=[0,0,0,0];const add=(i,c)=>{n[i]++;e[i]+=Math.abs(c-33)};
 for(const l of['1.0','1.5','2.0'])for(const k of K){for(const s of['3.0','3.8','4.6']){add(0,run(L[k+l],FF(`F_${k}_${s}.wav`))[0]);add(1,run(L[k+l],FF(`S_${k}_${s}.wav`))[0])}for(const s of['1.0','1.5','2.0'])for(const g of['c','g']){add(2,run(L[k+l],FF(`${k}_${s}_${g}_25_T.wav`))[0]);add(3,run(L[k+l],FF(`${k}_${s}_${g}_10_T.wav`))[0])}}
 console.log(JSON.stringify(o),'mean err /33: fast',(e[0]/n[0]).toFixed(2),'slur',(e[1]/n[1]).toFixed(2),'25dB',(e[2]/n[2]).toFixed(2),'10dB',(e[3]/n[3]).toFixed(2),' speech',K.map(k=>['1.0','1.5','2.0'].map(l=>run(L[k+l],SP)[0]).join(',')).join(' '))}
