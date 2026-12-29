import { db, hasDb } from '../server/db.js';
import { hasSarvam } from '../server/sarvam.js';
import { reply } from '../server/guard.js';

// Open /api/health in a browser to see whether the keys are set and the database answers.
export async function GET() {
  let database = hasDb() ? 'error' : 'not_set';
  if (hasDb()) try { await (await db()).command({ ping: 1 }); database = 'ok'; } catch (e) { console.error('health', e.message); }
  return reply({ app: 'samudra-nestham', voice: hasSarvam() ? 'key_set' : 'not_set', database });
}
