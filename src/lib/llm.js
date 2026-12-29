// Optional language model, used only when the rules cannot place a question.
// It never decides eligibility: it can hand back an intent, or a short answer from the facts below.
import { SYSTEM_PROMPT, userPrompt } from './prompt.js';

const env = import.meta.env || {};
let hosted = null, search = false, server = null;
export const setServer = f => { server = f; }; // our own backend, which asks Sarvam's language model
export async function setHosted(s) { hosted = s; try { search = !!(await s.limits()).webSearch; } catch { search = false; } }
export const canSearch = () => !!hosted && search;
export async function searchJson(prompt) {
  const raw = (await hosted(prompt, { webSearch: true, cache: { gcTime: 36e5 } })).text, m = raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1);
  return JSON.parse(m);
}
export const modelName = () => (env.VITE_GEMINI_API_KEY ? 'Gemini' : env.VITE_OPENAI_API_KEY ? 'OpenAI' : server ? 'Sarvam AI' : hosted ? 'Claude' : null);

async function post(url, headers, body, signal) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal });
  if (!r.ok) throw new Error('Model request failed: ' + r.status);
  return r.json();
}

export async function askModel(text, profile, history, signal) {
  const user = userPrompt(text, profile.age, history);
  let raw, sources = [];
  if (env.VITE_GEMINI_API_KEY) {
    const j = await post(`https://generativelanguage.googleapis.com/v1beta/models/${env.VITE_GEMINI_MODEL || 'gemini-flash-latest'}:generateContent`, { 'x-goog-api-key': env.VITE_GEMINI_API_KEY },
      { systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] }, contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: { responseMimeType: 'application/json' } }, signal);
    raw = j.candidates?.[0]?.content?.parts?.map(x => x.text || '').join('');
  } else if (env.VITE_OPENAI_API_KEY) {
    const j = await post('https://api.openai.com/v1/chat/completions', { Authorization: `Bearer ${env.VITE_OPENAI_API_KEY}` },
      { model: env.VITE_OPENAI_MODEL, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: user }] }, signal);
    raw = j.choices?.[0]?.message?.content;
  } else if (server) raw = await server({ text, age: profile.age, history }, signal);
  else if (hosted) { const r = await hosted(`${SYSTEM_PROMPT}\n\n${user}`, { signal, cache: false, ...(search && { webSearch: true }) }); raw = r.text; sources = r.sources || []; }
  else return null;
  const m = String(raw || '').match(/\{[\s\S]*\}/);
  if (!m) return null;
  const j = JSON.parse(m[0]);
  if (!['te', 'en', 'tl'].includes(j.lang)) return null;
  return { lang: j.lang, intent: String(j.intent || 'none'), scheme: ['ban', 'diesel', 'insurance'].includes(j.scheme) ? j.scheme : null, reply: String(j.reply || '').slice(0, 600), sources: sources.filter(x => /^https?:\/\//.test(x.url)).slice(0, 4) };
}
