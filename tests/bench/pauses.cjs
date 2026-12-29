const q=require('/home/claude/mamina-khatma/tests/bench/quiet.cjs');
for(const br of [.006,0])for(const k of q.K){const M=__DT.learn(q.rd(`${k}_1.0_g_45_L.wav`),5).M,x=q.rd(`S_${k}_3.8.wav`),r=q.go(M,x),g=r.l.log;
 // القطع عند حدود المرات
 const pt=[],b=br?q.mk.breath(br).subarray(0,176000):new Float32Array(176000).map(()=>(Math.random()-.5)*1e-3);let p=0;for(const i of [7,15,23,g.length-1]){const e=i===g.length-1?x.length:Math.round((g[i].e+g[i+1].s)/2)*320;pt.push(x.subarray(p,e),b);p=e}
 const z=q.go(M,q.cat(...pt));console.log(br,k,'متصل',r.n,'متقطع',z.n,'path',z.l.said,z.l.log.filter(o=>!o.ok).map(o=>`${(o.s/50).toFixed(1)}s ${o.n}:${o.d.toFixed(2)} vf${o.vf.toFixed(1)} lv${(o.lv-z.l.lvl).toFixed(1)}${o.bad?'B':''}`).slice(0,9).join(' | '))}
