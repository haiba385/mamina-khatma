"""Real engine on real audio: runs the app's own /lab/engine.js + the cached Tilawa v6 model in Chrome, records every 320 ms cell (phonemes, position, checker events, compute time).
Cells are then replayed at true speed (virtual clock) into the application by the experiments."""
import subprocess,numpy as np,hashlib
from h import *
S=os.environ.get('AUDIT','/tmp/claude-0/s/785542743540/scratchpad/audit'); CACHE=S+'/cache/'; WORK=HERE+'/../work/rec/'
MIME={'json':'application/json','mjs':'text/javascript','wasm':'application/wasm','onnx':'application/octet-stream','mp3':'audio/mpeg'}
def pcm(rel):
    """rel = 'warsh/002006' (mp3 in the cache) -> float32 mono 16 kHz"""
    f=CACHE+rel+'.mp3'; assert os.path.exists(f),f
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True,check=True).stdout,dtype=np.float32)
def sil(sec): return np.zeros(int(16000*sec),np.float32)
def cat(*xs): return np.concatenate(xs)
def noise(x,snr,seed=1,kind='white'):
    r=np.random.default_rng(seed); n=r.standard_normal(len(x))
    if kind=='pink':
        F=np.fft.rfft(n); F/=np.sqrt(np.maximum(np.arange(len(F)),1)); n=np.fft.irfft(F,len(x)); n/=n.std()
    act=x[np.abs(x)>0.005]; p=np.sqrt(np.mean(act**2)) if len(act) else .05
    return np.clip(x+n*p/10**(snr/20),-1,1).astype(np.float32)
async def route_model(g):
    async def h(r):
        u=r.request.url.split('?')[0]; f=CACHE+'v6/'+u.split('/v6/')[1] if '/v6/' in u else ''
        if f and os.path.exists(f): await r.fulfill(path=f,content_type=MIME.get(f.rsplit('.',1)[-1],'application/octet-stream'),headers={'access-control-allow-origin':'*'})
        else: g.blocked.append(u); await r.abort()
    g.blocked=[]; await g.route('https://tilawa.dev/**',h)
class Rec:
    async def open(self,b):
        c=await b.new_context(service_workers='block'); g=await c.new_page(); self.g=g; await route_model(g); self.buf=b''
        async def pg(r): await r.fulfill(body='<!doctype html><title>rec</title>',content_type='text/html; charset=utf-8')
        async def pc(r): await r.fulfill(body=self.buf,content_type='application/octet-stream')
        await g.route('**/__rec',pg); await g.route('**/__pcm*',pc); await g.goto(BASE+'/__rec'); await g.add_script_tag(url='/lab/engine.js')
        self.load=await g.evaluate("async()=>{var t=performance.now();window.T=await __TILAWA.createTilawa({telemetry:false,recordEvidence:true});return Math.round(performance.now()-t)}")
        return self
    async def rec(self,name,x,force=False):
        f=WORK+name+'.json'; h=hashlib.md5(x.tobytes()).hexdigest()
        if os.path.exists(f) and not force:
            j=json.load(open(f))
            if j['md5']==h: return j
        self.buf=x.astype('<f4').tobytes()
        cells=await self.g.evaluate("""async()=>{var x=new Float32Array(await(await fetch('/__pcm?'+Math.random())).arrayBuffer()),s=T.startFreeRecitation(),ev=[],out=[],n0=0;
          s.subscribe(function(e){if(e.type==='capabilities')return;ev.push(e.type==='position'?{type:e.type,state:e.state,timeMs:e.timeMs,observed:(e.observed||[]).slice(0,6).map(o=>({word:o.word,span:o.span,confidence:o.confidence}))}:{type:e.type,state:e.state,errorClass:e.errorClass,timeMs:e.timeMs,location:e.location})});
          for(var i=0;i<x.length;i+=5120){var t=performance.now();await s.pushAudio(x.subarray(i,i+5120),16000);var ms=performance.now()-t,E=s.evidence(),ph=[],nf=0;for(;n0<E.length;n0++){var q=E[n0];if(q.posteriors)nf=q.posteriors.startFrame+q.posteriors.nFrames;(q.phonemes||[]).forEach(p=>ph.push({p:p.p,start:p.start,end:p.end,conf:p.conf}))}
            out.push({at:(Math.min(i+5120,x.length))/16,end:nf,ph:ph,ev:ev,ms:Math.round(ms)});ev=[]}
          s.dispose();return out}""")
        j={'md5':h,'sec':len(x)/16000,'cells':cells}; json.dump(j,open(f,'w'),ensure_ascii=False); return j
