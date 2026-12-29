// Location, nearest Coast Guard station and the distress message.
// Phone numbers: https://indiancoastguard.gov.in/coordinating-agencies (read 29 December 2026).
// Positions are approximate port positions, good enough to pick the nearest station.
export const STATIONS = [
  { id: 'vizag', name: { te: 'విశాఖపట్నం', en: 'Visakhapatnam' }, at: [17.69, 83.29], tel: '+918912745806', show: '0891 2745806' },
  { id: 'kakinada', name: { te: 'కాకినాడ', en: 'Kakinada' }, at: [16.98, 82.28], tel: '+918842342175', show: '0884 2342175' },
  { id: 'nizam', name: { te: 'నిజాంపట్నం', en: 'Nizampatnam' }, at: [15.9, 80.65], tel: '+918648257357', show: '08648 257357' },
  { id: 'krishna', name: { te: 'కృష్ణపట్నం', en: 'Krishnapatnam' }, at: [14.25, 80.12], tel: '+918612377730', show: '0861 2377730' },
  { id: 'chennai', name: { te: 'చెన్నై', en: 'Chennai' }, at: [13.1, 80.3], tel: '+914425395018', show: '044 25395018' }
];
const R = Math.PI / 180;
export function distance([a, b], [c, d]) { const x = Math.sin((c - a) * R / 2) ** 2 + Math.cos(a * R) * Math.cos(c * R) * Math.sin((d - b) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); }
export function bearing([a, b], [c, d]) { return (Math.atan2(Math.sin((d - b) * R) * Math.cos(c * R), Math.cos(a * R) * Math.sin(c * R) - Math.sin(a * R) * Math.cos(c * R) * Math.cos((d - b) * R)) / R + 360) % 360; }
export const compass = b => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(b / 45) % 8];
export const nearest = pos => STATIONS.map(s => ({ ...s, km: distance(pos, s.at), dir: bearing(pos, s.at) })).sort((x, y) => x.km - y.km);
export const dms = ([a, b]) => { const f = (v, p, n) => { const x = Math.abs(v), d = Math.floor(x); return `${d}° ${((x - d) * 60).toFixed(2)}′ ${v >= 0 ? p : n}`; }; return `${f(a, 'N', 'S')}, ${f(b, 'E', 'W')}`; };

// Practice track: a boat working its way out from the family's home port. Invented positions.
export const sampleTrack = home => Array.from({ length: 9 }, (_, i) => ({ at: Date.now() - (8 - i) * 15 * 6e4, pos: [home[0] - 0.012 * i - 0.004 * Math.sin(i), home[1] + 0.021 * i + 0.006 * Math.sin(i * 1.7)], acc: 12, sample: true }));

export function message(p, fix, practice) {
  const [a, b] = fix.pos;
  return `${practice ? 'PRACTICE, NOT REAL. ' : ''}SOS. Fishing boat in distress. ${p.name.en}, ${p.place.en}. Boat ${p.boatNo}. Position ${a.toFixed(5)}, ${b.toFixed(5)} (${dms(fix.pos)}) at ${new Date(fix.at).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })} IST. Map: https://maps.google.com/?q=${a.toFixed(5)},${b.toFixed(5)}`;
}

let watch = null;
export const hasGps = () => typeof navigator !== 'undefined' && !!navigator.geolocation && !window.claude;
export function startGps(onFix, onError) {
  stopGps();
  const o = { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 };
  watch = navigator.geolocation.watchPosition(g => onFix({ at: g.timestamp, pos: [g.coords.latitude, g.coords.longitude], acc: Math.round(g.coords.accuracy), speed: g.coords.speed }), onError, o);
}
export function stopGps() { if (watch != null) navigator.geolocation.clearWatch(watch); watch = null; }

// A relay the Coast Guard or Fisheries Department agrees to receive alerts on. Without it, nothing is sent automatically.
export const RELAY = import.meta.env?.VITE_SOS_ENDPOINT || '';
export async function relay(body) {
  if (!RELAY) return false;
  const r = await fetch(RELAY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
  return r.ok;
}
