globalThis.TD=+(process.argv[2]||0);require('./dt.js');const fs=require('fs');const rd=f=>{const b=fs.readFileSync(f),i=b.indexOf('data')+8,n=(b.length-i)>>1,x=new Float32Array(n);for(let k=0;k<n;k++)x[k]=b.readInt16LE(i+2*k)/32768;return x};
const cnt=(M,x)=>{const c=new __DT.Counter(M);let n=0;for(let i=0;i<x.length;i+=1280)n+=c.push(x.subarray(i,i+1280));return n};
let fail=0,N=0,bad=[],fp=0;const sp=rd('w/speech.wav');
for(const k of ['subhan','hamd','akbar','tahlil','istighfar','bihamdih','salat','hawqala'])for(const s of ['1.5','2.0'])for(const g of ['c','g'])for(const z of [0,1]){let x=rd(`w/${k}_${s}_${g}_45_L.wav`);const lead=z?new Float32Array(9000):new Float32Array(9000).map(()=>(Math.random()-.5)*2e-4);x=Float32Array.from([...lead,...x.map(v=>v*(z?.3:1)),...lead]);const r=__DT.learn(x,5);N++;if(r.err){fail++;bad.push(k+s+g+z+' '+JSON.stringify(r.q));continue}
 const t=rd(`w/${k}_${s==='1.5'?'2.0':'1.5'}_${g==='c'?'g':'c'}_${z?25:45}_T.wav`),n=cnt(r.M,Float32Array.from([...lead,...t,...lead]));fp+=cnt(r.M,sp)>0;if(Math.abs(n-33)>0)bad.push(k+s+g+z+':'+n)}
console.log('TD',TD,'learn fails',fail+'/'+N,'miscounts',bad.length-fail,'speechFP',fp,bad.join(' '));
