// api/mosques.js run locally with mocked fetch (no network). usage: node api_mosques_test.mjs [path to mosques.js]
import { pathToFileURL } from 'node:url'; import { copyFileSync, mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const src = process.argv[2] || '/tmp/claude-0/s/785542743540/scratchpad/audit/src236/api/mosques.js';
const d = mkdtempSync(join(tmpdir(), 'mq-')); copyFileSync(src, join(d, 'm.mjs')); const h = (await import(pathToFileURL(join(d, 'm.mjs')))).default;
let calls = [], mode = 'ok'; console.error = () => {};
globalThis.fetch = async (u, o) => { calls.push(String(u)); if (mode === 'fail') throw new Error('down'); const nom = /nominatim/.test(u);
  const el = mode === 'empty' ? [] : mode === 'evil' ? [{ lat: '1"><img src=x onerror=1>', lon: 2, tags: { name: 'n' } }] : [{ lat: 18.1, lon: -15.9, tags: { name: 'م' } }];
  return { ok: true, status: 200, json: async () => nom ? el : { elements: el } }; };
async function call(query, m = 'ok') { calls = []; mode = m; const r = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } }; try { await h({ query }, r); } catch (e) { r.code = 'THROW ' + e.message; } return [r.code, 'upstream=' + calls.length, r.headers['Cache-Control'] || '-', JSON.stringify(r.body).slice(0, 170), [...new Set(calls.map(u => new URL(u).host))].join(',')]; }
const T = [['normal', { lat: '18.0881', lng: '-15.9861', r: '2500' }], ['no params', {}], ['array', { lat: ['18', '19'], lng: ['-15', '1'], r: ['1', '2'] }], ['injection', { lat: '18);out;node(1', lng: '-15"];(', r: '2500);node(around:1' }], ['url as param', { lat: 'http://evil', lng: '1' }], ['huge r', { lat: '18', lng: '-15', r: '99999999' }], ['neg r', { lat: '18', lng: '-15', r: '-5' }], ['Infinity', { lat: 'Infinity', lng: '1' }], ['lat 91', { lat: '91', lng: '0' }], ['extra param', { lat: '18', lng: '-15', x: 'random123' }], ['sea, empty', { lat: '0', lng: '-30' }, 'empty'], ['all down', { lat: '18', lng: '-15' }, 'fail'], ['upstream returns HTML in lat', { lat: '18', lng: '-15' }, 'evil']];
for (const [n, q, m] of T) console.log(n.padEnd(30), ...(await call(q, m)));
await call({ lat: '18);out;node(1', lng: '-15"];(', r: '2500);node(around:1' }); console.log('query sent:', decodeURIComponent(calls[0]).slice(0, 200));
let n = 0; for (let i = 0; i < 100; i++) { await call({ lat: '18.0001', lng: '-15', x: String(i) }); n += calls.length; } console.log('100 identical requests (differing only by an unused parameter) ->', n, 'upstream calls; no 429, no origin check');
n = 0; for (let i = 0; i < 100; i++) { await call({ lat: '0', lng: '-30' }, 'empty'); n += calls.length; } console.log('100 requests for an empty area (no-store) ->', n, 'upstream calls');
console.log(n >= 300 ? 'REPRODUCED: amplification and cache bypass, no rate limit' : 'NOT REPRODUCED');
