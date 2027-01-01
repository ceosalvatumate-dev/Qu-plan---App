// Respaldo entre teléfonos sin cuenta: el teléfono cifra todo con un código que solo tiene la persona. Aquí llega ilegible.
const { store, calm, body, api } = require('./_lib.js');
module.exports = api(async (req, res, q, out) => {
  const k = String((req.method === 'GET' ? q.get('k') : null) ?? '');
  if (!calm(req, 'respaldo', 60, 600)) return out(429, { error: 'Espera un momento' });
  if (req.method === 'GET') { if (!/^[a-f0-9]{40}$/.test(k)) return out(404, { error: 'No existe' }); const d = await store.get(`r/${k}`); return d ? out(200, { data: d }) : out(404, { error: 'No existe' }); }
  if (req.method !== 'POST') return out(405, { error: 'No permitido' });
  const b = await body(req, 300000);
  if (!/^[a-f0-9]{40}$/.test(String(b.k))) return out(400, { error: 'Faltan datos' });
  if (b.do === 'borrar') { await store.del([`r/${b.k}`]); return out(200, { ok: true }); }
  if (!/^[A-Za-z0-9_-]{20,290000}$/.test(String(b.data))) return out(400, { error: 'Faltan datos' });
  await store.put(`r/${b.k}`, b.data, 365); return out(200, { ok: true });
});
