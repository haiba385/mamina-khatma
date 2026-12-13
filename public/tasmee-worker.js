/* MAMINA-Khatma — reconnaissance de la récitation, entièrement sur l'appareil.
   Modèle : iqbalaesthetic/Basira (export ONNX de tarteel-ai/whisper-base-ar-quran, Apache-2.0), révision figée. */
import { pipeline, env } from './vendor/transformers-3.8.1.min.js';
env.allowLocalModels = false;
env.useBrowserCache = true;
try { env.backends.onnx.wasm.numThreads = 1; } catch (e) { }
const MODEL = 'iqbalaesthetic/Basira';
const REV = '314f3d74186e1904b02d653868f6dd6870d5d744';
let asr = null, loading = null;
function load() {
  if (!loading) loading = pipeline('automatic-speech-recognition', MODEL, {
    revision: REV, dtype: 'q8', device: 'wasm',
    progress_callback: (p) => { if (p.status === 'progress') self.postMessage({ type: 'progress', file: p.file, loaded: p.loaded, total: p.total }); }
  }).then((p) => { asr = p; self.postMessage({ type: 'ready' }); return p; })
    .catch((e) => { loading = null; self.postMessage({ type: 'error', msg: String(e && e.message || e) }); throw e; });
  return loading;
}
/* découpe aux silences (fin de verset, souffle) en morceaux de 24 s au plus, pour que Whisper voie chaque partie entière */
function splitAtPauses(x, sr, maxSec) {
  const hop = Math.round(sr * 0.02), n = Math.floor(x.length / hop), e = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * hop; j < (i + 1) * hop; j++) s += x[j] * x[j]; e[i] = Math.sqrt(s / hop); }
  const sorted = Array.from(e).sort((a, b) => a - b), floor = sorted[Math.floor(n * 0.1)] || 0, peak = sorted[Math.floor(n * 0.95)] || 0;
  const thr = floor + (peak - floor) * 0.12, maxF = Math.floor(maxSec / 0.02), minGap = 12; /* 240 ms */
  const cuts = [0]; let start = 0;
  while (n - start > maxF) {
    let best = -1, bestLen = 0, run = 0;
    for (let i = start + Math.floor(maxF * 0.3); i < start + maxF; i++) {
      if (e[i] < thr) { run++; if (run >= minGap && run >= bestLen) { bestLen = run; best = i - Math.floor(run / 2); } } else run = 0;
    }
    if (best < 0) { let m = start + maxF - 1; for (let i = start + Math.floor(maxF * 0.5); i < start + maxF; i++) if (e[i] < e[m]) m = i; best = m; }
    cuts.push(best); start = best;
  }
  cuts.push(n);
  const out = [];
  for (let k = 0; k < cuts.length - 1; k++) { const a = cuts[k] * hop, b = Math.min(x.length, cuts[k + 1] * hop); if (b - a > sr * 0.4) out.push(x.slice(a, b)); }
  return out.length ? out : [x];
}
self.onmessage = async (e) => {
  const d = e.data;
  try {
    if (d.type === 'load') await load();
    else if (d.type === 'run') {
      if (!asr) self.postMessage({ type: 'stage', t: 'تحميل النموذج في الذاكرة…' });
      await load();
      self.postMessage({ type: 'stage', t: 'التعرّف على الكلمات… (' + Math.round(d.audio.length / 16000) + ' ث)' });
      const t0 = Date.now();
      const segs = splitAtPauses(d.audio, 16000, 24);
      const texts = [];
      for (let i = 0; i < segs.length; i++) {
        if (segs.length > 1) self.postMessage({ type: 'stage', t: 'التعرّف على الكلمات… الجزء ' + (i + 1) + ' من ' + segs.length });
        const out = await asr(segs[i]);
        texts.push((out.text || '').trim());
      }
      self.postMessage({ type: 'result', text: texts.join(' '), ms: Date.now() - t0, parts: segs.length });
    }
  } catch (err) { self.postMessage({ type: 'error', msg: String(err && err.message || err) }); }
};
