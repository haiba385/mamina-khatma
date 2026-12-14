/* MAMINA-Khatma v2.20.0 — وسيط المساجد القريبة.
   يستقبل موقعا مقرّبا (3 منازل عشرية) ويستعلم خوادم Overpass العامة من جهة الخادم،
   فلا تمنعه قيود المتصفح (CORS). لا يحفظ شيئا. البيانات © OpenStreetMap contributors (ODbL). */
const SRV = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.private.coffee/api/interpreter'
];
function q(lat, lng, r) {
  return '[out:json][timeout:20];nwr(around:' + r + ',' + lat + ',' + lng + ')["amenity"="place_of_worship"]["religion"="muslim"];out center 60;';
}
export const config = { maxDuration: 30 };
async function one(u, body) {
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 20000);
  try {
    const x = await fetch(u + '?' + body, { headers: { 'User-Agent': 'MAMINA-Khatma/2.20 (+https://mamina-khatma.vercel.app)', 'Accept': 'application/json' }, signal: ac.signal });
    if (!x.ok) throw new Error('status ' + x.status);
    const j = await x.json();
    if (!j || !Array.isArray(j.elements) || (j.remark && /error/i.test(j.remark) && !j.elements.length)) throw new Error('remark');
    return j;
  } finally { clearTimeout(t); }
}
async function search(lat, lng, r) {
  const body = 'data=' + encodeURIComponent(q(lat, lng, r));
  const errs = [];
  const wrap = (i) => one(SRV[i], body).catch(e => { errs.push(i + ':' + (e && (e.cause && e.cause.code || e.message) || e)); throw e; });
  try { return await Promise.any([wrap(0), wrap(1)]); }
  catch (e) { try { return await wrap(2); } catch (e2) { console.error('overpass all failed', errs.join(' | ')); const er = new Error('all'); er.detail = errs; throw er; } }
}
export default async function handler(req, res) {
  const lat = Math.round(parseFloat(req.query.lat) * 1e3) / 1e3, lng = Math.round(parseFloat(req.query.lng) * 1e3) / 1e3;
  const r = Math.min(10000, Math.max(500, parseInt(req.query.r, 10) || 2500));
  if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) { res.status(400).json({ error: 'bad position' }); return; }
  try {
    const j = await search(lat, lng, r);
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    res.status(200).json({ elements: j.elements.map(e => ({ lat: e.lat || (e.center && e.center.lat), lon: e.lon || (e.center && e.center.lon), name: e.tags && (e.tags['name:ar'] || e.tags.name) || null })) });
  } catch (e) {
    res.status(502).json({ error: 'overpass unavailable', detail: e.detail || [] });
  }
}
