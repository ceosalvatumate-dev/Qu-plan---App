// Reseñas de Google en vivo para la ficha de un lugar. Vercel Function, sin dependencias.
// - La llave vive solo aquí (variable GOOGLE_MAPS_API_KEY en Vercel): nunca llega al navegador.
// - Solo responde por lugares del catálogo, para que nadie gaste la cuota con otras búsquedas.
// - No guarda ni cachea reseñas: la política de Google solo permite conservar el place_id.
const LUGARES = require('./_lugares.json');
const IDS = new Map();
const KEY = () => process.env.GOOGLE_MAPS_API_KEY || '';
const G = 'https://places.googleapis.com/v1/';
const LANG = { es: 'es-419', en: 'en', fr: 'fr' };

async function placeId(id, key) {
  if (IDS.has(id)) return IDS.get(id);
  const [name, address, latitude, longitude] = LUGARES[id];
  const r = await fetch(G + 'places:searchText', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.id' },
    body: JSON.stringify({ textQuery: `${name}, ${address}, Ciudad de México`, pageSize: 1, locationBias: { circle: { center: { latitude, longitude }, radius: 800 } } }) });
  if (!r.ok) throw new Error('busqueda ' + r.status);
  const found = (await r.json()).places?.[0]?.id ?? null;
  if (found) IDS.set(id, found);
  return found;
}
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  const q = new URL(req.url, 'http://x').searchParams, id = q.get('id') ?? '', key = KEY();
  if (req.method !== 'GET' || !Object.hasOwn(LUGARES, id)) return res.status(404).json({ error: 'Lugar desconocido' });
  if (!key) return res.status(200).json({ on: false });
  try {
    const pid = await placeId(id, key);
    if (!pid) return res.status(200).json({ on: true, reviews: [] });
    const r = await fetch(`${G}places/${pid}?languageCode=${LANG[q.get('l')] ?? 'es-419'}`, { headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'rating,userRatingCount,googleMapsUri,reviews' } });
    if (!r.ok) throw new Error('detalle ' + r.status);
    const d = await r.json();
    return res.status(200).json({ on: true, rating: d.rating ?? null, count: d.userRatingCount ?? 0, url: d.googleMapsUri ?? null,
      reviews: (d.reviews ?? []).map((x) => ({ author: x.authorAttribution?.displayName ?? '', photo: x.authorAttribution?.photoUri ?? null, by: x.authorAttribution?.uri ?? null, stars: x.rating ?? 0, when: x.relativePublishTimeDescription ?? '', text: x.text?.text ?? x.originalText?.text ?? '', url: x.googleMapsUri ?? d.googleMapsUri ?? null })).filter((x) => x.author && x.text) });
  } catch (e) { console.error(String(e)); return res.status(200).json({ on: true, error: true, reviews: [] }); }
};
