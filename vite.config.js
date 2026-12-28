/* v2.33.0 — تصغير ملفات public بعد البناء (تُنسخ كما هي ولا يصغّرها Vite). المصدر يبقى مقروءا، والأسماء العامة لا تتغير.
   إن تعذّر تصغير ملف نُشر كما هو. */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { transform } from 'esbuild';
export default {
  plugins: [{
    name: 'minify-public', apply: 'build',
    async closeBundle() {
      const dir = 'dist';
      for (const f of readdirSync(dir)) {
        const loader = f.endsWith('.js') ? 'js' : f.endsWith('.css') ? 'css' : null;
        if (!loader || f === 'sw.js') continue; /* sw.js يُقرأ منه رقم الإصدار */
        const p = join(dir, f), src = readFileSync(p, 'utf8');
        try { const r = await transform(src, { loader, minify: true, charset: 'utf8', target: ['es2018', 'safari14'], legalComments: 'none' }); writeFileSync(p, r.code); }
        catch (e) { this.warn('minify ' + f + ': ' + e.message); }
      }
    }
  }]
};
