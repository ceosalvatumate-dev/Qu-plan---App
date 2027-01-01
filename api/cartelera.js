// Conciertos y teatro al momento desde Ticketmaster. Se enciende con TICKETMASTER_API_KEY en Vercel; sin llave responde apagado.
const { api } = require('./_lib.js');
module.exports = api(async (req, res, q, out) => {
  const key = process.env.TICKETMASTER_API_KEY; if (!key) return out(200, { on: false });
  const r = await fetch(`https://app.ticketmaster.com/discovery/v2/events.json?apikey=${encodeURIComponent(key)}&countryCode=MX&latlong=19.42,-99.15&radius=30&unit=km&size=100&sort=date,asc&locale=es-mx,*`);
  if (!r.ok) throw new Error('cartelera ' + r.status);
  const list = ((await r.json())._embedded?.events ?? []).map((e) => ({ id: e.id, title: e.name, date: e.dates?.start?.localDate, time: e.dates?.start?.localTime?.slice(0, 5) ?? null, venue: e._embedded?.venues?.[0]?.name ?? '', kind: e.classifications?.[0]?.segment?.name ?? '', url: e.url })).filter((e) => e.title && e.date && /^https:\/\//.test(e.url ?? ''));
  res.setHeader('Cache-Control', 'public, max-age=600, s-maxage=21600, stale-while-revalidate=86400'); return out(200, { on: true, events: list });
});
