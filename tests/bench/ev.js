for(const a of process.argv.slice(4)){const[k,v]=a.split('=');globalThis[k]=+v};require('./dt.js'); const fs=require('fs');
const rd=f=>{const b=fs.readFileSync(f),n=(b.length-44)>>1,x=new Float32Array(n);for(let i=0;i<n;i++)x[i]=b.readInt16LE(44+2*i)/32768;return x};
const cnt=(M,x)=>{const c=new __DT.Counter(M);let n=0;for(let i=0;i<x.length;i+=1280)n+=c.push(x.subarray(i,i+1280));return n+(c.best&&c.best.d<Math.max(M.th,c.th||0)?1:0)};
let S={},sp=rd('w/speech.wav'),only=process.argv[2]; let t0=Date.now(),fail=0;
for(const f of fs.readdirSync('w').filter(f=>/_L\.wav$/.test(f)&&(!only||f.includes(only)))){const nm=f.slice(0,-6),[k,s,g,snr]=nm.split('_'),r=__DT.learn(rd('w/'+f),5);let o;
 if(r.err){o='ERR '+r.err;fail++}else{const M=r.M,n=cnt(M,rd('w/'+nm+'_T.wav')),x=g==='g'&&snr==='25'&&s==='1.5',others=x?['subhan','hamd','akbar','tahlil','istighfar','bihamdih'].filter(z=>z!==k).map(z=>z+cnt(M,rd('w/'+z+'_1.5_g_25_T.wav'))).join(' '):'';o=n+'/33 th'+M.th.toFixed(1)+' ['+M.lo.toFixed(1)+'-'+M.hi.toFixed(1)+'] sp'+cnt(M,sp)+' '+others;const kk=s+g+snr;(S[kk]=S[kk]||[]).push(Math.abs(n-33))}
 if(process.argv[3]||only)console.log(nm,o)}
console.log('fail',fail,Object.entries(S).map(([k,v])=>k+': err '+(v.reduce((a,b)=>a+b)/v.length).toFixed(1)+' max '+Math.max(...v)).join('\n'),(Date.now()-t0)/1000+'s');
