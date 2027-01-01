// Plan en grupo. POST crea, vota o cierra; GET lee. Caduca solo a los 90 días.
const { store, hash, id, pack, unpack, clean, isPlace, calm, body, api } = require('./_lib.js');
const DAYS = 90, MAX = 40;
const ENUM = { zone: ['centro', 'roma', 'coyoacan', 'reforma', 'polanco', 'delvalle', 'sanangel', 'xochimilco'], transport: ['pie', 'bici', 'publico', 'auto', 'app'], company: ['solo', 'pareja', 'cita', 'amigos', 'familia', 'ninos', 'mascotas', 'trabajo'] };
const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
/** Solo pasan campos conocidos: nada de lo que manda el navegador se guarda tal cual. */
function plan(p) {
  if (!p || typeof p !== 'object' || !Array.isArray(p.stops) || !p.stops.length || p.stops.length > 7) return null;
  const stops = p.stops.map((s) => ({ id: s?.id, alts: Array.isArray(s?.alts) ? s.alts.filter(isPlace).slice(0, 3) : [], ...(s?.fixed ? { fixed: true } : {}), ...(int(s?.mins, 15, 300) ? { mins: s.mins } : {}) }));
  if (!stops.every((s) => isPlace(s.id)) || !/^2\d{3}-\d\d-\d\d$/.test(p.date) || !int(p.start, 0, 1439) || !int(p.people, 1, 40) || Object.entries(ENUM).some(([k, v]) => !v.includes(p[k]))) return null;
  return { title: clean(p.title, 80) || 'Plan en grupo', stops, date: p.date, start: p.start, people: p.people, zone: p.zone, transport: p.transport, company: p.company, budget: int(p.budget, 0, 1e6) ? p.budget : null, budgetMode: p.budgetMode === 'persona' ? 'persona' : 'total', ...(p.foreign === true ? { foreign: true } : {}) };
}
async function read(gid, secret) {
  const raw = await store.get(`g/${gid}/plan.json`); if (!raw) return null;
  const g = JSON.parse(raw), files = await store.list(`g/${gid}/x/`), last = new Map(), mine = secret ? hash(secret) : ''; let closed = null;
  for (const f of files) {
    const [, , , who, ts, data] = f.split('/'), v = unpack(data ?? ''); if (!v) continue;
    if (who === 'cierre') { if (!closed || ts > closed.ts) closed = { ts, v: v.v }; continue; }
    if (!last.has(who) || ts > last.get(who).ts) last.set(who, { ts, ...v });
  }
  return { id: gid, by: g.by, plan: g.plan, host: !!mine && g.host === mine, closed: closed?.v ?? null, votes: [...last].sort((a, b) => a[1].ts.localeCompare(b[1].ts)).map(([w, x]) => ({ name: x.n, going: x.r, picks: x.v, ...(w === mine ? { me: true } : {}) })) };
}
module.exports = api(async (req, res, q, out) => {
  const secret = String(req.headers['x-quien'] ?? ''), okSecret = /^[a-z0-9]{16,40}$/.test(secret);
  if (req.method === 'GET') {
    const gid = q.get('id') ?? ''; if (!/^[a-z0-9]{10}$/.test(gid)) return out(404, { error: 'No existe' });
    if (!calm(req, 'leer', 120, 300)) return out(429, { error: 'Espera un momento' });
    const g = await read(gid, okSecret ? secret : ''); return g ? out(200, g) : out(404, { error: 'No existe' });
  }
  if (req.method !== 'POST' || !okSecret) return out(405, { error: 'No permitido' });
  const b = await body(req);
  if (b.do === 'crear') {
    if (!calm(req, 'crear', 12, 3600)) return out(429, { error: 'Espera un momento' });
    const p = plan(b.plan), by = clean(b.name, 24); if (!p || !by) return out(400, { error: 'Faltan datos' });
    const gid = id(); await store.put(`g/${gid}/plan.json`, JSON.stringify({ by, host: hash(secret), plan: p, at: new Date().toISOString() }), DAYS);
    await store.put(`g/${gid}/x/${hash(secret)}/${Date.now()}/${pack({ n: by, r: 'si', v: p.stops.map((s) => s.id) })}`, '1', DAYS);
    return out(201, { id: gid });
  }
  const gid = String(b.id ?? ''); if (!/^[a-z0-9]{10}$/.test(gid)) return out(404, { error: 'No existe' });
  if (!calm(req, 'votar', 40, 600)) return out(429, { error: 'Espera un momento' });
  const g = await read(gid, secret); if (!g) return out(404, { error: 'No existe' });
  const picks = Array.isArray(b.picks) && b.picks.length === g.plan.stops.length && b.picks.every((x, i) => (g.plan.stops[i].fixed ? x === g.plan.stops[i].id : isPlace(x))) && new Set(b.picks).size === b.picks.length ? b.picks : null;
  if (!picks) return out(400, { error: 'Voto no válido' });
  if (b.do === 'cerrar') { if (!g.host) return out(403, { error: 'Solo quien creó el plan' }); await store.put(`g/${gid}/x/cierre/${Date.now()}/${pack({ v: picks })}`, '1', DAYS); return out(200, await read(gid, secret)); }
  if (b.do !== 'votar') return out(400, { error: 'Acción desconocida' });
  if (g.closed) return out(409, { error: 'La votación ya cerró' });
  const n = clean(b.name, 24), r = ['si', 'quiza', 'no'].includes(b.going) ? b.going : null; if (!n || !r) return out(400, { error: 'Faltan datos' });
  if (!g.votes.some((v) => v.me) && g.votes.length >= MAX) return out(409, { error: 'El grupo está lleno' });
  const mine = `g/${gid}/x/${hash(secret)}/`, old = await store.list(mine);
  await store.put(`${mine}${Date.now()}/${pack({ n, r, v: picks })}`, '1', DAYS); await store.del(old);
  return out(200, await read(gid, secret));
});
module.exports.plan = plan;
