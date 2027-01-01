// Avisa a Bing y otros buscadores (IndexNow) que hay páginas nuevas. Solo el propietario, y solo con páginas de nuestro mapa del sitio.
// La llave de IndexNow es pública por diseño: está en /30f29fd65021bced3bb45296d383ed5a.txt y solo demuestra que el sitio es nuestro.
const { calm, api, owner } = require('./_lib.js');
const KEY = '30f29fd65021bced3bb45296d383ed5a', HOST = 'queplan-app.vercel.app';
module.exports = api(async (req, res, q, out) => {
  if (!owner(req)) return out(401, { error: 'Entra con tu cuenta de Vercel' });
  if (!calm(req, 'buscadores', 3, 3600)) return out(429, { error: 'Espera un momento' });
  const map = await fetch(`https://${HOST}/sitemap.xml`); if (!map.ok) throw new Error('mapa ' + map.status);
  const urlList = [...(await map.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => u.startsWith(`https://${HOST}/`));
  const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: HOST, key: KEY, urlList }) });
  return out(200, { paginas: urlList.length, respuesta: r.status, detalle: r.ok ? '' : (await r.text()).slice(0, 200) });
});
