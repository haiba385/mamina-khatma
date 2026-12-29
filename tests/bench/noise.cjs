process.env.X=1;require('/home/claude/mamina-khatma/public/dhikrtrain.js');const fs=require('fs');const rd=f=>{const b=fs.readFileSync('/home/claude/tts/'+f+'.wav'),i=b.indexOf('data')+8,n=(b.length-i)>>1,x=new Float32Array(n);for(let k=0;k<n;k++)x[k]=b.readInt16LE(i+2*k)/32768;return x};
let sd=7;const R=()=>(sd=(sd*16807)%2147483647)/2147483647,rn=()=>R()+R()+R()+R()-2;const rms=x=>{let s=0,n=0;for(const v of x)if(Math.abs(v)>1e-3){s+=v*v;n++}return Math.sqrt(s/n)};
const sp=rd('w/speech'),ay=rd('pr/ay_1.0');const N={quiet:n=>new Float32Array(n),
 fan:n=>{let y=0,z=0;return Float32Array.from({length:n},(_,i)=>{y=.95*y+rn();z=.99*z+.01*rn();return y*.3*(1+3*z)+.5*Math.sin(i*2*Math.PI*100/16000)+.3*Math.sin(i*2*Math.PI*200/16000)})},
 tv:n=>Float32Array.from({length:n},(_,i)=>sp[i%sp.length]+.6*ay[(i+70000)%ay.length]+.6*sp[(i*1+200000)%sp.length]),
 street:n=>{let y=0,e=1;return Float32Array.from({length:n},(_,i)=>{if(i%4000===0)e=.3+1.4*R();y=.8*y+rn();return y*e})}};
const mix=(x,k,db)=>{if(k==='quiet')return x;const n=N[k](x.length),g=rms(x)/rms(n)*10**(-db/20);return x.map((v,i)=>v+n[i]*g)};
const V=process.argv[2]==='-v';for(const [nk,db] of [['quiet',0],['fan',15],['fan',8],['tv',18],['tv',12],['street',15],['street',8]]){const o=[];for(const s of[0,2]){const a=__DT.learnP(mix(rd(`pr/H_takbir_${s}_L`),nk,db),5),b=__DT.learnP(mix(rd(`pr/H_amin_${s}_L`),nk,db),5),st={};if(a.M)st.K=a.M;if(b.M)st.A=b.M;
 const go=f=>{const r=[],p=new __DT.Spot(st,(k,z)=>r.push(z)),x=mix(rd('pr/'+f),nk,db);for(let i=0;i<x.length;i+=1280)p.push(x.subarray(i,i+1280));return r};const c=(f,e)=>{const r=go(f);return r.filter(z=>z.ok&&z.k===e).length+'/40('+r.length+')'};const v=go('H_ay');
 o.push(`learn ${a.err||'ok'} ${b.err||'ok'} takbir ${st.K?c('H_takbir_near_T','K'):'-'} amin ${st.A?c('H_amin_near_T','A'):'-'} verses K${v.filter(z=>z.ok&&z.k==='K').length} A${v.filter(z=>z.ok&&z.k==='A').length}/${v.length}`)}console.log(nk,db,'|',o.join(' | '))}
