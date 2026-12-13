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
self.onmessage = async (e) => {
  const d = e.data;
  try {
    if (d.type === 'load') await load();
    else if (d.type === 'run') {
      if (!asr) self.postMessage({ type: 'stage', t: 'تحميل النموذج في الذاكرة…' });
      await load();
      self.postMessage({ type: 'stage', t: 'التعرّف على الكلمات… (' + Math.round(d.audio.length / 16000) + ' ث)' });
      const t0 = Date.now();
      const out = await asr(d.audio, { language: 'arabic', task: 'transcribe', chunk_length_s: 30, stride_length_s: 5 });
      self.postMessage({ type: 'result', text: out.text || '', ms: Date.now() - t0 });
    }
  } catch (err) { self.postMessage({ type: 'error', msg: String(err && err.message || err) }); }
};
