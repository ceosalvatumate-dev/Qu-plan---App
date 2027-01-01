// Pronóstico de la ciudad con MET Norway (CC BY 4.0, sin llave). Se pide como mucho una vez por hora para todas las personas.
const { api } = require('./_lib.js');
const local = (iso) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso)).map((x) => [x.type, x.value])); return [`${p.year}-${p.month}-${p.day}`, Number(p.hour)]; };
/** Por día, de 9 a 21 h: máxima, mínima y lluvia esperada en milímetros. */
function days(series) {
  const out = {};
  for (const s of series) {
    const [d, h] = local(s.time); if (h < 8 || h > 21) continue;
    const t = s.data.instant.details.air_temperature, n = s.data.next_1_hours ?? s.data.next_6_hours, r = n?.details?.precipitation_amount ?? 0, o = (out[d] ??= { max: -99, min: 99, rain: 0 });
    o.max = Math.max(o.max, Math.round(t), s.data.next_1_hours ? -99 : Math.round(n?.details?.air_temperature_max ?? -99)); o.min = Math.min(o.min, Math.round(t)); o.rain = Math.round((o.rain + r) * 10) / 10;
  }
  return out;
}
module.exports = api(async (req, res, q, out) => {
  const r = await fetch('https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=19.42&lon=-99.15', { headers: { 'User-Agent': 'QuePlan/0.8 https://queplan-app.vercel.app' } });
  if (!r.ok) throw new Error('clima ' + r.status);
  const d = days((await r.json()).properties.timeseries);
  res.setHeader('Cache-Control', 'public, max-age=600, s-maxage=3600, stale-while-revalidate=21600'); return out(200, { days: d, by: 'MET Norway' });
});
module.exports.days = days;
