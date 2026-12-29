// Small protections for a public demo: same-site calls only, a per-minute limit and a daily limit on paid voice calls.
import { waitUntil } from '@vercel/functions';
import { db, hasDb } from './db.js';

export const reply = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const hits = new Map();
let used = { day: '', calls: 0 };
export async function guard(request, { paid = false } = {}) {
  const from = request.headers.get('origin'), host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (from && host) { let h; try { h = new URL(from).host; } catch { h = ''; } if (h !== host) return reply({ error: 'other_site' }, 403); }
  const ip = (request.headers.get('x-forwarded-for') || 'local').split(',')[0].trim(), now = Date.now();
  if (hits.size > 5000) hits.clear();
  const mine = (hits.get(ip) || []).filter(t => now - t < 60000); mine.push(now); hits.set(ip, mine);
  if (mine.length > 150) return reply({ error: 'too_many' }, 429);
  if (paid && hasDb()) {
    // The voice does not wait for the database: the last known count decides, and the new count is written alongside.
    const day = new Date(now).toISOString().slice(0, 10);
    if (used.day !== day) used = { day, calls: 0 };
    if (++used.calls > +(process.env.DAILY_VOICE_LIMIT || 4000)) return reply({ error: 'daily_limit' }, 429);
    const count = async () => {
      const u = await (await db()).collection('usage').findOneAndUpdate({ _id: day }, { $inc: { calls: 1 }, $setOnInsert: { at: new Date() } }, { upsert: true, returnDocument: 'after' });
      if (used.day === day) used.calls = Math.max(used.calls, u.calls);
    };
    waitUntil(Promise.race([count(), new Promise((_, no) => setTimeout(() => no(new Error('database too slow to count')), 7000).unref?.())]).catch(e => console.error('usage', e.message))); // voice keeps working if the database is down
  }
  return null;
}
export const failed = (where, e) => { console.error(where, e.message); return reply({ error: 'failed' }, e.status === 429 ? 429 : 502); };
