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
    if (!j.elements.length) throw new Error('empty');
    return j;
  } finally { clearTimeout(t); }
}
/* احتياط أخير : خدمة Nominatim الرسمية لـ OpenStreetMap (بحث «mosque» داخل مربّع حول الموقع)،
   مع وكيل مستخدم معرّف وتخزين النتائج يوما، وفق سياسة الاستعمال */
async function nominatim(lat, lng, r) {
  const d = r / 111000, dl = d / Math.max(0.2, Math.cos(lat * Math.PI / 180));
  const vb = [lng - dl, lat + d, lng + dl, lat - d].map(x => x.toFixed(4)).join(',');
  const u = 'https://nominatim.openstreetmap.org/search?q=mosque&format=jsonv2&limit=40&bounded=1&viewbox=' + vb + '&accept-language=ar';
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 12000);
  try {
    const x = await fetch(u, { headers: { 'User-Agent': 'MAMINA-Khatma/2.20 (+https://mamina-khatma.vercel.app)', 'Referer': 'https://mamina-khatma.vercel.app/' }, signal: ac.signal });
    if (!x.ok) throw new Error('nominatim ' + x.status);
    const a = await x.json(); if (!Array.isArray(a)) throw new Error('nominatim bad'); if (!a.length) throw new Error('empty');
    return { elements: a.map(e => ({ lat: +e.lat, lon: +e.lon, tags: { name: e.name || null } })) };
  } finally { clearTimeout(t); }
}
async function search(lat, lng, r) {
  const body = 'data=' + encodeURIComponent(q(lat, lng, r));
  const errs = [];
  const wrap = (i) => one(SRV[i], body).catch(e => { errs.push(i + ':' + (e && (e.cause && e.cause.code || e.message) || e)); throw e; });
  try { return await Promise.any([wrap(0), wrap(1)]); }
  catch (e) { try { return await wrap(2); } catch (e2) {
    try { return await nominatim(lat, lng, r); } catch (e3) { errs.push('N:' + (e3.cause && e3.cause.code || e3.message)); }
    /* كل المصادر ردّت بقائمة فارغة دون عطل : لا مساجد مسجّلة في هذا النطاق */
    if (errs.length && errs.every(x => /empty/.test(x))) return { elements: [], empty: true };
    console.error('all failed', errs.join(' | ')); const er = new Error('all'); er.detail = errs; throw er; } }
}
export default async function handler(req, res) {
  const lat = Math.round(parseFloat(req.query.lat) * 1e3) / 1e3, lng = Math.round(parseFloat(req.query.lng) * 1e3) / 1e3;
  const r = Math.min(10000, Math.max(500, parseInt(req.query.r, 10) || 2500));
  if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) { res.status(400).json({ error: 'bad position' }); return; }
  try {
    const j = await search(lat, lng, r);
    res.setHeader('Cache-Control', j.elements.length ? 'public, s-maxage=86400, stale-while-revalidate=604800' : 'no-store');
    res.status(200).json({ elements: j.elements.map(e => ({ lat: e.lat || (e.center && e.center.lat), lon: e.lon || (e.center && e.center.lon), name: e.tags && (e.tags['name:ar'] || e.tags.name) || null })) });
  } catch (e) {
    res.status(502).json({ error: 'overpass unavailable', detail: e.detail || [] });
  }
}
