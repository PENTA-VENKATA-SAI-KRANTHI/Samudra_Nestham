// The saved form becomes the profile that the rules, letters and agent use. Aadhaar numbers are never asked for.
import { PROFILES, BOATS } from './data.js';
import { PLACES } from './places.js';

export const BLANK = { id: 'me', name: '', age: '', place: '', village: '', boat: 'motor', boatNo: '', aadhaar: 'linked', ekyc: 'pending', ration: 'yes', banAid: 'held', papers: ['fisher', 'passbook', 'boatreg', 'licence', 'nominee'], kinName: '', kinPhone: '' };
export const PAPERS = ['fisher', 'passbook', 'boatreg', 'licence', 'nominee'];
const KIN = { ramesh: 'Sita', lakshmi: 'Ravi', srinivas: 'Padma' }, WHERE = { ramesh: ['visakhapatnam', 'Pedajalaripeta'], lakshmi: ['kakinada', 'Uppada'], srinivas: ['machilipatnam', 'Gilakaladindi'] };

// A sample record filled into the form. The contact number is the visitor's own, so a test message never reaches a stranger.
export function sampleForm(id, phone = '') {
  const p = PROFILES.find(x => x.id === id);
  return { ...BLANK, id, name: p.name.en, age: String(p.age), place: WHERE[id][0], village: WHERE[id][1], boat: p.boat, boatNo: p.boatNo, aadhaar: 'linked', ekyc: p.kyc ? 'done' : 'pending', banAid: p.banAid, papers: PAPERS.filter(k => p.docs[k]), kinName: KIN[id], kinPhone: phone };
}
// Accepts pasted numbers such as "+91 98765 43210".
export const digits = v => { const d = v.replace(/\D/g, ''); return (d.length > 10 && /^(91|0)/.test(d) ? d.replace(/^(91|0)/, '') : d).slice(0, 10); };
export const validPhone = x => /^[6-9]\d{9}$/.test(x);
export function check(f) {
  const bad = {};
  if (f.name.trim().length < 2) bad.name = 1;
  if (!(+f.age >= 16 && +f.age <= 100)) bad.age = 1;
  if (!PLACES[f.place]) bad.place = 1;
  if (f.boat !== 'none' && f.boatNo.trim().length < 4) bad.boatNo = 1;
  if (f.kinName.trim().length < 2) bad.kinName = 1;
  if (!validPhone(f.kinPhone)) bad.kinPhone = 1;
  return bad;
}
export function toProfile(f) {
  const base = PROFILES.find(x => x.id === f.id), at = PLACES[f.place], name = f.name.trim(), have = k => (f.papers.includes(k) ? 1 : 0), kyc = f.ekyc === 'done';
  return {
    id: f.id, name: base?.name.en === name ? base.name : { te: name, en: name }, place: { te: at.te, en: at.en }, placeKey: f.place, code: at.code, age: +f.age, village: f.village, about: BOATS[f.boat],
    boat: f.boat, boatNo: f.boatNo.trim() || 'not registered', kyc, seeded: f.aadhaar === 'linked', fisherId: !!have('fisher'), regCopy: !!have('boatreg'),
    docs: { aadhaar: f.aadhaar === 'no' ? 0 : 1, ration: f.ration === 'yes' ? 1 : 0, ekyc: kyc ? 1 : 0, ...Object.fromEntries(PAPERS.map(k => [k, have(k)])) },
    banAid: f.banAid, cover: base?.cover || 'none', kin: { name: f.kinName.trim(), phone: f.kinPhone }
  };
}
