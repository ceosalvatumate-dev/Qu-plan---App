// Lectura para el propietario. Se abre con su sesión de Vercel: solo responde en la dirección interna del proyecto,
// que Vercel protege (Deployment Protection) antes de que la petición llegue aquí. PANEL_CLAVE queda como alternativa.
const crypto = require('node:crypto');
const { store, calm, api, owner, LUGARES } = require('./_lib.js');
module.exports = api(async (req, res, q, out) => {
  const want = process.env.PANEL_CLAVE ?? '', got = String(req.headers['x-clave'] ?? ''), h = (s) => crypto.createHash('sha256').update(s).digest();
  if (!calm(req, 'panel', 20, 600)) return out(429, { error: 'Espera un momento' });
  if (!owner(req) && (want.length < 16 || !crypto.timingSafeEqual(h(want), h(got)))) return out(401, { error: 'Entra con tu cuenta de Vercel' });
  const [av, gr, bu] = await Promise.all([store.list('a/', 5000), store.list('g/', 20000), store.list('b/', 200)]);
  const avisos = {}; for (const f of av) { const [, p, , k] = f.split('/'); if (k !== 'igual') (avisos[LUGARES[p]?.[0] ?? p] ??= {})[k] = ((avisos[LUGARES[p]?.[0] ?? p])[k] ?? 0) + 1; }
  const grupos = new Set(gr.filter((f) => f.endsWith('/plan.json')).map((f) => f.split('/')[1])), votos = new Set(gr.filter((f) => f.includes('/x/') && !f.includes('/cierre/')).map((f) => f.split('/').slice(1, 4).join()));
  const negocios = (await Promise.all(bu.sort().reverse().slice(0, 50).map((f) => store.get(f)))).filter(Boolean).map((x) => JSON.parse(x));
  return out(200, { grupos: grupos.size, personas: votos.size, avisos, negocios });
});
