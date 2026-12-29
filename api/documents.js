import { hasSarvam, readDocument } from '../server/sarvam.js';
import { failed, guard, reply } from '../server/guard.js';
import { cleanRead } from '../src/lib/documents.js';

// The real type comes from the first bytes, not from what the page says.
const kind = b => (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? ['image/jpeg', 'jpg'] : b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 ? ['image/png', 'png'] : b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 ? ['application/pdf', 'pdf'] : null);

// Reads one document. The file is passed to Sarvam and dropped: it is never saved or logged here.
export async function POST(request) {
  if (!hasSarvam()) return reply({ error: 'not_set' }, 503);
  if (+request.headers.get('content-length') > 4.2e6) return reply({ error: 'size' }, 413);
  const no = await guard(request, { paid: true }); if (no) return no;
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length < 200 || bytes.length > 4.2e6) return reply({ error: 'size' }, 413);
  const type = kind(bytes); if (!type) return reply({ error: 'type' }, 415);
  try { const r = await readDocument(bytes, ...type); return reply(cleanRead(r.values, r.notes)); } catch (e) { return failed('documents', e); }
}
