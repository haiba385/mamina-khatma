// Real @tilawa/core 3.0.0 tracker+checker fed with synthetic phoneme evidence (no acoustic model, no verifier).
import fs from 'node:fs'; import path from 'node:path'; import url from 'node:url';
const S=process.env.AUDIT||'/tmp/claude-0/s/785542743540/scratchpad/audit';
const D=S+'/tilawa/package/dist/';
const {loadReferenceIndex}=await import(D+'engine/index.js'); const {createEngine}=await import(D+'runtime/session.js');
const phrases=JSON.parse(fs.readFileSync(S+'/tilawa/package/assets/phrases-v1.json'));
export const index=loadReferenceIndex(JSON.parse(fs.readFileSync(S+'/tilawa/package/assets/ref-v6-45.json')));
const toks=[...index.tokens]; const TOK=toks.join(''); export const idOf=Object.fromEntries(toks.map((t,i)=>[t,i+1]));
const model={manifest:{schema:3,id:'fake',inventory:index.inventoryId,vocabSize:toks.length+1,tokens:TOK,frameMs:40,sampleRate:16000,chunkFrames:8,stateShapes:[],stateDtypes:[]},supported:[],backend:{name:'fake'}};
export const engine=createEngine({reference:index,phrases,model,recordEvidence:true,requireVerifier:false});
// ph : [{p,d,g}] d = frames of the spike, g = blank frames after. Returns cells of 8 frames with phonemes + position/checker events
export function run(ph,opt={}){
  const CH=opt.chunk||8, s=engine.startFreeRecitation({}); const ev=[]; s.subscribe(e=>{ if(e.type!=='capabilities') ev.push(e); });
  let f=opt.start||4; const P=[]; for(const x of ph){ if(x.p){P.push({p:x.p,start:f,end:f+x.d-1,conf:x.c??.95});} f+=x.d+(x.g||0); }
  const total=f+(opt.tail??50), cells=[]; const lab=new Array(total+CH).fill(0); for(const q of P) for(let i=q.start;i<=q.end;i++) lab[i]=idOf[q.p];
  let pi=0;
  for(let b=0;b<total;b+=CH){
    const phs=[]; while(pi<P.length&&P[pi].end<b+CH) phs.push(P[pi++]);
    const ids=[],probs=[]; for(let i=b;i<b+CH;i++){ const l=lab[i]||0, alt=l?0:1; ids.push(l,alt); probs.push(.94,.03); }
    const e={inventory:index.inventoryId,frameMs:40,phonemes:phs.map(x=>({...x})),posteriors:{k:2,startFrame:b,nFrames:CH,ids,probs},decodedTo:b+CH};
    ev.length=0; s.pushEvidence(e);
    cells.push({end:b+CH,ph:phs,ev:ev.map(slim)});
  }
  return cells;
}
const slim=e=>e.type==='position'?{type:e.type,state:e.state,timeMs:e.timeMs,observed:(e.observed||[]).slice(0,6).map(o=>({word:o.word,span:o.span,confidence:o.confidence}))}:{type:e.type,state:e.state,errorClass:e.errorClass,timeMs:e.timeMs,location:e.location};
export function seq(str,o={}){ const r=[...str].map(p=>({p,d:o.d??1,g:o.g??1})); if(o.pause&&r.length) r[r.length-1].g=o.pause; return r; }
