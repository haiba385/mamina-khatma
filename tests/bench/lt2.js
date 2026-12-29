require('./dt.js');const fs=require('fs');const rd=f=>{const b=fs.readFileSync('w/'+f),i=b.indexOf('data')+8,n=(b.length-i)>>1,x=new Float32Array(n);for(let k=0;k<n;k++)x[k]=b.readInt16LE(i+2*k)/32768;return x};
const K=['subhan','hamd','akbar','tahlil','istighfar','bihamdih','salat','hawqala'];const Fz={};const FF=f=>Fz[f]=Fz[f]||__DT.all(rd(f));const Ms={};
const ML=(k,l)=>Ms[k+l]=Ms[k+l]||__DT.learn(rd(`${k}_${l}_g_45_L.wav`),5);
const cnt=(M,F,o)=>{const L=new __DT.Loop(M,o);let c=0;for(const v of F)c+=L.frame(v);return c};
for(const o of [{adapt:false},{adapt:true},{adapt:true,g:2.5}]){console.log(JSON.stringify(o));for(const l of ['1.0','1.5','2.0'])for(const t of ['F','S']){console.log(' ',l,t,['3.0','3.8','4.6'].map(s=>K.map(k=>cnt(ML(k,l).M,FF(`${t}_${k}_${s}.wav`),o)).join(' ')).join(' | '))}
 console.log('  other',K.map((k,i)=>cnt(ML(k,'1.5').M,FF(`F_${K[(i+3)%8]}_3.0.wav`),o)).join(' '))}
console.log('refit from slurred 4.6 learnt slow, then tested on slurred 3.8');
console.log(K.map(k=>{const r=__DT.refit(ML(k,'1.0').M,FF(`S_${k}_4.6.wav`),33);return r.n+'@'+r.g+'→'+cnt(r.M,FF(`S_${k}_3.8.wav`),{})}).join('  '));
