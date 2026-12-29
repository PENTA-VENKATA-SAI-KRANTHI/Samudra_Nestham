// Voice in and out: speech recognition, live microphone level and spoken replies.
const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
const ANDROID = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);

let cloud = null; // our own backend with Sarvam AI voice: { hear(blob), say(text, lang) }
export const setCloud = c => { cloud = c; };
export const hasCloud = () => !!cloud;
// Timing, for checking the speed. Shown in the browser console with npm run dev, or with ?timing in the address. Never logs what was said.
const TIMING = !!import.meta.env?.DEV || (typeof location !== 'undefined' && /[?&]timing\b/.test(location.search)), at = {};
export function mark(k, t = Date.now()) {
  if (!TIMING) return; if (k === 'end') for (const x in at) delete at[x]; at[k] = t;
  if (k === 'sound' && at.end) { console.info(`[timing] speech ended to text ${at.text - at.end} ms, text to reply ${at.reply - at.text} ms, reply to first sound ${at.sound - at.reply} ms, total ${at.sound - at.end} ms`); delete at.end; }
}
const canRecord = () => !!cloud && typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
export const canListen = () => canRecord() || !!SR;

/* ---------- microphone level, for the waves ---------- */
let ac, analyser, stream, buf, fake = 0, wanted = false, denied = '';
export async function openMeter() {
  wanted = true;
  // Android gives the microphone to one user at a time, so there the waves follow the recogniser's own events.
  if ((ANDROID && !canRecord()) || stream || !navigator.mediaDevices?.getUserMedia) return;
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    if (!wanted) return s.getTracks().forEach(t => t.stop());
    stream = s;
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') await ac.resume();
    analyser = ac.createAnalyser(); analyser.fftSize = 512; analyser.smoothingTimeConstant = 0.6;
    buf = new Uint8Array(analyser.fftSize);
    ac.createMediaStreamSource(s).connect(analyser);
  } catch (e) { denied = e.name; /* the waves fall back to recogniser events */ }
}
export function closeMeter() { wanted = false; stream?.getTracks().forEach(t => t.stop()); stream = analyser = null; fake = 0; }
export const bump = v => { fake = Math.max(fake, v); };
export function level() {
  fake *= 0.94;
  if (!analyser) return fake;
  analyser.getByteTimeDomainData(buf);
  let sum = 0; for (const v of buf) sum += ((v - 128) / 128) ** 2;
  return Math.min(1, Math.sqrt(sum / buf.length) * 4.5);
}

// The latest slice of the microphone's sound wave, 0 to 255 around 128, or null when there is no live microphone.
export const samples = () => (analyser ? buf : null);

/* ---------- listening ---------- */
let rec = null;
export function listen({ lang, onStart, onText, onEnd }) {
  rec?.abort();
  const r = new SR(); rec = r;
  let text = '', confidence = 1, error = null;
  r.lang = lang; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
  r.onstart = () => { onStart?.(); openMeter(); };
  r.onspeechstart = () => bump(0.5);
  r.onresult = e => {
    text = [...e.results].map(x => x[0].transcript).join(' ').replace(/\s+/g, ' ').trim();
    const last = e.results[e.results.length - 1]; if (last.isFinal && last[0].confidence) confidence = last[0].confidence;
    bump(0.45 + Math.random() * 0.4); onText(text);
  };
  r.onerror = e => { error = e.error; };
  r.onend = () => { if (rec === r) rec = null; closeMeter(); onEnd({ text, confidence, error }); };
  try { r.start(); } catch { rec = null; onEnd({ text: '', error: 'not-allowed' }); }
}

// Records one question and sends it to the backend. It stops by itself after a short silence, and always before Sarvam's 30-second limit.
let taping = null, cloudDown = 0;
async function record({ onEnd, onWait, instead }) {
  if (Date.now() - cloudDown < 30000 && SR) return instead(); // the backend just failed, so use the browser for a while
  cloud.warm?.(); rec?.abort(); const me = taping = {}; denied = '';
  await openMeter(); if (taping !== me) return;
  if (!stream) { taping = null; return onEnd({ error: denied === 'NotFoundError' ? 'audio-capture' : 'not-allowed' }); }
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t)), parts = [];
  const r = me.r = new MediaRecorder(stream, { ...(type && { mimeType: type }), audioBitsPerSecond: 48000 });
  const t0 = Date.now(); let spoke = 0, last = t0, floor = 1;
  me.timer = setInterval(() => {
    const v = level(), now = Date.now(); if (now - t0 > 150) floor = Math.min(floor * 1.004 + 0.0004, Math.max(v, 0.01)); // the steady noise of an engine or the wind
    if (now - t0 > 250 && v > Math.max(0.09, floor * 2.4)) { spoke++; last = now; }
    if ((spoke > 2 && now - last > 900) || (spoke <= 2 && now - t0 > 8000) || now - t0 > 26000) finishListening();
  }, 60);
  r.ondataavailable = e => e.data.size && parts.push(e.data);
  r.onstop = async () => {
    clearInterval(me.timer); closeMeter(); if (taping !== me) return;
    mark('end', last);
    if (spoke <= 2 && !me.byHand) { taping = null; return onEnd({ error: 'no-speech' }); }
    onWait?.();
    try { const x = await cloud.hear(new Blob(parts, { type: r.mimeType || type || 'audio/webm' })); if (taping !== me) return; taping = null; mark('text'); onEnd(x.lang === 'en' ? { en: x.text } : { te: x.text }); }
    catch { if (taping !== me) return; taping = null; cloudDown = Date.now(); onEnd({ error: 'cloud' }); }
  };
  r.start(250);
}

// Desktop Chrome and Edge can run two recognisers on one microphone track, so Telugu and English are heard at the same time.
// Elsewhere one recogniser runs, in the language given. Results: { te, en, confEn, error }.
let pair = null, single = false;
const DUAL = (() => { const m = typeof navigator !== 'undefined' && /Chrome\/(\d+)/.exec(navigator.userAgent); return !!m && +m[1] >= 135 && !ANDROID; })();
export async function listenAny({ prefer, onText, onEnd, onWait }) {
  if (canRecord()) return record({ onEnd, onWait, instead: () => browserListen({ prefer, onText, onEnd }) });
  return browserListen({ prefer, onText, onEnd });
}
async function browserListen({ prefer, onText, onEnd }) {
  if (!SR) return onEnd({ error: 'network' });
  const one = () => listen({ lang: prefer, onText: t => onText(prefer === 'en-IN' ? { en: t } : { te: t }), onEnd: ({ text, confidence, error }) => onEnd(prefer === 'en-IN' ? { en: text, confEn: confidence, error } : { te: text, error }) });
  if (!DUAL || single) return one();
  rec?.abort(); const me = pair = { rs: [] };
  await openMeter(); if (pair !== me) return;
  const track = stream?.getAudioTracks()[0]; if (!track) { pair = null; return one(); }
  const out = { te: '', en: '', confEn: 1 }, errs = []; let open = 2, timer;
  const end = () => {
    if (pair !== me || --open > 0) { if (pair === me && !timer) timer = setTimeout(() => me.rs.forEach(r => { try { r.stop(); } catch { /* ended */ } }), 900); return; }
    clearTimeout(timer); pair = null;
    if (errs.some(e => e !== 'no-speech')) single = true; // this browser cannot do both, so use one from now on
    if (!out.te && !out.en && errs.length === 2 && single && !errs.includes('not-allowed')) return one();
    closeMeter(); onEnd({ ...out, error: errs[0] });
  };
  for (const [k, lang] of [['te', 'te-IN'], ['en', 'en-IN']]) {
    const r = new SR(); me.rs.push(r); let bad = false;
    r.lang = lang; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    r.onresult = e => { out[k] = [...e.results].map(x => x[0].transcript).join(' ').replace(/\s+/g, ' ').trim(); const z = e.results[e.results.length - 1]; if (k === 'en' && z.isFinal && z[0].confidence) out.confEn = z[0].confidence; if (pair === me) onText({ ...out }); };
    r.onerror = e => { errs.push(e.error); }; r.onend = () => { if (!bad) { bad = true; end(); } };
    try { r.start(track); } catch { errs.push('start'); bad = true; end(); }
  }
}
export const finishListening = () => { if (taping) { taping.byHand = true; if (taping.r?.state === 'recording') taping.r.stop(); } else if (pair) pair.rs.forEach(r => { try { r.stop(); } catch { /* ended */ } }); else rec?.stop(); };
export function cancelListening() {
  const r = rec, d = pair, t = taping; rec = pair = taping = null;
  if (t) { clearInterval(t.timer); try { if (t.r?.state === 'recording') t.r.stop(); } catch { /* ended */ } }
  for (const x of [r, ...(d?.rs || [])]) if (x) { x.onend = x.onresult = x.onerror = x.onstart = null; try { x.abort(); } catch { /* ended */ } }
  closeMeter();
}

/* ---------- speaking ---------- */
let hosted = null, job = 0;
export const setHostedVoice = t => { hosted = t; };
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
synth?.getVoices(); // starts loading the list
const voiceFor = code => {
  const v = (synth?.getVoices() || []).filter(x => x.lang.replace('_', '-').toLowerCase().startsWith(code));
  return v.find(x => /natural|online/i.test(x.name)) || v.find(x => /-in/i.test(x.lang)) || v[0];
};
// Browsers cut long sentences short, so replies are read a sentence at a time.
const sentences = t => t.replace(/₹\s?(\d+) (లక్షల|lakh)/g, (_, n, u) => (u === 'lakh' ? `${n} lakh rupees` : `${n} లక్షల రూపాయల`)).replace(/₹\s?([\d,]+)/g, (_, n) => `${n.replace(/,/g, '')} ${/[\u0C00-\u0C7F]/.test(t) ? 'రూపాయలు' : 'rupees'}`).match(/[^.!?।]+(?:\.\d+[^.!?।]*)*[.!?।]*\s*/g) || [t];

function utter(text, voice, code) {
  return new Promise(done => {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = voice?.lang || code; u.rate = 0.95;
    const t = setTimeout(done, 5000 + text.length * 180);
    u.onboundary = () => bump(0.8);
    u.onend = u.onerror = () => { clearTimeout(t); done(); };
    synth.speak(u);
  });
}

// Sarvam voice from the backend, one part of the reply at a time: the first sentence starts playing while the next is being made.
// Finished parts are kept for the visit, so hearing one again costs nothing.
const kept = new Map(), loading = new Map(); let playing = null;
export function parts(text) {
  const out = [];
  for (const x of sentences(text)) { const t = x.trim(); if (!/[\p{L}\p{N}]/u.test(t)) continue; if (out.length && (out[out.length - 1].length < 22 || t.length < 10)) out[out.length - 1] += ' ' + t; else out.push(t); }
  return out;
}
function getPart(text, lang) {
  const key = lang + text; if (kept.has(key)) return kept.get(key);
  const c = new AbortController(), p = cloud.say(text, lang, c.signal);
  if (kept.size > 120) kept.delete(kept.keys().next().value);
  kept.set(key, p); loading.set(key, c);
  p.then(() => { if (loading.get(key) === c) loading.delete(key); }, () => { if (loading.get(key) === c) { loading.delete(key); kept.delete(key); } });
  return p;
}
const dropLoading = () => { for (const [k, c] of loading) { kept.delete(k); c.abort(); } loading.clear(); };
async function sayCloud(text, lang, id) {
  const all = parts(text); let i = 0;
  const get = n => { const p = n < all.length ? getPart(all[n], lang) : null; p?.catch(() => {}); return p; };
  try {
    get(0); get(1);
    for (; i < all.length; i++) {
      const bytes = await get(i); if (id !== job) return 'stopped';
      wake(); if (ac.state === 'suspended') await Promise.race([ac.resume(), new Promise(d => setTimeout(d, 400))]);
      if (ac.state !== 'running') throw new Error('sound is blocked');
      const sound = await ac.decodeAudioData(bytes.slice(0)); if (id !== job) return 'stopped';
      get(i + 1); get(i + 2);
      if (!i) mark('sound');
      await new Promise(done => { const n = playing = ac.createBufferSource(); n.buffer = sound; n.connect(ac.destination); const t = setInterval(() => bump(0.35 + Math.random() * 0.4), 120); n.onended = () => { clearInterval(t); if (playing === n) playing = null; done(); }; n.start(); });
      if (id !== job) return 'stopped';
    }
    return 'ok';
  } catch (e) { e.rest = all.slice(i).join(' '); throw e; } // only the unsaid part goes to the browser's own voice
}
// Phones allow sound only after a touch, so the sound system is opened on the first one.
export function wake() { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => {}); }

// Tinglish replies are spoken from their Telugu wording, because a Telugu voice says them naturally.
export async function speak({ lang, text, te }) {
  const id = ++job; synth?.cancel(); dropLoading();
  const telugu = lang === 'te' || (lang === 'tl' && te);
  if (cloud && Date.now() - cloudDown > 30000) { try { return await sayCloud(telugu ? te || text : text, telugu ? 'te' : 'en', id); } catch (e) { if (id !== job) return 'stopped'; cloudDown = Date.now(); if (e.rest) { if (telugu) te = e.rest; else text = e.rest; if (lang !== 'tl') text = e.rest; } } }
  const native = telugu ? voiceFor('te') : voiceFor('en-in') || voiceFor('en');
  if (native) { for (const s of sentences(telugu ? te || text : text)) { if (id !== job) return 'stopped'; if (s.trim()) await utter(s.trim(), native); } return 'ok'; }
  if (hosted) { try { await hosted.speak(telugu ? te || text : text, { language: telugu ? 'te' : 'en' }); return 'ok'; } catch { if (id !== job) return 'stopped'; } }
  if (lang === 'tl') { const v = voiceFor('en'); if (v) { for (const s of sentences(text)) { if (id !== job) return 'stopped'; await utter(s, v); } return 'ok'; } }
  return 'novoice';
}
export function hush() { job++; dropLoading(); try { playing?.stop(); } catch { /* already quiet */ } synth?.cancel(); try { hosted?.stop(); } catch { /* already quiet */ } }
