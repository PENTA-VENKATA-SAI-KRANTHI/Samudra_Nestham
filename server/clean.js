// Keeps only the fields the app uses, at sensible sizes. Phone numbers are never stored.
const str = (v, n = 200) => (typeof v === 'string' ? v.slice(0, n) : '');
const num = v => (Number.isFinite(v) ? v : null);
const three = (o, n = 1500) => { const r = {}; for (const k of ['te', 'en', 'tl']) if (typeof o?.[k] === 'string') r[k] = o[k].slice(0, n); return r; };
const id = v => (typeof v === 'string' && /^[\w-]{1,60}$/.test(v) ? v : null);

// Any other nested data in a case is copied as plain JSON, with names MongoDB would treat as commands dropped.
function plain(v, depth = 0) {
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') return num(v);
  if (typeof v === 'string') return v.slice(0, 5000);
  if (depth > 6) return null;
  if (Array.isArray(v)) return v.slice(0, 60).map(x => plain(x, depth + 1));
  if (typeof v === 'object') return Object.fromEntries(Object.entries(v).slice(0, 60).filter(([k]) => !k.startsWith('$') && !k.includes('.') && !['__proto__', 'constructor', 'phone', 'kinPhone'].includes(k)).map(([k, x]) => [k, plain(x, depth + 1)]));
  return null;
}
export const profile = p => (id(p?.id) ? { id: id(p.id), name: str(p.name, 80), village: str(p.village, 80), district: str(p.district, 40), lang: ['te', 'en', 'tl'].includes(p.lang) ? p.lang : 'te' } : null);
export const query = q => (id(q?.id) ? { id: id(q.id), profile: str(q.profile, 60), text: str(q.text, 500), lang: str(q.lang, 2), at: num(q.at), reply: three(q.reply), waiting: !!q.waiting, unsure: !!q.unsure, ai: str(q.ai, 40) || null, sources: Array.isArray(q.sources) ? plain(q.sources.slice(0, 4)) : null, ref: id(q.ref) } : null);
export const kase = c => (id(c?.id) ? { ...plain(c), id: id(c.id), profile: str(c.profile, 60) } : null);
