// Página corta del enlace /g/ID: WhatsApp y redes leen el título y la foto; la persona entra directo a votar.
const { store, LUGARES } = require('./_lib.js');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
module.exports = async (req, res) => {
  const raw = new URL(req.url, 'http://x').searchParams.get('id') ?? '', gid = /^(?:[a-z0-9-]{1,33}-)?([a-z0-9]{10})$/.exec(raw)?.[1] ?? '', ok = !!gid, site = 'https://queplan-app.vercel.app';
  let g = null; try { const raw = ok ? await store.get(`g/${gid}/plan.json`) : null; g = raw ? JSON.parse(raw) : null; } catch (e) { console.error('g', String(e)); }
  const names = g ? g.plan.stops.map((s) => LUGARES[s.id]?.[0]).filter(Boolean) : [], shot = g?.plan.stops.map((s) => s.id).find((x) => LUGARES[x]?.[4]);
  const day = g ? new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(g.plan.date + 'T12:00:00Z')) : '';
  const HELLO = { cumple: 'festeja su cumple y te invita', cita: 'te propone una cita', familia: 'arma salida familiar', festejo: 'quiere celebrar contigo', despedida: 'organiza una despedida' };
  const title = g ? (g.options ? `${g.by} ${HELLO[g.theme] ?? 'te invita'}: escoge entre ${g.options.length} planes` : `${g.by} ${HELLO[g.theme] ?? 'te invita'}: ${g.plan.title}`) : 'Qué plan?', desc = g ? `${g.note ? `«${g.note}» ` : ''}${day[0].toUpperCase()}${day.slice(1)}. ${g.options ? g.options.map((o) => o.title).join(' o ') : names.join(', ')}. Entra, vota y di si vas. No tienes que descargar nada.` : 'Arma tu salida en la Ciudad de México.';
  res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300'); res.setHeader('X-Robots-Tag', 'noindex'); res.setHeader('X-Content-Type-Options', 'nosniff');
  res.status(g ? 200 : 404).send(`<!DOCTYPE html><html lang="es-MX"><head><meta charset="utf-8"><title>${esc(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Qué plan?"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${site}/${shot ?? 'bellasartes'}.jpg"><meta property="og:url" content="${site}/g/${ok ? gid : ''}"><meta name="twitter:card" content="summary_large_image">
<script>location.replace('/#${ok ? `/grupo/${gid}` : '/inicio'}')</script></head><body style="font:18px system-ui;padding:32px;background:#FDF7EF;color:#11142D"><p>${esc(title)}</p><p><a href="/#${ok ? `/grupo/${gid}` : '/inicio'}">Abrir el plan</a></p></body></html>`);
};
