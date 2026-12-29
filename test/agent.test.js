import test from 'node:test';
import assert from 'node:assert/strict';
import { detectLang } from '../src/lib/language.js';
import { parseIntent, parseYesNo, parseBoat } from '../src/lib/intents.js';
import { step, FRESH } from '../src/lib/agent.js';
import { SAMPLES } from '../src/lib/data.js';

const LANG = [
  ['నాకు బ్యాన్ పీరియడ్ డబ్బులు రాలేదు', 'te'], ['Naa ban period aid status enti?', 'tl'], ['Check my diesel subsidy eligibility', 'en'],
  ['Naaku ban period money raledu, enduku?', 'tl'], ['My ban money has not come', 'en'], ['చెక్ మై డీజిల్ సబ్సిడీ ఎలిజిబిలిటీ', 'en'],
  ['నా ban period money రాలేదు', 'tl'], ['Diesel subsidy kavali', 'tl'], ['నా e-KYC పూర్తయింది', 'te'], ['Is it safe to go fishing today?', 'en'], ['Can you read me the letter', 'en'], ['Boat registration copy ledu', 'tl']
];
test('detects the language style', () => LANG.forEach(([t, l]) => assert.equal(detectLang(t, 'te'), l, t)));
test('sample prompts are detected as labelled', () => Object.entries(SAMPLES).forEach(([l, ts]) => ts.forEach(t => assert.equal(detectLang(t, 'te'), l, t))));
test('neutral words keep the previous style', () => { assert.equal(detectLang('e-KYC', 'tl'), 'tl'); assert.equal(detectLang('ok', 'te'), 'te'); });

const INTENTS = [
  ['నాకు బ్యాన్ పీరియడ్ డబ్బులు రాలేదు', 'missing', 'ban'], ['నాకు చేపల వేట నిషేధ కాలంలో రావాల్సిన డబ్బులు ఇంకా రాలేదు', 'missing', 'ban'], ['Naaku ban period money raledu, enduku?', 'missing', 'ban'],
  ['My money has not come', 'missing', 'ban'], ["I haven't received the fishing ban payment", 'missing', 'ban'], ['Naa ban period aid status enti?', 'status', 'ban'], ['Check my diesel subsidy eligibility', 'check', 'diesel'], ['డీజిల్ సబ్సిడీ కావాలి', 'check', 'diesel'],
  ['నా ప్రమాద బీమా పునరుద్ధరించాలి', 'check', 'insurance'], ['Accident insurance renew cheyali', 'check', 'insurance'], ['Ee roju samudramlo ki vellacha?', 'weather'], ['ఈ రోజు వేటకు వెళ్లవచ్చా', 'weather'], ['Is it safe to go fishing today?', 'weather'],
  ['పడవ మునిగిపోతోంది', 'sos'], ['our boat is sinking', 'sos'], ['What documents do I need for insurance', 'docs', 'insurance'], ['ekkada submit cheyali', 'submit'], ['what is the capital of france', 'unknown'], ['naa husband ki gayam ayindi', 'claim', 'insurance']
];
test('intents', () => INTENTS.forEach(([t, n, s]) => { const i = parseIntent(t); assert.equal(i.name, n, t); if (s) assert.equal(i.scheme, s, t); }));
test('yes, no, unsure', () => [['అవును', 'yes'], ['లేదు', 'no'], ['e-KYC inka avvaledu', 'no'], ["No, it isn't done", 'no'], ['teliyadu', 'unsure'], ["I don't know", 'unsure'], ['Avunu, ayipoyindi', 'yes'], ['hmm', null]].forEach(([t, v]) => assert.equal(parseYesNo(t), v, t)));
test('boat kinds', () => [['మోటారు పడవ', 'motor'], ['motor leni padava', 'none'], ['మోటారు లేని పడవ', 'none'], ['Boat without a motor', 'none'], ['Pedda mechanised boat', 'mech'], ['fibre boat with engine', 'motor']].forEach(([t, v]) => assert.equal(parseBoat(t), v, t)));

function talk(profile, lines) {
  let state = FRESH, cases = [], last, all = [];
  for (const text of lines) {
    const r = step({ text, state, profile, cases, lastReply: last?.reply, now: new Date(2026, 11, 29) });
    state = r.state; last = r; all.push(r);
    if (r.effect?.type === 'draft') cases = [r.effect.draft, ...cases];
    if (r.effect?.type === 'confirm') cases = cases.map(c => c.id === r.effect.id ? { ...c, ...r.effect.fields } : c);
  }
  return { state, cases, last, all };
}
test('Ramesh in Tinglish: held aid traced to e-KYC, then a case', () => {
  const r = talk('ramesh', ['Naaku ban period money raledu, enduku?', 'motor boat', 'ledu', 'avunu', 'avunu', 'avunu']);
  assert.ok(r.all.every(x => x.lang === 'tl')); assert.deepEqual(r.cases[0].issues, ['ekyc']);
  assert.equal(r.cases[0].status, 'action'); assert.match(r.cases[0].caseId, /^SN-VSP-2612-\d{4}$/); assert.equal(r.state.step, 4);
});
test('Lakshmi in English: missing registration copy', () => {
  const r = talk('lakshmi', ['Check my diesel subsidy eligibility', 'Motor boat', 'No', 'Yes', 'Yes, it is correct']);
  assert.ok(r.all.every(x => x.lang === 'en')); assert.deepEqual(r.cases[0].issues, ['regcopy']); assert.equal(r.cases[0].status, 'action');
});
test('Srinivas in Telugu: ready to renew', () => {
  const r = talk('srinivas', ['నా ప్రమాద బీమా పునరుద్ధరించాలి', 'లేదు', 'అవును', 'అవును', 'అవును, సరిగ్గా ఉంది']);
  assert.ok(r.all.every(x => x.lang === 'te')); assert.deepEqual(r.cases[0].issues, ['renew']); assert.equal(r.cases[0].status, 'ready');
});
test('language can switch in the middle of a flow', () => {
  const r = talk('ramesh', ['నాకు బ్యాన్ పీరియడ్ డబ్బులు రాలేదు', 'It is a motor boat', 'e-KYC inka avvaledu']);
  assert.deepEqual(r.all.map(x => x.lang), ['te', 'en', 'tl']); assert.equal(r.state.asking, 'bank');
});
test('says so when eligibility is unclear', () => {
  assert.ok(talk('ramesh', ['ban money not received', 'boat without a motor', 'yes', 'yes']).state.result.issues.includes('clarify'));
  assert.ok(talk('ramesh', ['ban money not received', 'big mechanised boat', 'yes', 'yes', 'yes']).state.result.issues.includes('clarify'));
});
test('says e-KYC is done but the record disagrees', () => assert.match(talk('ramesh', ['ban money not received', 'motor boat', 'yes', 'yes']).last.reply.text.en, /receipt/));
test('paid record is traced, not guessed', () => assert.deepEqual(talk('lakshmi', ['ban money not received', 'motor boat', 'yes', 'yes']).state.result.issues, ['trace']));
test('emergency interrupts any question', () => assert.equal(talk('ramesh', ['ban money not received', 'boat is sinking']).last.intent, 'sos'));
test('another scheme can interrupt a question', () => assert.equal(talk('lakshmi', ['ban money not received', 'diesel subsidy']).state.scheme, 'diesel'));
test('Later keeps a draft', () => { const r = talk('srinivas', ['renew my insurance', 'no', 'yes', 'yes', 'Later']); assert.equal(r.cases[0].status, 'draft'); });
test('status after a case', () => assert.match(talk('ramesh', ['ban money not received', 'motor boat', 'no', 'yes', 'yes', 'yes', 'what is my case status']).last.reply.text.en, /SN-VSP/));
test('repeating the complaint mid-question asks the question again', () => assert.equal(talk('ramesh', ['ban money not received', 'motor boat', 'నాకు డబ్బులు రాలేదు']).state.asking, 'ekyc'));
test('draft and later chips in every language', () => ['te', 'en', 'tl'].forEach(l => {
  const start = { te: 'డీజిల్ సబ్సిడీ కావాలి', en: 'Check my diesel subsidy', tl: 'Diesel subsidy kavali' }[l]; let state = FRESH, cases = [];
  let r = step({ text: start, state, profile: 'lakshmi' });
  for (let i = 0; i < 4; i++) { const c = r.reply.chips[0][l]; r = step({ text: c, state: r.state, profile: 'lakshmi', cases }); assert.equal(r.lang, l, c); }
  assert.equal(r.effect.type, 'confirm');
}));

import { PLACES } from '../src/lib/places.js';
import { BLANK, sampleForm, toProfile, check } from '../src/lib/profile.js';
import { track, CORE } from '../src/lib/tracker.js';
import { LIBRARY, findScheme } from '../src/lib/library.js';
import { verdict, DEMO, sampleSea, live } from '../src/lib/sea.js';
import { nearest, distance, bearing, compass, message, sampleTrack } from '../src/lib/sos.js';

test('sample prompts reach a real answer in every language', () => {
  const want = [['missing', 'ban'], ['weather'], ['lib', 'pension'], ['lib', 'kcc']];
  Object.values(SAMPLES).forEach(ts => ts.forEach((t, i) => { const x = parseIntent(t); assert.equal(x.name, want[i][0], t); if (want[i][1]) assert.equal(x.scheme || x.id, want[i][1], t); }));
});
test('scheme questions find the right scheme', () => [
  ['Tell me about widow pension', 'otherpension'], ['వితంతు పింఛన్ ఎంత', 'otherpension'], ['fisher pension entha', 'pension'], ['Atal pension yojana', 'apy'], ['Kisan credit card kavali', 'kcc'], ['ఇల్లు కట్టుకోవాలి', 'house'], ['Free gas cylinder evariki?', 'gas'],
  ['Thalliki vandanam dabbulu raledu', 'school'], ['hospital treatment ki sahayam unda', 'health'], ['Is there a transponder for my boat', 'transponder'], ['boat insurance undha', 'boatins'], ['suraksha bima ela', 'pmsby'], ['Aadabidda nidhi epudu', 'notyet'], ['new boat subsidy', 'gear'], ['e-Shram card', 'pmsym'], ['స్త్రీ శక్తి బస్సు', 'bus']
].forEach(([t, id]) => { const x = parseIntent(t); assert.equal(x.name, 'lib', t); assert.equal(x.id, id, t); }));
test('every scheme has three languages, a place to apply and a source', () => { LIBRARY.forEach(x => { for (const k of ['name', 'gives', 'who', 'papers', 'where']) for (const l of ['te', 'en', 'tl']) assert.ok(x[k][l], `${x.id} ${k} ${l}`); assert.match(x.src[1], /^https:/); if (!x.core) assert.ok(x.rx, x.id); }); assert.equal(new Set(LIBRARY.map(x => x.id)).size, LIBRARY.length); });
test('age limits are explained', () => { const r = step({ text: 'fisher pension entha', state: FRESH, profile: 'ramesh' }); assert.match(r.reply.text.en, /You are 42, so it applies from age 50/); });

const DEC = new Date(2026, 11, 29, 10), near = (o = {}) => ({ at: +DEC - 6e5, wind: 15, gust: 20, wave: 0.8, warning: 'unknown', days: [], ...o });
test('sea verdict', () => {
  const k = (w, d = DEC) => verdict(w, d).k;
  assert.equal(k(null), 'unknown'); assert.equal(k(near()), 'safe'); assert.equal(k(near({ warning: 'yes' })), 'unsafe'); assert.equal(k(near({ wind: 40 })), 'unsafe'); assert.equal(k(near({ wave: 1.6 })), 'care');
  assert.equal(k(near({ wave: null })), 'care', 'missing figures are never called safe'); assert.equal(k(near({ wind: null, gust: null, wave: null })), 'care'); assert.equal(k(near({ at: +DEC - 7 * 36e5 })), 'unknown', 'old report');
  assert.equal(k(near(), new Date(2027, 4, 1)), 'ban'); assert.equal(k(DEMO.calm), 'safe'); assert.equal(k(DEMO.rough), 'unsafe');
});
test('the agent repeats the sea verdict', () => {
  const ask = sea => step({ text: 'Can I go fishing today?', state: FRESH, profile: 'ramesh', sea }).reply.text.en;
  assert.match(ask(null), /cannot say it is safe/); assert.match(ask({ w: DEMO.rough, v: { k: 'unsafe' } }), /sample reading.*Do not go/); assert.match(ask({ w: near(), v: { k: 'safe' } }), /suitable.*Wind 15 km\/h/);
});
test('nearest Coast Guard station', () => {
  assert.equal(nearest(PLACES.visakhapatnam.at)[0].id, 'vizag'); assert.equal(nearest(PLACES.kakinada.at)[0].id, 'kakinada'); assert.equal(nearest(PLACES.machilipatnam.at)[0].id, 'nizam');
  assert.ok(Math.abs(distance([17.69, 83.29], [16.98, 82.28]) - 133) < 3); assert.equal(compass(bearing([17, 82], [17, 83])), 'E'); assert.equal(compass(bearing([17, 82], [16, 82])), 'S');
});
test('SOS message carries the position and marks practice', () => {
  const p = { name: { en: 'Ramesh' }, place: { en: 'Visakhapatnam' }, boatNo: 'X' }, f = sampleTrack(PLACES.visakhapatnam.at).pop();
  assert.match(message(p, f, true), /^PRACTICE, NOT REAL\. SOS\./); assert.match(message(p, f, false), /^SOS\..*17\.\d{5}, 83\.\d{5}/);
  assert.equal(step({ text: 'our boat is sinking', state: FRESH, profile: 'ramesh' }).effect.type, 'sos');
});
test('general scheme questions list schemes, unknown schemes are looked up', () => {
  ['What schemes are there?', 'ప్రభుత్వ పథకాలు ఏమిటి', 'Government schemes gurinchi cheppandi', 'Which government schemes can I apply for?'].forEach(t => assert.equal(parseIntent(t).name, 'schemes', t));
  ['What is the Vahana Mitra scheme for auto drivers?', 'Subhadra scheme gurinchi cheppu'].forEach(t => assert.equal(parseIntent(t).name, 'unknown', t));
});

test('the profile form', () => {
  assert.deepEqual(Object.keys(check(BLANK)).sort(), ['age', 'boatNo', 'kinName', 'kinPhone', 'name', 'place']);
  for (const id of ['ramesh', 'lakshmi', 'srinivas']) { const f = sampleForm(id, '9876543210'), p = toProfile(f); assert.deepEqual(check(f), {}); assert.equal(p.id, id); assert.ok(p.kin.phone); }
  assert.ok(check({ ...sampleForm('ramesh'), kinPhone: '12345' }).kinPhone);
});
test('scheme tracker stages', () => {
  const P = id => toProfile(sampleForm(id, '9876543210')), at = (id, k, cs = [], m) => track(P(id), k, cs, m);
  assert.equal(at('ramesh', 'ban').stage, 1); assert.deepEqual(at('ramesh', 'ban').missing, ['ekyc']); assert.equal(at('lakshmi', 'ban').stage, 4); assert.deepEqual(at('lakshmi', 'diesel').missing, ['boatreg']);
  assert.equal(at('srinivas', 'insurance').stage, 0); assert.equal(at('srinivas', 'gear').stage, 0); assert.equal(at('srinivas', 'gear', [], 3).stage, 3);
  const c = { profile: 'ramesh', scheme: 'ban', status: 'submitted', docs: [], issues: ['ekyc'] }; assert.equal(at('ramesh', 'ban', [c]).stage, 2); assert.equal(at('ramesh', 'ban', [c], 3).stage, 3); assert.equal(at('ramesh', 'ban', [{ ...c, status: 'resolved' }]).stage, 4);
});
test('the agent can finish a request for every tracked scheme, also for a new fisher', () => {
  const p = toProfile({ ...BLANK, name: 'Appala Raju', age: '33', place: 'nellore', boatNo: 'IND-AP-1', papers: ['passbook'], kinName: 'Devi', kinPhone: '9876543210', aadhaar: 'have' });
  for (const scheme of CORE) for (const lang of ['te', 'en', 'tl']) {
    let r = step({ text: 'x', state: FRESH, profile: p, forced: { lang, intent: { name: 'check', scheme } } }), n = 0;
    while (r.state.asking !== 'confirm' && n++ < 6) r = step({ text: r.state.asking === 'boat' ? 'motor boat' : r.state.asking === 'draft' ? 'yes' : 'no', state: r.state, profile: p, forced: { lang } });
    assert.equal(r.effect?.type, 'draft', scheme); assert.doesNotMatch(r.effect.draft.letter.en + r.effect.draft.letter.te, /undefined/); assert.ok(r.effect.draft.issues.length);
  }
});
test('live and sample sea readings', () => { assert.equal(live(null), false); assert.equal(live({ at: Date.now(), wind: null, wave: null, warning: 'unknown' }), false); assert.ok(live({ at: Date.now(), wave: 1 })); assert.equal(verdict(sampleSea('machilipatnam'), DEC).k, 'unsafe'); assert.equal(verdict(sampleSea('kakinada'), DEC).k, 'care'); assert.equal(verdict(sampleSea('nellore'), DEC).k, 'safe'); });
import { decide, toTinglish } from '../src/lib/hear.js';
test('hears which language was spoken', () => {
  const L = x => decide(x)?.lang;
  // one Telugu recogniser, Telugu screen
  assert.equal(L({ te: 'నాకు వేట నిషేధ భృతి రాలేదు', prev: 'te' }), 'te');
  assert.equal(L({ te: 'ఈ రోజు వేటకు వెళ్లవచ్చా', prev: 'te' }), 'te');
  assert.equal(L({ te: 'డీజిల్ సబ్సిడీ ఎంత వస్తుంది', prev: 'te' }), 'te');
  assert.deepEqual(decide({ te: 'చెక్ మై డీజిల్ సబ్సిడీ', prev: 'te' }), { lang: 'en', text: 'Check my diesel subsidy', show: 'Check my diesel subsidy' });
  assert.equal(decide({ te: 'కెన్ ఐ గో ఫిషింగ్ టుడే', prev: 'te' }).show, 'Can I go fishing today');
  assert.equal(decide({ te: 'వాట్ ఈజ్ ది వెదర్ టుడే', prev: 'tl' }).show, 'What is the weather today');
  assert.equal(decide({ te: 'ఐ హావ్ నాట్ రిసీవ్డ్ మై బ్యాన్ మనీ', prev: 'te' }).lang, 'en');
  assert.equal(L({ te: 'నా పేమెంట్ స్టేటస్ చెక్ చేయండి', prev: 'te' }), 'tl');
  // both recognisers
  assert.equal(L({ te: 'నాకు డబ్బులు రాలేదు', en: 'Nike double Ali do', confEn: 0.7, prev: 'en' }), 'te');
  assert.equal(decide({ te: 'హౌ మచ్ ఈజ్ ద ఫిషర్ పెన్షన్', en: 'how much is the fisher pension', prev: 'te' }).text, 'how much is the fisher pension');
  // English-only recogniser
  assert.equal(L({ en: 'can I go fishing today', confEn: 0.9, prev: 'en' }), 'en');
  assert.equal(L({ en: 'naaku dabbulu raaledu', confEn: 0.8, prev: 'en' }), 'tl');
  assert.ok(decide({ en: 'Nike double Ali do', confEn: 0.8, prev: 'en' }).retry);
  // Tinglish readers keep English letters
  assert.equal(decide({ te: 'నాకు డబ్బులు రాలేదు', prev: 'tl' }).show, 'Naaku dabbulu raaledu');
  assert.equal(decide({ te: 'డీజిల్ సబ్సిడీ', prev: 'en' }).show, 'Diesel subsidy');
  assert.equal(toTinglish('ఈ రోజు వేటకు వెళ్లవచ్చా'), 'Ee roju vetaku vellavaccha');
});
