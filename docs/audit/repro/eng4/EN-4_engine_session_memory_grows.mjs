/* EN-4 (MEDIUM). One engine session keeps every audio frame: memory grows for as long as the recitation lasts.
   run : node --expose-gc EN-4_engine_session_memory_grows.mjs <@tilawa/core package dir> [minutes=90] [silence]
   expected : buffersMB roughly constant. actual : doubles at 22, 44 and 87 min of audio (about 86, 172, 344 MB). REPRODUCED if the last measure (after GC) is over 1.8 times the one at 10 min (constant memory would give about 1); needs at least 40 minutes of audio. */
// Real @tilawa/core 3.0.0 session code (tracker, checker, buffers), stub acoustic model that "recites" the reference from 2:1 on.
// Shows how the memory of ONE session grows with minutes of audio (the app keeps one session open for the whole recitation / prayer).
import fs from 'node:fs'; import path from 'node:path'; import {pathToFileURL} from 'node:url';
const B=[]; const P=process.argv[2], MIN=+process.argv[3]||90, SIL=process.argv[4]==='silence';
const {createEngine,loadReferenceIndex}=await import(pathToFileURL(path.join(P,'dist/index.js'))); const {MODEL_REGISTRY}=await import(pathToFileURL(path.join(P,'dist/registry.js'))); const phrases=JSON.parse(fs.readFileSync(path.join(P,'dist/engine/phrases-v1.json')));
const idx=loadReferenceIndex(JSON.parse(fs.readFileSync(path.join(P,'assets/ref-v6-45.json')))); const t=MODEL_REGISTRY.tiers[0],m=t.manifest,V=m.vocabSize; const toks=[...m.tokens];
if(process.argv[5]) console.log(Object.keys(idx),idx.words[100]);
const st=idx.words.findIndex(w=>w.surah===2&&w.ayah===2); const ph=idx.phonemes??idx.text??idx.stream; const seq=typeof ph==='string'?[...ph]:ph; let pos=idx.words[st].start,fr=0;
const lp=(o,i)=>{o.fill(-12);o[i]=-0.05};
const backend={name:'stub',async run(f){const T=8,o=new Float32Array(T*V);for(let k=0;k<T;k++){const row=o.subarray(k*V,(k+1)*V);let id=0;if(!SIL&&fr%2===0){const c=seq[pos++];id=typeof c==='number'?c:toks.indexOf(c)+1;if(id<0)id=0}lp(row,id);fr++}
 const vad=new Float32Array(16*3).fill(-8);for(let i=0;i<16;i++)vad[i*3+(SIL?0:1)]=-0.01;const out={stream_phonemes:{data:o},vad_probs:{data:vad},prosody_holds:{data:new Float32Array(48)},signal_quality:{data:new Float32Array(16)}};m.outputNames.slice(4).forEach((n,i)=>out[n]={type:m.stateDtypes[i],data:new Float32Array(0),dims:m.stateShapes[i]});return out},async release(){}};
const vm=MODEL_REGISTRY.verifier.manifest;
const e=createEngine({reference:idx,phrases,model:{manifest:m,backend,supported:t.supported,gate:MODEL_REGISTRY.gate,shift10ms:m.shift10ms},recordEvidence:true});
const s=e.startFreeRecitation(); let last=null,ev0=0; s.subscribe(x=>{if(x.type==='position'&&x.state==='locked')last=x.observed[0].word});
const pcm=new Float32Array(5120); for(let i=0;i<pcm.length;i++)pcm[i]=Math.sin(i/9)*.2; const mb=x=>+(x/1048576).toFixed(1); let c0=process.cpuUsage(),mark=0,peak=0;
for(let i=0;i*0.32<MIN*60;i++){await s.pushAudio(pcm,16000);const E=s.evidence();for(;ev0<E.length;ev0++)E[ev0].posteriors=undefined; /* same as qengine.js tick() */
 if(i%30===0)peak=Math.max(peak,process.memoryUsage().arrayBuffers);
 if(i*0.32/60>=mark){global.gc?.();const u=process.memoryUsage(),c=process.cpuUsage(c0);console.log(JSON.stringify({audioMin:mark,heapMB:mb(u.heapUsed),buffersMB:(B.push(mb(u.arrayBuffers)),B[B.length-1]),peakBuffersMB:mb(peak),evidence:E.length,cpuMsPerAudioMin:mark?Math.round((c.user+c.system)/1000/10):0,at:last&&`${last.surah}:${last.ayah}:${last.word}`}));c0=process.cpuUsage();peak=0;mark+=10}}
console.log(B.length>2&&B[B.length-1]>1.8*B[1]?"REPRODUCED":"NOT REPRODUCED"); s.dispose();
