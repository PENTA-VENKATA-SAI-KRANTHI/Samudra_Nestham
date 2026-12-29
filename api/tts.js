import { hasSarvam, say } from '../server/sarvam.js';
import { failed, guard, reply } from '../server/guard.js';

// Called before it is needed, so the function is already awake.
export const GET = () => new Response(null, { status: 204 });

export async function POST(request) {
  if (!hasSarvam()) return reply({ error: 'not_set' }, 503);
  const no = await guard(request, { paid: true }); if (no) return no;
  const b = await request.json().catch(() => null), text = typeof b?.text === 'string' ? b.text.trim() : '';
  if (!text || text.length > 2400) return reply({ error: 'text' }, 400);
  try { return new Response(await say(text, b.lang === 'en' ? 'en' : 'te'), { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' } }); } catch (e) { return failed('tts', e); }
}
