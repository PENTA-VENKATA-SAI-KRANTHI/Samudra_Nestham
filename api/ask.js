import { SYSTEM_PROMPT, userPrompt } from '../src/lib/prompt.js';
import { hasSarvam, think } from '../server/sarvam.js';
import { failed, guard, reply } from '../server/guard.js';

// Open questions the scheme rules cannot place. The instructions are fixed here, so the page can only send the question.
export async function POST(request) {
  if (!hasSarvam()) return reply({ error: 'not_set' }, 503);
  const no = await guard(request, { paid: true }); if (no) return no;
  const b = await request.json().catch(() => null), text = typeof b?.text === 'string' ? b.text.trim().slice(0, 500) : '';
  if (!text) return reply({ error: 'text' }, 400);
  const history = (Array.isArray(b.history) ? b.history : []).slice(-4).map(x => ({ from: x?.from === 'agent' ? 'agent' : 'user', text: String(x?.text || '').slice(0, 400) }));
  try { return reply({ raw: await think(SYSTEM_PROMPT, userPrompt(text, +b.age || 40, history)) }); } catch (e) { return failed('ask', e); }
}
