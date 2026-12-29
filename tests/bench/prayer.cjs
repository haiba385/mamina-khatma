/* كشف «الله أكبر» و«آمين» بالصوت، وآيات قصيرة بالصوت نفسه. الأصوات من genpr.py : node tests/bench/prayer.cjs <مجلد pr> */
const path=require('path'),fs=require('fs');require(path.join(__dirname,'../../public/dhikrtrain.js'));const W=process.argv[2]||'/home/claude/tts/pr';
const rd=f=>{const b=fs.readFileSync(W+'/'+f+'.wav'),i=b.indexOf('data')+8,n=(b.length-i)>>1,x=new Float32Array(n);for(let k=0;k<n;k++)x[k]=b.readInt16LE(i+2*k)/32768;return x};
const V=process.argv.includes('-v');
for(const tk of['takbir','takbirL'])for(const l of['0.7','1.0','1.4']){const a=__DT.learn(rd(`${tk}_${l}_L`),5),b=__DT.learn(rd(`amin_${l}_L`),5);if(a.err||b.err){console.log(tk,l,'learn',a.err||'ok',b.err||'ok');continue}
 const go=f=>{const r=[];const s=new __DT.Spot({K:a.M,A:b.M},(k,o)=>r.push(o));const x=rd(f);for(let i=0;i<x.length;i+=1280)s.push(x.subarray(i,i+1280));return r};
 const S=new __DT.Spot({K:a.M,A:b.M},()=>0);let h={},wr=0,ds={K:[],A:[]};for(const [k,e] of [[tk,'K'],['amin','A']])for(const sp of['0.6','0.8','1.0','1.3','1.7'])for(const n of['28','14']){const r=go(`${k}_${sp}_${n}_T`);h[e+n]=(h[e+n]||0)+r.filter(o=>o.ok&&o.k===e).length;wr+=r.filter(o=>o.ok&&o.k!==e).length;r.forEach(o=>ds[e].push(o[e]||9))}
 const q=(a,p)=>a.sort((x,y)=>x-y)[Math.floor(a.length*p)].toFixed(2);let fa=[],all=[];for(const sp of['0.7','1.0','1.3'])go('ay_'+sp).forEach(o=>{all.push(o.d);if(o.ok)fa.push(`${o.k}${o.d.toFixed(2)}/${o.s.toFixed(2)}/${o.r.toFixed(2)}`)});
 console.log(tk,l,'self',S.S.map(s=>s.self.toFixed(2)+' n'+Math.round(s.n)).join(' '),'| /60:',JSON.stringify(h),'wrong',wr,'| d50/d90 K',q(ds.K,.5),q(ds.K,.9),'A',q(ds.A,.5),q(ds.A,.9),'| verses false',fa.length+'/183','d5%',q(all,.05),fa.slice(0,8).join(' '))}
