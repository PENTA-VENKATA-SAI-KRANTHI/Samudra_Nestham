// Matches a family's record and answers against the published rules.
// Status: 'ok' met, 'no' not met, 'ask' only an official can confirm.
import { SCHEMES } from './data.js';

const T = (te, en, tl) => ({ te, en, tl: tl || en });

export function evaluate(p, scheme, a = {}, goal = 'check') {
  const checks = [], issues = [], add = (key, status, t) => checks.push({ key, status, t });
  const have = { ...p.docs };
  const boat = a.boat && a.boat !== 'unsure' ? a.boat : p.boat;

  if (scheme === 'ban') {
    add('age', p.age >= 21 && p.age <= 60 ? 'ok' : 'no', T(`వయసు ${p.age} (21 నుంచి 60 మధ్య)`, `Age ${p.age} (between 21 and 60)`, `Age ${p.age} (21 nunchi 60 madhya)`));
    add('fisher', p.fisherId ? 'ok' : 'no', T('మత్స్యశాఖలో నమోదు', 'Registered with the Fisheries Department', 'Fisheries Department lo registered'));
  }
  if (scheme === 'insurance') {
    add('age', p.age >= 18 && p.age <= 70 ? 'ok' : 'no', T(`వయసు ${p.age} (18 నుంచి 70 మధ్య)`, `Age ${p.age} (between 18 and 70)`, `Age ${p.age} (18 nunchi 70 madhya)`));
    add('active', a.active === 'no' ? 'no' : a.active === 'unsure' ? 'ask' : 'ok', T('చేపల వేట లేదా అనుబంధ పనిలో ఉన్నారు', 'Works in fishing or fish-related work', 'Fishing leda related panilo unnaru'));
    add('fisher', p.fisherId ? 'ok' : 'no', T('మత్స్యశాఖ గుర్తింపు', 'Identified by the Fisheries Department', 'Fisheries Department gurtimpu undi'));
    if (a.accident === 'yes') issues.push('claim');
    else if (p.cover === 'due') issues.push('renew');
  }
  if (scheme === 'gear' || scheme === 'kcc') add('fisher', p.fisherId ? 'ok' : 'no', T('మత్స్యశాఖలో నమోదు', 'Registered with the Fisheries Department', 'Fisheries Department lo registered'));
  if (scheme === 'ban' || scheme === 'diesel') {
    if (boat === 'none') { add('boat', scheme === 'diesel' ? 'no' : 'ask', scheme === 'diesel' ? T('మోటారు ఉన్న పడవకే డీజిల్ సబ్సిడీ', 'Diesel subsidy is for boats with a motor', 'Motor unna boat ke diesel subsidy') : T('మోటారు లేని పడవలకు నిషేధం వర్తించదు, భృతి అధికారి చెప్పాలి', 'Boats without a motor are exempt from the ban, so an official must confirm the aid', 'Motor leni boats ki ban ledu, aid gurinchi officer cheppali')); issues.push('clarify'); }
    else if (scheme === 'ban' && boat === 'mech' && a.owner !== 'no') { add('boat', a.owner === 'yes' ? 'no' : 'ask', T('మెకనైజ్డ్ బోటు యజమానులకు ఈ భృతి లేదు', 'Owners of mechanised boats are left out of this aid', 'Mechanised boat owners ki ee aid ledu')); issues.push('clarify'); }
    else add('boat', 'ok', T('మోటారు లేదా మెకనైజ్డ్ పడవ', 'Motor or mechanised boat', 'Motor leda mechanised boat'));
    if (a.boat && a.boat !== 'unsure' && a.boat !== p.boat) issues.push('boatmismatch');
  }
  if (scheme === 'ban') {
    const done = p.kyc && a.ekyc !== 'no';
    add('ekyc', done ? 'ok' : 'no', done ? T('e-KYC పూర్తయింది', 'e-KYC is complete', 'e-KYC complete ayindi') : T('e-KYC పెండింగ్‌లో ఉంది', 'e-KYC is pending', 'e-KYC pending lo undi'));
    if (!done) { issues.push('ekyc'); have.ekyc = 0; }
  }
  if (scheme === 'ban' || scheme === 'kcc') {
    const linked = p.seeded && a.bank !== 'no';
    add('bank', linked ? (a.bank === 'unsure' && !p.seeded ? 'ask' : 'ok') : 'no', linked ? T('బ్యాంకు ఖాతా ఆధార్‌తో జతైంది', 'Bank account is linked to Aadhaar', 'Bank account Aadhaar tho link ayindi') : T('బ్యాంకు ఖాతా ఆధార్‌తో జత కాలేదు', 'Bank account is not linked to Aadhaar', 'Bank account Aadhaar tho link avvaledu'));
    if (!linked) issues.push('bank');
  }
  if (scheme === 'diesel' || scheme === 'gear') {
    if (a.regcopy === 'yes') have.boatreg = 1;
    if (a.regcopy === 'no') have.boatreg = 0;
    add('regcopy', have.boatreg ? (p.regCopy ? 'ok' : 'ask') : 'no', have.boatreg ? (p.regCopy ? T('పడవ రిజిస్ట్రేషన్ కాపీ రికార్డులో ఉంది', 'Boat registration copy is on record', 'Boat registration copy record lo undi') : T('మీ దగ్గర కొత్త కాపీ ఉంది, ఆఫీసులో ఇవ్వాలి', 'You have the new copy, the office still needs it', 'Mee daggara kotha copy undi, office lo ivvali')) : T('తాజా పడవ రిజిస్ట్రేషన్ కాపీ లేదు', 'Updated boat registration copy is missing', 'Updated boat registration copy ledu'));
    if (scheme === 'diesel') add('licence', have.licence ? 'ok' : 'no', have.licence ? T('వేట లైసెన్స్ రికార్డులో ఉంది', 'Fishing licence is on record', 'Fishing licence record lo undi') : T('వేట లైసెన్స్ లేదు', 'Fishing licence is missing', 'Fishing licence ledu'));
    if (!p.regCopy || a.regcopy === 'no') issues.push('regcopy');
  }
  const gap = SCHEMES[scheme].docs.filter(d => !have[d] && !(d === 'ekyc' && issues.includes('ekyc')) && !(d === 'boatreg' && issues.includes('regcopy')));
  if (gap.length && !(scheme === 'ban' && p.banAid === 'paid')) issues.push('papers');
  if (goal === 'missing' && scheme === 'ban' && p.banAid === 'paid' && !issues.length) issues.push('trace');
  if (goal === 'missing' && scheme !== 'ban' && !issues.length) issues.push('trace');
  if (!issues.length) issues.push(scheme === 'ban' && p.banAid === 'paid' ? 'paid' : 'apply');

  const docs = SCHEMES[scheme].docs.map(id => ({ id, have: !!have[id] }));
  const st = checks.map(c => c.status);
  const fixable = issues.some(i => ['ekyc', 'bank', 'regcopy', 'papers'].includes(i));
  const blocked = issues.includes('clarify') || (st.includes('no') && !fixable);
  const verdict = blocked ? 'unsure' : fixable || st.includes('ask') ? 'fix' : 'ok';
  return { scheme, goal, checks, issues, docs, verdict, boat, said: { ekyc: a.ekyc, bank: a.bank } };
}

export const ISSUE = {
  papers: T('కొన్ని పత్రాలు లేవు', 'Some papers are missing', 'Konni papers levu'),
  ekyc: T('e-KYC పెండింగ్‌లో ఉంది', 'e-KYC is pending', 'e-KYC pending lo undi'),
  bank: T('బ్యాంకు ఖాతా ఆధార్‌తో జత కాలేదు', 'Bank account is not linked to Aadhaar', 'Bank account Aadhaar tho link avvaledu'),
  boatmismatch: T('పడవ వివరాలు రికార్డుతో సరిపోలేదు', 'Boat details do not match the record', 'Boat details record tho match avvaledu'),
  regcopy: T('తాజా పడవ రిజిస్ట్రేషన్ కాపీ ఆఫీసులో లేదు', 'The office does not have the updated boat registration copy', 'Updated boat registration copy office lo ledu'),
  trace: T('రికార్డులో లోపం కనబడలేదు, చెల్లింపు ఎక్కడ ఆగిందో ఆఫీసు చెప్పాలి', 'No fault on the record, so the office must trace the payment', 'Record lo tappu kanapadaledu, payment ekkada undo office cheppali'),
  paid: T('రికార్డు ప్రకారం 2026 భృతి మే నెలలో జమైంది', 'The record shows the 2026 aid was paid in May', 'Record prakaram 2026 aid May lo jama ayindi'),
  clarify: T('అర్హత స్పష్టంగా లేదు, అధికారి నిర్ధారించాలి', 'Eligibility is unclear, an official must confirm', 'Arhata clear ga ledu, officer confirm cheyali'),
  claim: T('ప్రమాద క్లెయిమ్ వెంటనే తెలియజేయాలి', 'The accident must be reported quickly for a claim', 'Accident claim ventane report cheyali'),
  renew: T('బీమా పునరుద్ధరణకు పత్రాలన్నీ సిద్ధం', 'All papers are ready for the insurance renewal', 'Insurance renewal ki anni patralu ready'),
  apply: T('దరఖాస్తుకు పత్రాలన్నీ సిద్ధం', 'All papers are ready to apply', 'Apply cheyadaniki anni patralu ready')
};
