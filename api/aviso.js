// «Esto ya cambió»: avisos anónimos sobre un lugar. GET devuelve cuentas de los últimos 45 días, sin nombres ni direcciones.
const { store, hash, id, calm, body, api, LUGARES } = require('./_lib.js');
const KINDS = ['cerro', 'horario', 'precio', 'otro', 'igual'];
module.exports = api(async (req, res, q, out) => {
  if (req.method === 'GET') {
    const sum = {}; for (const f of await store.list('a/', 5000)) { const [, place, , kind] = f.split('/'); if (!Object.hasOwn(LUGARES, place) || !KINDS.includes(kind)) continue; (sum[place] ??= {})[kind] = (sum[place][kind] ?? 0) + 1; }
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=900, stale-while-revalidate=3600'); return out(200, sum);
  }
  if (req.method !== 'POST') return out(405, { error: 'No permitido' });
  const b = await body(req, 400); if (!Object.hasOwn(LUGARES, String(b.place)) || !KINDS.includes(b.kind)) return out(400, { error: 'Faltan datos' });
  if (!calm(req, 'aviso', 10, 3600)) return out(429, { error: 'Espera un momento' });
  // Una persona cuenta una vez por lugar y tema.
  const who = /^[a-z0-9]{16,40}$/.test(String(req.headers['x-quien'] ?? '')) ? hash(req.headers['x-quien'] + b.place) : id(12);
  await store.put(`a/${b.place}/${who}/${b.kind}`, '1', 45); return out(201, { ok: true });
});
