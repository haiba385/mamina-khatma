/* سكوت وأصوات غرفة قبل الذكر وبعده : يجب ألا يُحسب شيء. node tests/bench/quiet.js <مجلد w> */
const path=require('path');require(path.join(__dirname,'../../public/dhikrtrain.js'));const fs=require('fs'),W=process.argv[2]||'/home/claude/tts/w';
const rd=f=>{const b=fs.readFileSync(W+'/'+f),i=b.indexOf('data')+8,n=(b.length-i)>>1,x=new Float32Array(n);for(let k=0;k<n;k++)x[k]=b.readInt16LE(i+2*k)/32768;return x};
const K=['subhan','hamd','akbar','tahlil','istighfar','bihamdih','salat','hawqala'];let sd=5;const R=()=>(sd=(sd*16807)%2147483647)/2147483647,rn=()=>R()+R()+R()+R()-2;
const S=16000,T=60*S;const mk={
 hush:a=>Float32Array.from({length:T},()=>rn()*a),
 fan:a=>{let y=0;return Float32Array.from({length:T},(_,i)=>{y=.97*y+.03*rn()*6;return a*(y+.3*Math.sin(i*2*Math.PI*120/S))*(1+.3*Math.sin(i*2*Math.PI*.4/S))})},
 breath:a=>{let y=0;return Float32Array.from({length:T},(_,i)=>{const t=i/S%3.4,e=t<1.2?Math.sin(Math.PI*t/1.2):t>1.6&&t<2.9?.7*Math.sin(Math.PI*(t-1.6)/1.3):0;y=.6*y+rn();return a*(e*y+.03*rn())})},
 taps:a=>{const x=Float32Array.from({length:T},()=>rn()*a*.03);let p=0;while(p<T-3000){p+=Math.round(S*(.3+R()*1.6));const f=300+R()*1800;for(let j=0;j<1800&&p+j<T;j++)x[p+j]+=a*Math.exp(-j/260)*(Math.sin(j*2*Math.PI*f/S)+.6*rn())}return x},
 rustle:a=>{let e=0,y=0;return Float32Array.from({length:T},(_,i)=>{if(i%1600===0)e=R()<.45?R():0;y=.3*y+rn();return a*(e*y+.03*rn())})}};
const cat=(...a)=>{const n=a.reduce((s,x)=>s+x.length,0),o=new Float32Array(n);let p=0;a.forEach(x=>{o.set(x,p);p+=x.length});return o};
const go=(M,x,o)=>{const l=new __DT.Loop(M,o),c=[];let n=0;for(let i=0;i<x.length;i+=1280){n+=l.push(x.subarray(i,i+1280));c.push(n)}return {n,c,l}};
module.exports={mk,cat,go,rd,K};
if(require.main===module){const L={};for(const k of K)L[k]=__DT.learn(rd(`${k}_${process.argv[3]||'2.0'}_g_45_L.wav`),5).M;let tot=0;
 for(const [nm,a] of [['hush',.001],['hush',.006],['fan',.01],['fan',.04],['breath',.004],['breath',.02],['taps',.05],['taps',.2],['rustle',.01],['rustle',.05]]){const z=mk[nm](a);const row=K.map(k=>{const d=rd(`F_${k}_3.0.wav`),b=go(L[k],z).n,r=go(L[k],cat(d,z)),at=r.c[Math.floor((d.length+8000)/1280)];tot+=b+r.n-at;return b+'/'+(r.n-at)+'('+at+')'});console.log(nm.padEnd(7),a,row.join('  '))}
 console.log('total false',tot,' [قبل الذكر/بعده(العدد الصحيح 33)]')}
