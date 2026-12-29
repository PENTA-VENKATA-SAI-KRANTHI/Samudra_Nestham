// MongoDB. Set MONGODB_URI in Vercel. One client is kept and shared between calls.
import { createHash } from 'node:crypto';
import { MongoClient } from 'mongodb';

let ready;
export const hasDb = () => !!process.env.MONGODB_URI;
export function db() {
  if (!ready) {
    const c = new MongoClient(process.env.MONGODB_URI, { maxPoolSize: 5, serverSelectionTimeoutMS: 6000 });
    ready = c.connect().then(async () => {
      const d = c.db(process.env.MONGODB_DB || 'samudra_nestham');
      await Promise.all([d.collection('profiles').createIndex({ owner: 1, id: 1 }, { unique: true }), d.collection('queries').createIndex({ owner: 1, id: 1 }, { unique: true }), d.collection('cases').createIndex({ owner: 1, id: 1 }, { unique: true }), d.collection('usage').createIndex({ at: 1 }, { expireAfterSeconds: 172800 })]);
      return d;
    });
    ready.catch(() => { ready = null; }); // try again on the next call
  }
  return ready;
}
// Each phone holds a long random key. Only its hash is stored, so the database alone cannot open anyone's records.
export const owner = request => { const k = request.headers.get('x-device-key') || ''; return /^[a-f0-9-]{36}$/.test(k) ? createHash('sha256').update(k).digest('hex') : null; };
