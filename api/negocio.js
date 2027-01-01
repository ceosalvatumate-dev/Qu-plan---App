// Contacto de negocios que quieren aparecer. Se guarda privado y solo se lee desde el panel.
const { store, id, clean, calm, body, api } = require('./_lib.js');
module.exports = api(async (req, res, q, out) => {
  if (req.method !== 'POST') return out(405, { error: 'No permitido' });
  const b = await body(req, 4000); if (b.web) return out(201, { ok: true }); // campo trampa para robots
  const r = { negocio: clean(b.negocio, 80), nombre: clean(b.nombre, 60), contacto: clean(b.contacto, 90), zona: clean(b.zona, 60), mensaje: clean(b.mensaje, 800), at: new Date().toISOString() };
  if (!r.negocio || !/@|\d{8}/.test(r.contacto.replace(/[\s()-]/g, '')) || b.acepto !== true) return out(400, { error: 'Faltan datos' });
  if (!calm(req, 'negocio', 5, 3600)) return out(429, { error: 'Espera un momento' });
  await store.put(`b/${r.at.slice(0, 10)}-${id(8)}.json`, JSON.stringify(r), 365); return out(201, { ok: true });
});
