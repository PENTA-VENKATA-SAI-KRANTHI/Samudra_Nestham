// Sea weather. On a normal website it reads Open-Meteo. Inside Claude, where pages cannot fetch other sites,
// it asks Claude to search IMD, INCOIS and news reports. With no data it says so and never calls the sea safe.
import { PLACES } from './places.js';
import { canSearch, searchJson } from './llm.js';

export const FRESH_MS = 3 * 36e5, OLD_MS = 6 * 36e5;
const num = x => (typeof x === 'number' && isFinite(x) ? Math.round(x * 10) / 10 : null);
const isBan = d => { const k = (d.getMonth() + 1) * 100 + d.getDate(); return k >= 415 && k <= 614; };

// IMD's fishermen bulletins warn at winds of 40 to 50 km/h. The wave limits are this app's own cautious choice.
export const LIMITS = { wind: [28, 40], gust: [40, 50], wave: [1.5, 2.5] };
export function verdict(w, now = new Date(), day = 0) {
  if (isBan(now)) return { k: 'ban' };
  const d = w && (day ? w.days?.[day] : w);
  if (!d || (!w.demo && now - w.at > OLD_MS)) return { k: 'unknown', old: !!w };
  const hit = i => Object.keys(LIMITS).filter(k => d[k] != null && d[k] >= LIMITS[k][i]);
  if ((!day && w.warning === 'yes') || hit(1).length) return { k: 'unsafe', why: !day && w.warning === 'yes' ? 'warning' : hit(1)[0] };
  if (hit(0).length) return { k: 'care', why: hit(0)[0] };
  if (d.wind == null || d.wave == null) return { k: 'care', why: 'partial' };
  return { k: 'safe' };
}

export const DEMO = {
  calm: { demo: 1, wind: 16, gust: 24, wave: 0.9, temp: 28, warning: 'no', days: [{ wind: 16, gust: 24, wave: 0.9 }, { wind: 30, gust: 38, wave: 1.6 }, { wind: 22, gust: 30, wave: 1.2 }], sources: [] },
  rough: { demo: 1, wind: 48, gust: 60, wave: 3.1, temp: 26, warning: 'yes', days: [{ wind: 48, gust: 60, wave: 3.1 }, { wind: 42, gust: 55, wave: 2.7 }, { wind: 26, gust: 36, wave: 1.7 }], sources: [] }
};

// Shown inside Claude until a live report arrives, always with the word "Sample".
const mk = (temp, wind, gust, wave) => ({ demo: 1, temp, wind, gust, wave, warning: wind >= 40 ? 'yes' : 'no', days: [{ wind, gust, wave }, { wind: wind - 4, gust: gust - 5, wave: Math.round((wave - 0.2) * 10) / 10 }, { wind: wind + 3, gust: gust + 4, wave: Math.round((wave + 0.1) * 10) / 10 }], sources: [] });
const SAMPLE = { visakhapatnam: mk(28, 17, 25, 0.9), kakinada: mk(27, 31, 38, 1.7), machilipatnam: mk(26, 46, 58, 2.9), bapatla: mk(27, 22, 30, 1.2) };
export const sampleSea = key => SAMPLE[key] || mk(27, 19, 26, 1.1);
export const live = (w, now = Date.now()) => !!w && now - w.at < OLD_MS && (w.wind != null || w.wave != null || w.warning === 'yes');

export const canCheck = () => canSearch() || !window.claude;
export async function checkSea(key) {
  const { at: [lat, lon], en: place } = PLACES[key];
  if (!window.claude) {
    const q = `latitude=${lat}&longitude=${lon}&timezone=Asia%2FKolkata&forecast_days=3`;
    const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
    const [a, m] = await Promise.allSettled([
      get(`https://api.open-meteo.com/v1/forecast?${q}&current=temperature_2m,wind_speed_10m,wind_gusts_10m&daily=wind_speed_10m_max,wind_gusts_10m_max`),
      get(`https://marine-api.open-meteo.com/v1/marine?${q}&current=wave_height&daily=wave_height_max`)]);
    if (a.status === 'rejected' && m.status === 'rejected') throw new Error('offline');
    const A = a.value || {}, M = m.value || {};
    return { at: Date.now(), via: 'model', wind: num(A.current?.wind_speed_10m), gust: num(A.current?.wind_gusts_10m), temp: num(A.current?.temperature_2m), wave: num(M.current?.wave_height), warning: 'unknown',
      days: [0, 1, 2].map(i => ({ wind: num(A.daily?.wind_speed_10m_max?.[i]), gust: num(A.daily?.wind_gusts_10m_max?.[i]), wave: num(M.daily?.wave_height_max?.[i]) })), sources: [{ title: 'Open-Meteo forecast', url: 'https://open-meteo.com/' }] };
  }
  const today = new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', year: 'numeric' });
  const j = await searchJson(`Today is ${today}. Find today's sea conditions for small fishing boats off ${place}, Andhra Pradesh, India.
Search for: the latest IMD (Cyclone Warning Centre Visakhapatnam, Amaravati) fishermen warning, any INCOIS high wave alert, and news from the last 2 days about low pressure, cyclones or fishermen being told not to go to sea.
Rules: report only what a source says for this coast and these dates. Use null for any number you did not find. Do not estimate. "warning" is "yes" only if a current warning covers this coast, "no" only if a current source says there is none, otherwise "unknown".
Reply with only JSON: {"windKmh":number|null,"gustKmh":number|null,"waveM":number|null,"tempC":number|null,"warning":"yes|no|unknown","days":[{"windKmh":null,"gustKmh":null,"waveM":null},{"tomorrow":"same keys"},{"day after":"same keys"}],"summary":{"en":"one or two plain sentences","te":"same in Telugu script","tl":"same in Telugu written in English letters"},"sources":[{"title":"","url":"https://..."}]}`);
  const f = d => ({ wind: num(d?.windKmh), gust: num(d?.gustKmh), wave: num(d?.waveM) }), str = x => String(x || '').slice(0, 400);
  return { at: Date.now(), via: 'search', ...f(j), temp: num(j.tempC), warning: ['yes', 'no'].includes(j.warning) ? j.warning : 'unknown', days: [f(j), f(j.days?.[1]), f(j.days?.[2])],
    summary: { te: str(j.summary?.te || j.summary?.en), en: str(j.summary?.en), tl: str(j.summary?.tl || j.summary?.en) },
    sources: (Array.isArray(j.sources) ? j.sources : []).filter(s => /^https?:\/\//.test(s?.url)).slice(0, 5).map(s => ({ title: str(s.title) || new URL(s.url).hostname, url: String(s.url) })) };
}
