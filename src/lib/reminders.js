import { deadlines, SCHEMES } from './data.js';
const mid = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
export const daysLeft = d => Math.round((mid(d) - mid(new Date())) / 864e5);
export function allReminders(s, p) {
  const cs = s.cases.filter(c => c.profile === p.id && c.caseId && c.status !== 'resolved').flatMap(c => {
    const n = SCHEMES[c.scheme].short, out = [];
    if (c.status !== 'submitted') out.push({ id: c.id + 'v', lead: 1, date: c.visitBy, t: { te: `${n.te}: ఆఫీసులో పత్రం ఇవ్వండి`, en: `${n.en}: hand in the letter`, tl: `${n.tl}: office lo letter ivvandi` }, n: { te: `${c.caseId}. సచివాలయం లేదా మత్స్యశాఖ ఆఫీసు`, en: `${c.caseId}. Sachivalayam or fisheries office`, tl: `${c.caseId}. Sachivalayam leda fisheries office` } });
    return [...out, { id: c.id + 'f', lead: 1, date: c.followUp, t: { te: `${n.te}: ఏమైందో అడగండి`, en: `${n.en}: ask for an update`, tl: `${n.tl}: emayindo adagandi` }, n: { te: `${c.caseId}. రసీదు తీసుకెళ్లండి`, en: `${c.caseId}. Take the receipt with you`, tl: `${c.caseId}. Receipt teesukellandi` } }];
  });
  const fixed = deadlines().filter(d => (d.id !== 'kyc' || !p.kyc) && (!['diesel', 'inspect'].includes(d.id) || p.boat !== 'none')).map(d => ({ ...d, lead: 3 }));
  const own = s.own.filter(o => o.profile === p.id).map(o => ({ ...o, own: true, timed: !!o.time, date: new Date(`${o.date}T${o.time || '00:00'}`), t: { te: o.text, en: o.text }, n: null }));
  return [...cs, ...fixed, ...own].map(r => ({ ...r, key: `${p.id}:${r.id}:${r.id === 'diesel' ? mid(r.date).toISOString().slice(0, 7) : mid(r.date).getFullYear()}` })).sort((a, b) => a.date - b.date);
}
export const dueSoon = (s, p) => allReminders(s, p).filter(r => !s.done[r.key] && daysLeft(r.date) <= 3);

// When a reminder should pop up: at its own time, a few days before a deadline, or when a snooze ends. Closing it rests it until tomorrow.
export function ringing(s, p, now = Date.now()) {
  return allReminders(s, p).find(r => {
    if (s.done[r.key]) return false;
    const z = s.snooze?.[r.key]; if (z) return now >= z;
    return now >= (r.own ? +new Date(r.date) : +mid(r.date) - (r.lead || 0) * 864e5);
  });
}
