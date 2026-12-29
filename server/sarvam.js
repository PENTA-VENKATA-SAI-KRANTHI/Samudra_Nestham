// Calls to Sarvam AI. The key stays on the server: set SARVAM_API_KEY in Vercel, never in the page.
import { READ_RULES, READ_SCHEMA } from '../src/lib/documents.js';

const BASE = process.env.SARVAM_BASE_URL || 'https://api.sarvam.ai';
export const hasSarvam = () => !!process.env.SARVAM_API_KEY;

async function call(path, init, ms = 25000) {
  const r = await fetch(BASE + path, { ...init, headers: { 'api-subscription-key': process.env.SARVAM_API_KEY, Authorization: `Bearer ${process.env.SARVAM_API_KEY}`, ...init.headers }, signal: AbortSignal.timeout(ms) });
  if (!r.ok) { const e = new Error(`Sarvam ${path} answered ${r.status}: ${(await r.text()).slice(0, 200)}`); e.status = r.status; throw e; }
  return r.json();
}
const json = body => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

// Speech to text. codemix keeps English words in English letters, which is how the app tells Tinglish apart.
export async function hear(bytes, type) {
  const go = language_code => {
    const f = new FormData(), ext = /mp4|m4a/.test(type) ? 'mp4' : /ogg/.test(type) ? 'ogg' : /wav/.test(type) ? 'wav' : 'webm';
    f.append('file', new Blob([bytes], { type: type.split(';')[0] }), `speech.${ext}`);
    f.append('model', process.env.SARVAM_STT_MODEL || 'saaras:v4'); f.append('mode', 'codemix'); f.append('language_code', language_code);
    return call('/speech-to-text', { method: 'POST', body: f });
  };
  let r = await go('unknown');
  // A short Telugu sentence can be taken for a neighbouring language. This app is for Telugu and English only, so listen again as Telugu.
  if (r.transcript?.trim() && !['te-IN', 'en-IN'].includes(r.language_code)) r = await go('te-IN');
  return { text: (r.transcript || '').trim(), lang: r.language_code === 'en-IN' ? 'en' : 'te' };
}

export async function say(text, lang) {
  const r = await call('/text-to-speech', json({ text, language_code: lang === 'en' ? 'en-IN' : 'te-IN', model: process.env.SARVAM_TTS_MODEL || 'bulbul:v3', speaker: process.env.SARVAM_SPEAKER || 'ishita', output_audio_codec: 'mp3', speech_sample_rate: 24000 }));
  if (!r.audios?.[0]) throw new Error('Sarvam sent no audio');
  return Buffer.from(r.audios[0], 'base64');
}

export async function think(system, user) {
  const r = await call('/v1/chat/completions', json({ model: process.env.SARVAM_CHAT_MODEL || 'sarvam-105b', temperature: 0.2, max_tokens: 700, reasoning_effort: null, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }), 28000);
  return r.choices?.[0]?.message?.content || '';
}

// Reads the few details the app needs from one document. Sarvam works on it as a job, so ask, wait, then collect.
export async function readDocument(bytes, type, ext, ms = 48000) {
  const until = Date.now() + ms, left = () => Math.max(1000, until - Date.now()), f = new FormData();
  f.append('file', new Blob([bytes], { type }), `document.${ext}`);
  f.append('schema', JSON.stringify(READ_SCHEMA)); f.append('instructions', READ_RULES); f.append('mode', 'basic'); f.append('output_format', 'json');
  const { job_id } = await call('/doc-ai/v1/job/extract', { method: 'POST', body: f }, left());
  if (!/^[\w-]+$/.test(job_id || '')) throw new Error('Sarvam sent no job');
  for (let gap = 600; ; gap = Math.min(gap * 1.25, 2000)) {
    await new Promise(r => setTimeout(r, gap));
    if (Date.now() > until - 1500) throw new Error('reading took too long');
    const status = String((await call(`/doc-ai/v1/job/${job_id}/status`, {}, left())).status).toLowerCase();
    if (status === 'failed' || status === 'rejected') throw new Error(`reading ${status}`);
    if (status === 'completed' || status === 'partially_completed') break;
  }
  const r = await call(`/doc-ai/v1/job/${job_id}/results`, {}, left());
  if (!r.result || typeof r.result !== 'object') throw new Error('Sarvam sent no values');
  return { values: r.result, notes: r.annotations || {} };
}
