import { hasSarvam, hear } from '../server/sarvam.js';
import { failed, guard, reply } from '../server/guard.js';

// Called before it is needed, so the function is already awake.
export const GET = () => new Response(null, { status: 204 });

export async function POST(request) {
  if (!hasSarvam()) return reply({ error: 'not_set' }, 503);
  const type = request.headers.get('content-type') || '';
  if (!type.startsWith('audio/')) return reply({ error: 'audio_only' }, 415);
  const no = await guard(request, { paid: true }); if (no) return no;
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength < 200 || bytes.byteLength > 4e6) return reply({ error: 'size' }, 413);
  try { return reply(await hear(bytes, type)); } catch (e) { return failed('stt', e); }
}
