// Piezas comunes de las funciones: almacén privado, validación y respuestas.
// El almacén es Vercel Blob privado. Cada voto o aviso es un archivo propio: dos personas que escriben a la vez nunca se pisan.
// Lo que hay que leer seguido va dentro del nombre del archivo, así una sola consulta (list) lo trae todo y sin caché.
const crypto = require('node:crypto');
const LUGARES = require('./_lugares.json');
const mem = new Map(); // solo pruebas
const test = () => process.env.QP_MEMORIA === '1';
const blob = () => import('@vercel/blob');
const store = {
  async put(path, body = '1', days) {
    if (test()) { mem.set(path, body); return; }
    const { put } = await blob();
    await put(path, body, { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json', ...(days ? { ttlDays: days } : {}) });
  },
  async get(path) {
    if (test()) return mem.has(path) ? mem.get(path) : null;
    const { get } = await blob(), r = await get(path, { access: 'private', useCache: false });
    return r && r.stream ? new Response(r.stream).text() : null;
  },
  async list(prefix, max = 1000) {
    if (test()) return [...mem.keys()].filter((k) => k.startsWith(prefix)).slice(0, max);
    const { list } = await blob(), out = []; let cursor;
    do { const r = await list({ prefix, limit: 1000, cursor }); out.push(...r.blobs.map((b) => b.pathname)); cursor = r.hasMore ? r.cursor : undefined; } while (cursor && out.length < max);
    return out;
  },
  async del(paths) { if (!paths.length) return; if (test()) { paths.forEach((p) => mem.delete(p)); return; } const { del } = await blob(); await del(paths); },
};
const hash = (s) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 20);
const id = (n = 10) => [...crypto.randomBytes(n)].map((b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
const pack = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const unpack = (s) => { try { return JSON.parse(Buffer.from(s, 'base64url').toString()); } catch { return null; } };
/** Texto de una persona: sin etiquetas, saltos ni enlaces. */
const clean = (s, n) => String(s ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f<>{}\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/https?:\/\/\S+|www\.\S+/gi, '').replace(/\s+/g, ' ').trim().slice(0, n);
const isPlace = (x) => typeof x === 'string' && (Object.hasOwn(LUGARES, x) || /^ev:[a-z0-9-]{1,70}:2\d{3}-\d\d-\d\d:\d{1,4}$/.test(x));
/** Freno simple por dirección, en la memoria de cada instancia. Contra abuso serio está el Firewall de Vercel. */
const hits = new Map();
const calm = (req, name, max, secs) => {
  const k = name + (String(req.headers?.['x-forwarded-for'] ?? '').split(',')[0] || 'x'), now = Date.now(), l = (hits.get(k) ?? []).filter((t) => now - t < secs * 1000);
  if (hits.size > 5000) hits.clear();
  l.push(now); hits.set(k, l); return l.length <= max;
};
/** Dirección interna del proyecto: Vercel exige sesión del equipo antes de dejar pasar. Además se pide la galleta que deja esa sesión. */
const INTERNAL = 'que-plan-ulises-munoz-s-projects.vercel.app';
const owner = (req) => String(req.headers.host ?? '') === INTERNAL && /(^|;\s*)_vercel_jwt=[^;]{20,}/.test(String(req.headers.cookie ?? ''));
const body = async (req, max = 20000) => {
  if (req.body !== undefined) { const b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; if (JSON.stringify(b ?? null).length > max) throw new Error('grande'); return b; }
  let s = ''; for await (const c of req) { s += c; if (s.length > max) throw new Error('grande'); } return JSON.parse(s);
};
/** Envuelve una función: JSON, sin caché, errores sin detalles hacia afuera. */
const api = (fn) => async (req, res) => {
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Robots-Tag', 'noindex'); res.setHeader('X-Content-Type-Options', 'nosniff');
  const q = new URL(req.url, 'http://x').searchParams, out = (code, data) => res.status(code).json(data);
  try { return await fn(req, res, q, out); } catch (e) { const bad = e instanceof SyntaxError || e.message === 'grande'; if (!bad) console.error(req.url, String(e)); return out(bad ? 400 : 500, { error: bad ? 'Solicitud no válida' : 'No se pudo completar' }); }
};
module.exports = { store, hash, id, pack, unpack, clean, isPlace, calm, body, api, owner, LUGARES, mem };
