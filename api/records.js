import { db, hasDb, owner } from '../server/db.js';
import { kase, profile, query } from '../server/clean.js';
import { failed, guard, reply } from '../server/guard.js';

const KINDS = [['profiles', profile, 5], ['queries', query, 120], ['cases', kase, 60]];
async function open(request) {
  if (!hasDb()) return { no: reply({ error: 'not_set' }, 503) };
  const no = await guard(request); if (no) return { no };
  const me = owner(request); return me ? { me } : { no: reply({ error: 'key' }, 401) };
}
export async function GET(request) {
  const { no, me } = await open(request); if (no) return no;
  try {
    const d = await db(), out = {};
    for (const [k] of KINDS) out[k] = await d.collection(k).find({ owner: me }, { projection: { _id: 0, owner: 0, saved: 0 } }).sort({ saved: -1 }).limit(200).toArray();
    return reply(out);
  } catch (e) { return failed('records', e); }
}
// Saves what changed, and removes what the person deleted.
export async function POST(request) {
  const { no, me } = await open(request); if (no) return no;
  if (+(request.headers.get('content-length') || 0) > 1e6) return reply({ error: 'size' }, 413);
  const b = await request.json().catch(() => null); if (!b) return reply({ error: 'json' }, 400);
  try {
    const d = await db(), now = new Date(), done = {};
    for (const [k, clean, most] of KINDS) {
      const rows = (Array.isArray(b[k]) ? b[k] : []).slice(0, most).map(clean).filter(Boolean), gone = (Array.isArray(b.removed?.[k]) ? b.removed[k] : []).filter(x => typeof x === 'string').slice(0, 200);
      const ops = [...rows.map(r => ({ updateOne: { filter: { owner: me, id: r.id }, update: { $set: { ...r, owner: me, saved: now } }, upsert: true } })), ...(gone.length ? [{ deleteMany: { filter: { owner: me, id: { $in: gone } } } }] : [])];
      if (ops.length) await d.collection(k).bulkWrite(ops, { ordered: false });
      done[k] = rows.length;
    }
    return reply({ saved: done });
  } catch (e) { return failed('records', e); }
}
