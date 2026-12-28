// Real @tilawa/core 3.0.0 + the real v6 int8 model (from the shared cache) on raw f32 16 kHz files, native onnxruntime.
// usage: node engine_node.mjs jobs.json   jobs=[{pcm,out}]    (needs eng3/work/node/node_modules: onnxruntime-node + @tilawa/core)
import fs from 'node:fs'; import {createRequire} from 'node:module'; import path from 'node:path'; import url from 'node:url';
const HERE=path.dirname(url.fileURLToPath(import.meta.url)), N=HERE+'/../work/node/', S=process.env.AUDIT||'/tmp/claude-0/s/785542743540/scratchpad/audit';
globalThis.fetch=async u=>{u=String(u); const f=S+'/cache/v6/'+u.split('/v6/')[1]; if(!u.includes('/v6/')||!fs.existsSync(f)) return new Response('',{status:404}); return new Response(fs.readFileSync(f));};
const {createTilawa}=await import(N+'node_modules/@tilawa/core/dist/node.js');
const T=await createTilawa({telemetry:false,recordEvidence:true,cacheDir:N+'mcache',threads:1});
const slim=e=>e.type==='position'?{type:e.type,state:e.state,timeMs:e.timeMs,observed:(e.observed||[]).slice(0,6).map(o=>({word:o.word,span:o.span,confidence:o.confidence}))}:{type:e.type,state:e.state,errorClass:e.errorClass,timeMs:e.timeMs,location:e.location};
for(const j of JSON.parse(fs.readFileSync(process.argv[2]))){
  if(j.out&&fs.existsSync(j.out)) continue; const t0=performance.now();
  const b=fs.readFileSync(j.pcm), x=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)); const s=T.startFreeRecitation(); let ev=[],n0=0; const cells=[]; s.subscribe(e=>{if(e.type!=='capabilities')ev.push(slim(e))});
  for(let i=0;i<x.length;i+=5120){ const t=performance.now(); await s.pushAudio(x.subarray(i,i+5120),16000); const ms=performance.now()-t, E=s.evidence(), ph=[]; let nf=0;
    for(;n0<E.length;n0++){const q=E[n0]; if(q.posteriors)nf=q.posteriors.startFrame+q.posteriors.nFrames; for(const p of q.phonemes||[])ph.push({p:p.p,start:p.start,end:p.end,conf:p.conf});}
    cells.push({at:Math.min(i+5120,x.length)/16,end:nf,ph,ev,ms:Math.round(ms)}); ev=[]; }
  s.dispose(); fs.writeFileSync(j.out,JSON.stringify({sec:x.length/16000,cells})); console.log(path.basename(j.out),(x.length/16000).toFixed(1)+'s',Math.round(performance.now()-t0)+'ms');
}
process.exit(0)
