// The agent. step() takes what was said plus the current state and returns the reply,
// the next state and any effect (a saved draft or a new case). It is pure, so it is easy to test.
import { PROFILES, SCHEMES, DOCS, BOATS, deadlines } from './data.js';
import { LIBRARY, fits } from './library.js';
import { detectLang, pick } from './language.js';
import { parseIntent, parseYesNo, parseBoat } from './intents.js';
import { evaluate, ISSUE } from './rules.js';
import { writeLetter } from './letter.js';

const T = (te, en, tl) => ({ te, en, tl });
const join = (...xs) => ({ te: xs.map(x => x.te).join(' '), en: xs.map(x => x.en).join(' '), tl: xs.map(x => x.tl).join(' ') });

export const STEPS = [
  T('అర్హత', 'Eligibility', 'Eligibility'), T('పత్రాలు', 'Papers', 'Papers'), T('కారణం', 'Cause', 'Cause'),
  T('అభ్యర్థన', 'Letter', 'Letter'), T('కేసు', 'Case', 'Case')
];

const YN = [T('అవును', 'Yes', 'Avunu'), T('లేదు', 'No', 'Ledu'), T('తెలియదు', 'Not sure', 'Teliyadu')];
export const QUESTIONS = {
  boat: { q: T('మీది ఏ రకం పడవ?', 'What kind of boat is it?', 'Meeku ey rakam boat undi?'), chips: [BOATS.motor, BOATS.mech, BOATS.none, YN[2]], parse: parseBoat },
  owner: { q: T('ఆ బోటు మీ సొంతమా?', 'Do you own that boat?', 'Aa boat mee sonthama?'), chips: YN, parse: parseYesNo },
  ekyc: { q: T('మీ e-KYC పూర్తయిందా?', 'Have you completed your e-KYC?', 'Mee e-KYC ayipoyinda?'), chips: YN, parse: parseYesNo },
  bank: { q: T('మీ బ్యాంకు ఖాతా ఆధార్‌తో జతైందా?', 'Is your bank account linked to Aadhaar?', 'Mee bank account Aadhaar tho link ayinda?'), chips: YN, parse: parseYesNo },
  regcopy: { q: T('తాజా పడవ రిజిస్ట్రేషన్ కాపీ మీ దగ్గర ఉందా?', 'Do you have the updated boat registration copy?', 'Updated boat registration copy mee daggara unda?'), chips: YN, parse: parseYesNo },
  accident: { q: T('ఇప్పటికే ఏదైనా ప్రమాదం జరిగిందా?', 'Has an accident already happened?', 'Ippatike edaina accident jariginda?'), chips: YN, parse: parseYesNo },
  active: { q: T('మీరు ఇప్పుడూ చేపల పనిలోనే ఉన్నారా?', 'Are you still working in fishing?', 'Meeru ippudu kuda fishing panilone unnara?'), chips: YN, parse: parseYesNo },
  draft: { q: T('అభ్యర్థన పత్రం రాయమంటారా?', 'Shall I write the request letter?', 'Request letter rayamantara?'), chips: YN.slice(0, 2), parse: parseYesNo },
  confirm: { q: T('ఇది సరిగ్గా ఉందా? “అవును” అంటే కేసు తెరుస్తాను.', 'Is this correct? Say yes and I will open a case.', 'Idi correct ga unda? “Avunu” ante case open chestanu.'), chips: [T('అవును, సరిగ్గా ఉంది', 'Yes, it is correct', 'Avunu, correct ga undi'), T('తర్వాత', 'Later', 'Tarvata')], parse: parseYesNo }
};

export const WELCOME = {
  text: T('నమస్కారం! నేను సముద్ర నేస్తం. ప్రభుత్వ పథకాలు, రాని డబ్బులు, సముద్ర వాతావరణం గురించి అడగండి.', 'Hello. I am Samudra Nestham. Ask me about government schemes, missing payments or sea weather.', 'Namaskaram. Nenu Samudra Nestham. Government schemes, raani dabbulu, sea weather gurinchi adagandi.')
};
export const FRESH = { scheme: null, goal: null, step: -1, asking: null, answers: {}, misses: 0, result: null, letter: null, lang: 'te' };

const say = (text, extra = {}) => ({ text, ...extra });
const ask = key => ({ asking: key, chips: QUESTIONS[key].chips });
const listTe = xs => xs.join(', ');

function nextQuestion(s) {
  const need = SCHEMES[s.scheme].ask.find(k => !(k in s.answers));
  if (s.answers.boat === 'mech' && s.scheme === 'ban' && !('owner' in s.answers)) return 'owner';
  return need || null;
}

function begin(p, intent, s) {
  const answers = intent.name === 'claim' ? { accident: 'yes', active: 'yes' } : {};
  const n = { ...FRESH, lang: s.lang, scheme: intent.scheme, goal: intent.name === 'missing' ? 'missing' : 'check', step: 0, answers };
  const k = SCHEMES[intent.scheme], q = nextQuestion(n);
  if (!q) return finish(p, n);
  const lead = {
    missing: T('అయ్యో, కనుక్కుందాం.', 'I am sorry to hear that. Let us find out why.', 'Ayyo, enduku raledo chuddam.'),
    check: T(`${k.short.te}: ${k.amount.te}. చూద్దాం.`, `${k.short.en}: ${k.amount.en}. Let me check for you.`, `${k.short.tl}: ${k.amount.tl}. Chuddam.`)
  }[n.goal];
  const count = SCHEMES[intent.scheme].ask.length;
  const few = [T('ఒక చిన్న ప్రశ్న.', 'One short question.', 'Oka chinna prashna.'), T('రెండు చిన్న ప్రశ్నలు.', 'Two short questions.', 'Rendu chinna prashnalu.'), T('మూడు చిన్న ప్రశ్నలు.', 'Three short questions.', 'Moodu chinna prashnalu.')][count - 1];
  return { state: { ...n, asking: q }, reply: say(join(lead, few, QUESTIONS[q].q), ask(q)) };
}

// Steps 1 to 3 in one answer: eligibility, document gaps and the likely cause.
function finish(p, s) {
  const r = evaluate(p, s.scheme, s.answers, s.goal), i = r.issues, miss = r.docs.filter(d => !d.have);
  const parts = [];
  if (i.includes('claim')) parts.push(T('దగ్గరలోని మత్స్యశాఖ ఆఫీసుకు వెంటనే తెలియజేయండి. 2024-25 నిబంధనల ప్రకారం 120 రోజుల్లోపు తెలపాలి, 180 రోజుల్లోపు పత్రాలు ఇవ్వాలి.', 'Please tell the nearest fisheries office right away. Under the 2024-25 rules the accident must be reported within 120 days and papers given within 180 days.', 'Daggaralo unna fisheries office ki ventane cheppandi. 2024-25 rules prakaram 120 rojullo report cheyali, 180 rojullo papers ivvali.'));
  else if (i.includes('clarify')) parts.push(T('మీ అర్హత గురించి నేను ఖచ్చితంగా చెప్పలేను. మత్స్యశాఖ అధికారి నిర్ధారించాలి.', 'I cannot say for sure that you qualify. A fisheries official must confirm it.', 'Mee arhata gurinchi nenu pakka ga cheppalenu. Fisheries officer confirm cheyali.'));
  else if (r.verdict === 'unsure') parts.push(T('రికార్డు ప్రకారం కొన్ని నిబంధనలు సరిపోలేదు. అధికారిని అడగడం మంచిది.', 'Some conditions are not met on the record. Please check with an official.', 'Record prakaram konni rules match avvaledu. Officer ni adagandi.'));
  else if (r.verdict === 'fix') parts.push(T('మీరు అర్హులుగానే కనిపిస్తున్నారు, కానీ ఒకటి సరిచేయాలి.', 'You look eligible, but something needs fixing first.', 'Meeru eligible gaane kanipistunnaru, kani okati fix cheyali.'));
  else parts.push(T('రికార్డు ప్రకారం మీరు అర్హులుగా కనిపిస్తున్నారు.', 'Going by the record, you look eligible.', 'Record prakaram meeru eligible ga kanipistunnaru.'));

  const why = {
    ekyc: s.goal === 'missing' ? T('e-KYC పెండింగ్‌లో ఉంది. డబ్బులు ఆగడానికి ఇదే కారణం కావచ్చు.', 'Your e-KYC is pending. That is the likely reason the money is held.', 'Mee e-KYC pending lo undi. Dabbulu aagadaniki ide karanam kavachu.') : T('e-KYC పూర్తి చేయాలి, లేకపోతే డబ్బులు రావు.', 'Your e-KYC must be completed before money can be paid.', 'e-KYC complete cheyali, lekapothe dabbulu raavu.'),
    bank: T('బ్యాంకు ఖాతాను ఆధార్‌తో జత చేయించాలి.', 'Your bank account needs to be linked to Aadhaar.', 'Bank account ni Aadhaar tho link cheyinchali.'),
    boatmismatch: T('మీరు చెప్పిన పడవ రికార్డులోని పడవతో సరిపోలేదు.', 'The boat you described does not match the record.', 'Meeru cheppina boat record tho match avvaledu.'),
    regcopy: s.answers.regcopy === 'yes' ? T('ఆఫీసులో పాత కాపీ ఉంది. మీ కొత్త కాపీ ఇవ్వాలి.', 'The office has an old copy, so give them your updated one.', 'Office lo paatha copy undi. Mee kotha copy ivvali.') : T('తాజా పడవ రిజిస్ట్రేషన్ కాపీ కావాలి.', 'The updated boat registration copy is missing.', 'Updated boat registration copy kaavali.'),
    trace: T('రికార్డులో లోపం కనబడలేదు. డబ్బులు ఎక్కడ ఆగాయో నాకు తెలియదు, ఆఫీసులో అడగాలి.', 'I see no fault on the record. I do not know where the money stopped, so the office must trace it.', 'Record lo tappu kanapadaledu. Dabbulu ekkada aagayo naaku teliyadu, office lo adagali.'),
    paid: T('2026 భృతి మే నెలలో జమైనట్టు రికార్డు చూపిస్తోంది. పాస్‌బుక్ చూసుకోండి.', 'The record shows the 2026 aid was paid in May. Please check your passbook.', 'Record prakaram 2026 aid May lo jama ayindi. Passbook choosukondi.'),
    renew: T('పత్రాలన్నీ సరిచూశాం. పునరుద్ధరణకు సిద్ధంగా ఉన్నారు.', 'All your papers are verified. You are ready to renew.', 'Mee patralu anni verify ayyayi. Renewal ki ready ga unnaru.'),
    apply: T('పత్రాలన్నీ ఉన్నాయి.', 'All your papers are in place.', 'Anni patralu unnayi.')
  };
  if (s.scheme === 'ban' && i.includes('trace') && p.banAid === 'paid') parts.push(why.paid);
  i.forEach(k => why[k] && parts.push(why[k]));
  if (s.answers.ekyc === 'yes' && !p.kyc) parts.push(T('మీరు పూర్తయిందన్నారు, కానీ రికార్డు మారలేదు. e-KYC రసీదు తీసుకెళ్లండి.', 'You said it is done, but the record has not changed. Take your e-KYC receipt with you.', 'Meeru ayindi annaru, kani record maraledu. e-KYC receipt teesukellandi.'));
  if (miss.length && !i.includes('regcopy') && !i.includes('ekyc')) parts.push(T(`లేని పత్రం: ${listTe(miss.map(d => DOCS[d.id].te))}.`, `Missing: ${miss.map(d => DOCS[d.id].en).join(', ')}.`, `Leni patram: ${miss.map(d => DOCS[d.id].en).join(', ')}.`));
  parts.push(QUESTIONS.draft.q);
  return { state: { ...s, step: 2, asking: 'draft', result: r, misses: 0 }, reply: say(join(...parts), { ...ask('draft'), cards: [{ type: 'elig', r }, { type: 'docs', r }, { type: 'cause', r }] }) };
}

const STATUS_TEXT = {
  draft: T('రాసి ఉంది, ఇంకా నిర్ధారించలేదు', 'drafted, not confirmed yet', 'draft ready, inka confirm cheyaledu'),
  action: T('ఒక పత్రం లేదా పని మిగిలి ఉంది', 'waiting for something from you', 'meeru okati complete cheyali'),
  ready: T('సమర్పించడానికి సిద్ధం', 'ready to submit', 'submit cheyadaniki ready'),
  submitted: T('ఆఫీసులో సమర్పించారు', 'submitted at the office', 'office lo submit ayindi'),
  resolved: T('పరిష్కారమైంది', 'resolved', 'solve ayindi')
};

function info(p, intent, s, cases, sea) {
  const keep = { ...s, misses: 0 };
  const back = s.asking ? ask(s.asking) : {};
  const mine = cases.filter(c => c.profile === p.id && (!intent.scheme || c.scheme === intent.scheme));
  switch (intent.name) {
    case 'sos': return { state: keep, effect: { type: 'sos' }, reply: say(T('వెంటనే కోస్ట్ గార్డ్ 1554 లేదా 112కు ఫోన్ చేయండి. లైఫ్ జాకెట్లు వేసుకోండి. GPS స్థానం చెప్పండి. SOS తెర తెరుస్తున్నాను.', 'Call the Coast Guard on 1554 or call 112 now. Put on life jackets and give your GPS position. I am opening the SOS screen.', 'Ventane Coast Guard 1554 leda 112 ki call cheyandi. Life jackets vesukondi. GPS location cheppandi. SOS screen open chestunnanu.'), { cards: [{ type: 'sos' }] }) };
    case 'hello': return { state: keep, reply: say(WELCOME.text, { chips: back.chips, suggest: !s.asking }) };
    case 'thanks': return { state: keep, reply: say(T('సంతోషం. జాగ్రత్తగా ఉండండి.', 'Happy to help. Stay safe.', 'Santosham. Jagratta ga undandi.'), back) };
    case 'help': case 'schemes': { const n = LIBRARY.filter(x => fits(x, p)).length; return { state: keep, reply: say(T(`మీకు వర్తించే అవకాశం ఉన్న ${n} పథకాలు నా దగ్గర ఉన్నాయి. వేట నిషేధ భృతి, డీజిల్, బీమా, రుణం, పింఛన్, పిల్లల చదువు, ఆసుపత్రి. దేని గురించి కావాలి?`, `I have ${n} schemes that may apply to you: ban aid, diesel, insurance, loans, pension, schooling and hospital care. Which one do you want?`, `Meeku vartinche ${n} schemes unnayi: ban aid, diesel, insurance, loan, pension, pillala chaduvu, hospital. Edi kaavali?`), { chips: [SCHEMES.ban.short, SCHEMES.diesel.short, SCHEMES.insurance.short], cards: [{ type: 'link', to: 'schemes' }] }) }; }
    case 'weather': {
      const v = sea?.v?.k || 'unknown', w = sea?.w;
      const t = {
        safe: T('ఇప్పుడు చేపల వేటకు అనుకూలంగా కనిపిస్తోంది.', 'It looks suitable for fishing now.', 'Ippudu veta ki suitable ga undi.'), care: T('జాగ్రత్త. చిన్న పడవలు తీరం దాటి దూరం వెళ్లకండి.', 'Take care. Small boats should not go far from shore.', 'Jagratta. Chinna boats dooram vellakandi.'),
        unsafe: T('ఇప్పుడు వేటకు వెళ్లకండి. సముద్రం ప్రమాదకరంగా ఉంది.', 'Do not go fishing now. The sea is dangerous.', 'Ippudu veta ki vellakandi. Samudram dangerous ga undi.'), ban: T('ఇప్పుడు వేట నిషేధ కాలం. మోటారు పడవలు వెళ్లకూడదు.', 'The fishing ban is in force. Motor boats must not go out.', 'Ippudu ban period. Motor boats vellakudadu.'),
        unknown: T('తాజా వాతావరణ సమాచారం నా దగ్గర లేదు. అది లేకుండా వెళ్లవచ్చని చెప్పలేను.', 'I do not have a fresh weather report, so I cannot say it is safe.', 'Fresh weather report naa daggara ledu. Safe ani cheppalenu.')
      }[v];
      const has = w && v !== 'unknown' && v !== 'ban', demo = w?.demo ? T('ఇది నమూనా లెక్క.', 'This is a sample reading.', 'Idi sample reading.') : null;
      const nums = has && (w.wind != null || w.wave != null) ? T([w.wind != null && `గాలి గంటకు ${w.wind} కిలోమీటర్లు`, w.wave != null && `అలలు ${w.wave} మీటర్లు`].filter(Boolean).join(', ') + '.', [w.wind != null && `Wind ${w.wind} km/h`, w.wave != null && `waves ${w.wave} metres`].filter(Boolean).join(', ') + '.', [w.wind != null && `Gaali ${w.wind} km/h`, w.wave != null && `alalu ${w.wave} metres`].filter(Boolean).join(', ') + '.') : null;
      return { state: keep, reply: say(join(...[demo, t, nums, T('బయలుదేరే ముందు IMD హెచ్చరిక చూడండి.', 'Check the IMD warning before you leave.', 'Vellemundu IMD warning choodandi.')].filter(Boolean)), { ...back, cards: [{ type: 'link', to: 'sea' }] }) };
    }
    case 'lib': {
      const x = LIBRARY.find(y => y.id === intent.id), ok = fits(x, p);
      const age = !ok && x.age ? (p.age < x.age[0] ? T(`మీ వయసు ${p.age}. ${x.age[0]} నిండాక వర్తిస్తుంది.`, `You are ${p.age}, so it applies from age ${x.age[0]}.`, `Mee age ${p.age}. ${x.age[0]} nindaka vartistundi.`) : T(`మీ వయసు ${p.age}. ${x.age[1]} దాటితే కొత్తగా చేరలేరు.`, `You are ${p.age}, and new members must be ${x.age[1]} or younger.`, `Mee age ${p.age}. ${x.age[1]} daatithe join avvaleru.`)) : null;
      const dot = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, /[.!?]$/.test(v) ? v : v + '.']));
      return { state: keep, reply: say(join(...[dot(T(`${x.name.te}: ${x.gives.te}`, `${x.name.en}: ${x.gives.en}`, `${x.name.tl}: ${x.gives.tl}`)), dot(x.who), age, x.off ? null : T(`దరఖాస్తు: ${x.where.te}.`, `Apply at: ${x.where.en}.`, `Apply: ${x.where.tl}.`)].filter(Boolean)), { ...back, cards: [{ type: 'scheme', id: x.id }] }) };
    }
    case 'reminders': {
      const d = deadlines()[0].date ? deadlines().sort((a, b) => a.date - b.date)[0] : null, on = l => d.date.toLocaleDateString(l === 'te' ? 'te-IN' : 'en-IN', { day: 'numeric', month: 'long' });
      return { state: keep, reply: say(T(`తర్వాతి తేదీ ${on('te')}: ${d.t.te}.`, `Your next date is ${on('en')}: ${d.t.en}.`, `Next date ${on('en')}: ${d.t.tl || d.t.en}.`), { ...back, cards: [{ type: 'link', to: 'reminders' }] }) };
    }
    case 'ekyc': return { state: keep, reply: say(join(p.kyc ? T('మీ e-KYC పూర్తయింది.', 'Your e-KYC is complete on the record.', 'Mee e-KYC record lo complete ayindi.') : T('మీ e-KYC పెండింగ్‌లో ఉంది.', 'Your e-KYC is pending.', 'Mee e-KYC pending lo undi.'), T('సందేహం ఉంటే ఆధార్, ఫోన్ తీసుకుని గ్రామ లేదా వార్డు సచివాలయానికి వెళ్లండి.', 'If in doubt, take your Aadhaar and phone to the Grama or Ward Sachivalayam.', 'Doubt unte Aadhaar, phone teesukuni Grama leda Ward Sachivalayam ki vellandi.')), back) };
    case 'submit': return { state: keep, reply: say(T('మీ గ్రామ లేదా వార్డు సచివాలయంలో, లేదా మత్స్యశాఖ ఆఫీసులో ఇవ్వండి. రసీదు తప్పకుండా తీసుకోండి.', 'Submit it at your Grama or Ward Sachivalayam, or the fisheries office. Always ask for a receipt.', 'Mee Grama leda Ward Sachivalayam lo, leda fisheries office lo ivvandi. Receipt tappakunda teesukondi.'), back) };
    case 'mydocs': return { state: keep, effect: { type: 'documents', scheme: intent.scheme }, reply: say(T('సరే, మీ పత్రాలు సరిచూద్దాం. ఫోటోలు చేర్చండి.', 'Let us check your documents. Add their photos.', 'Sare, mee documents check cheddam. Photos add cheyandi.'), { ...back, cards: [{ type: 'link', to: 'documents' }] }) };
    case 'docs': {
      const scheme = intent.scheme || s.scheme;
      if (!scheme) return { state: keep, reply: say(T('ఏ పథకానికి పత్రాలు చూడమంటారు?', 'Which scheme do you need documents for?', 'Ey scheme ki documents choodali?'), { chips: [SCHEMES.ban.short, SCHEMES.diesel.short, SCHEMES.insurance.short] }) };
      const r = evaluate(p, scheme, s.scheme === scheme ? s.answers : {}), miss = r.docs.filter(d => !d.have);
      return { state: keep, reply: say(miss.length ? T(`${r.docs.length} పత్రాలు కావాలి. లేనిది: ${listTe(miss.map(d => DOCS[d.id].te))}.`, `You need ${r.docs.length} documents. Missing: ${miss.map(d => DOCS[d.id].en).join(', ')}.`, `${r.docs.length} documents kaavali. Lenidi: ${miss.map(d => DOCS[d.id].en).join(', ')}.`) : T('కావాల్సిన పత్రాలన్నీ ఉన్నాయి.', 'You have every document you need.', 'Kaavalsina documents anni unnayi.'), { ...back, cards: [{ type: 'docs', r }] }) };
    }
    case 'status': {
      if (mine.length) {
        const c = mine[0], st = STATUS_TEXT[c.status], n = SCHEMES[c.scheme].short, id = c.caseId || '';
        return { state: keep, reply: say(T(`${n.te} కేసు ${id}: ${st.te}.`, `${n.en} case ${id}: ${st.en}.`, `${n.tl} case ${id}: ${st.tl}.`), { ...back, cards: [{ type: 'link', to: 'cases' }] }) };
      }
      return null; // no case yet, so check the record itself
    }
    default: return null;
  }
}

const uid = () => Math.random().toString(36).slice(2, 8);
const day = (n, from) => { const d = new Date(from); d.setDate(d.getDate() + n); return d.getTime(); };

function answer(p, s, val, now) {
  const key = s.asking;
  if (key === 'draft') {
    if (val !== 'yes') return { state: { ...s, asking: null }, reply: say(T('సరే. కావాలనుకున్నప్పుడు చెప్పండి.', 'All right. Tell me whenever you want it.', 'Sare. Kaavalanukunnappudu cheppandi.'), { suggest: true }) };
    const letter = writeLetter(p, s.result, now), draftId = uid();
    const draft = { id: draftId, profile: p.id, scheme: s.scheme, status: 'draft', issues: s.result.issues, docs: s.result.docs, letter, created: +now, log: [['draft', +now]] };
    return { state: { ...s, step: 3, asking: 'confirm', draftId }, effect: { type: 'draft', draft }, reply: say(join(T('అభ్యర్థన పత్రం సిద్ధం.', 'Your request letter is ready.', 'Mee request letter ready.'), QUESTIONS.confirm.q), { ...ask('confirm'), cards: [{ type: 'letter', id: draftId }] }) };
  }
  if (key === 'confirm') {
    if (val !== 'yes') return { state: { ...s, asking: null }, reply: say(T('సరే, పత్రాన్ని “నా కేసులు”లో దాచాను. అక్కడ మార్చి, తర్వాత నిర్ధారించవచ్చు.', 'All right, I saved the draft in My cases. You can edit and confirm it there.', 'Sare, draft ni My cases lo save chesanu. Akkada edit chesi confirm cheyachu.'), { cards: [{ type: 'link', to: 'cases' }] }) };
    return confirmCase(p, s, now);
  }
  const n = { ...s, answers: { ...s.answers, [key]: val }, misses: 0 }, q = nextQuestion(n);
  if (!q) return finish(p, n);
  const ack = val === 'unsure' ? T('పర్వాలేదు, రికార్డులో చూస్తాను.', 'No problem, I will check the record.', 'Parvaledu, record lo choostanu.') : T('సరే.', 'Thank you.', 'Sare.');
  return { state: { ...n, asking: q }, reply: say(join(ack, QUESTIONS[q].q), ask(q)) };
}

export function caseFields(p, draft, now = new Date()) {
  const needs = draft.docs.some(d => !d.have);
  const ym = String(now.getFullYear()).slice(2) + String(now.getMonth() + 1).padStart(2, '0');
  return { caseId: `SN-${p.code}-${ym}-${String(Math.floor(1000 + Math.random() * 9000))}`, status: needs ? 'action' : 'ready', confirmed: +now, visitBy: day(3, now), followUp: day(10, now) };
}

function confirmCase(p, s, now) {
  const f = caseFields(p, { docs: s.result.docs }, now), needs = f.status === 'action', miss = s.result.docs.filter(d => !d.have);
  const d = l => new Date(f.visitBy).toLocaleDateString(l === 'te' ? 'te-IN' : 'en-IN', { day: 'numeric', month: 'long' });
  return {
    state: { ...s, step: 4, asking: null },
    effect: { type: 'confirm', id: s.draftId, fields: f },
    reply: say(join(
      T('కేసు తెరిచాను.', 'I have opened your case.', 'Case open chesanu.'),
      needs ? T(`ముందు ఇది సిద్ధం చేయండి: ${listTe(miss.map(x => DOCS[x.id].te))}.`, `First get this ready: ${miss.map(x => DOCS[x.id].en).join(', ')}.`, `Mundu idi ready cheyandi: ${miss.map(x => DOCS[x.id].en).join(', ')}.`) : T('పత్రాలన్నీ సిద్ధం.', 'All your papers are ready.', 'Patralu anni ready.'),
      T(`${d('te')} లోపు గ్రామ లేదా వార్డు సచివాలయంలో, లేదా మత్స్యశాఖ ఆఫీసులో ఇవ్వండి. రసీదు తీసుకోండి. నేను రిమైండర్ పెట్టాను.`, `Take it to your Grama or Ward Sachivalayam or the fisheries office by ${d('en')}, and ask for a receipt. I have set the reminders.`, `${d('en')} lopu Grama leda Ward Sachivalayam lo, leda fisheries office lo ivvandi. Receipt teesukondi. Nenu reminder pettanu.`)
    ), { cards: [{ type: 'case', id: s.draftId }] })
  };
}

const UNKNOWN = T('క్షమించండి, ఇది నాకు ఖచ్చితంగా తెలియదు. దగ్గరలోని మత్స్యశాఖ అధికారిని అడగండి. నేను వీటిలో సహాయం చేయగలను:', 'Sorry, I do not know this for certain. Please ask your local fisheries official. I can help with these:', 'Kshaminchandi, idi naaku pakka ga teliyadu. Daggaralo unna fisheries officer ni adagandi. Nenu veetilo help cheyagalanu:');

export function step({ text, state, profile, cases = [], now = new Date(), lastReply, forced, sea }) {
  const p = typeof profile === 'string' ? PROFILES.find(x => x.id === profile) : profile;
  const lang = forced?.lang || detectLang(text, state.lang), s = { ...state, lang };
  const intent = forced?.intent || parseIntent(text);
  // follow marks an answer to the agent's own question, as opposed to a new query.
  const out = r => ({ ...r, lang, state: { ...r.state, lang }, intent: intent.name });

  if (intent.name === 'sos') return out(info(p, intent, s, cases, sea));
  if (intent.name === 'again' && lastReply) return out({ state: s, reply: lastReply });

  if (s.asking) {
    const other = intent.scheme && intent.scheme !== s.scheme;
    const side = ['weather', 'lib', 'reminders', 'submit', 'docs', 'mydocs', 'thanks', 'help', 'schemes'].includes(intent.name) || (intent.name === 'status' && !intent.scheme);
    const val = other ? null : QUESTIONS[s.asking].parse(text);
    if (val && !(side && text.trim().split(/\s+/).length > 3)) return out({ ...answer(p, s, val, now), follow: true });
    if (!other && !side) {
      if (intent.name === 'unknown' && s.misses < 1) return out({ state: { ...s, misses: s.misses + 1 }, reply: say(join(T('సరిగ్గా అర్థం కాలేదు.', 'I did not catch that.', 'Sariga artham kaledu.'), QUESTIONS[s.asking].q), ask(s.asking)), follow: true });
      if (intent.name === 'unknown' && !['draft', 'confirm'].includes(s.asking)) return out({ ...answer(p, s, 'unsure', now), follow: true });
      if (intent.scheme === s.scheme && s.step < 3) return out({ state: s, reply: say(QUESTIONS[s.asking].q, ask(s.asking)), follow: true });
    }
  }
  const known = info(p, intent, s, cases, sea);
  if (known) return out(known);
  if (intent.name === 'status') {
    const scheme = intent.scheme || 'ban';
    return out(begin(p, { name: scheme === 'ban' && p.banAid === 'held' ? 'missing' : 'check', scheme }, s));
  }
  if (intent.scheme) return out(begin(p, intent, s));
  return { ...out({ state: { ...s, misses: 0 }, reply: say(UNKNOWN, { chips: s.asking ? QUESTIONS[s.asking].chips : [SCHEMES.ban.short, SCHEMES.diesel.short, SCHEMES.insurance.short] }) }), unknown: true };
}

export const replyText = (reply, lang) => pick(reply.text, lang);
