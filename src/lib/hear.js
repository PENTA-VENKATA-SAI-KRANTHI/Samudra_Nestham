// Decides which language someone just spoke, from what one or two recognisers wrote down.
// A Telugu recogniser writes English in Telugu letters ("చెక్ మై పేమెంట్"), so those words are looked up and turned back.
import { detectLang, words } from './language.js';

// Telugu spellings of English words. "loan" words are common in everyday Telugu, so they say nothing about the language.
const LOAN = `సబ్సిడీ:subsidy బోట్:boat బోటు:boat లోన్:loan బ్యాంక్:bank బ్యాంకు:bank ఇన్సూరెన్స్:insurance డీజిల్:diesel స్కీమ్:scheme స్కీమ్స్:schemes స్కీం:scheme బ్యాన్:ban కార్డ్:card కార్డు:card అకౌంట్:account ఫోన్:phone నంబర్:number నెంబర్:number ఆఫీస్:office ఆఫీసర్:officer లైసెన్స్:licence ఆన్‌లైన్:online ఆన్లైన్:online ఆధార్:aadhaar పెన్షన్:pension రేషన్:ration రిజిస్ట్రేషన్:registration డాక్యుమెంట్స్:documents డాక్యుమెంట్:document జీపీఎస్:gps కేవైసీ:kyc ఈకేవైసీ:ekyc ఓకే:ok హలో:hello కిసాన్:kisan క్రెడిట్:credit ఇంజిన్:engine మోటార్:motor సర్:sir మేడమ్:madam ఫిషర్:fisher అప్లికేషన్:application ఎస్ఓఎస్:sos కోస్ట్:coast గార్డ్:guard`;
const ENG = `చెక్:check మై:my ఐ:I ఈజ్:is ఇస్:is వాట్:what వై:why హౌ:how వేర్:where వెన్:when హూ:who విచ్:which మనీ:money నాట్:not హావ్:have హ్యావ్:have హాజ్:has హాస్:has హాడ్:had రిసీవ్డ్:received రిసీవ్:receive రిసీవ్‌డ్:received గాట్:got గెట్:get ఎలిజిబిలిటీ:eligibility ఎలిజిబుల్:eligible ఫర్:for ప్లీజ్:please అండ్:and యు:you యూ:you యువర్:your కెన్:can డు:do డూ:do డజ్:does డిడ్:did డోంట్:don't వాంట్:want నీడ్:need కమ్:come కేమ్:came నో:no ఎస్:yes యెస్:yes అప్లై:apply అప్లైడ్:applied రెన్యూ:renew రెన్యువల్:renewal ఆర్:are యామ్:am ఆమ్:am టు:to టూ:to టుడే:today టుమారో:tomorrow గివ్:give టెల్:tell టేక్:take మేక్:make అబౌట్:about ఇట్:it ఇట్స్:it's దిస్:this దట్:that దేర్:there విత్:with ఫ్రమ్:from ఫ్రం:from ఆఫ్:of ఆన్:on వాజ్:was వర్:were విల్:will షుడ్:should కుడ్:could వుడ్:would మచ్:much మెనీ:many మోర్:more ఎనీ:any ఆల్:all హెల్ప్:help గో:go గోయింగ్:going ఫిషింగ్:fishing ఫిష్:fish సీ:sea వెదర్:weather వెథర్:weather సేఫ్:safe విండ్:wind వేవ్:wave వేవ్స్:waves రఫ్:rough స్టేటస్:status పేమెంట్:payment పేమెంట్స్:payments పే:pay పెయిడ్:paid పెండింగ్:pending మంత్:month మంత్స్:months ఇయర్:year లాస్ట్:last నెక్స్ట్:next స్టిల్:still ఎట్:at యాక్సిడెంట్:accident నెట్:net పర్మిషన్:permission ఎమౌంట్:amount అమౌంట్:amount రిపేర్:repair ఫ్యామిలీ:family ఫ్యామిలి:family హస్బెండ్:husband వైఫ్:wife సన్:son డెడ్‌లైన్:deadline డేట్:date టైమ్:time ఓపెన్:open కేస్:case లెటర్:letter సెండ్:send సబ్మిట్:submit షో:show ఫైండ్:find ప్రాబ్లం:problem ప్రాబ్లమ్:problem ఎమర్జెన్సీ:emergency రిమైండర్:reminder రిమైండర్స్:reminders గవర్నమెంట్:government బికాజ్:because బట్:but నౌ:now గుడ్:good థాంక్:thank థాంక్యూ:thank_you థాంక్స్:thanks మార్నింగ్:morning స్పీక్:speak ఇంగ్లీష్:english తెలుగు:Telugu వీ:we అజ్:us అవర్:our లైక్:like నో:know అండర్‌స్టాండ్:understand రిపోర్ట్:report కంప్లీట్:complete కంప్లీటెడ్:completed ఎనఫ్:enough స్టార్ట్:start స్టాప్:stop స్టార్ట్స్:starts ఎండ్:end ఎండ్స్:ends క్లెయిమ్:claim బెనిఫిట్:benefit బెనిఫిట్స్:benefits`;
const SOFT = 'మీ:me ది:the ద:the ఏ:a ఎ:a ఇన్:in ఇఫ్:if ఆ:a బీ:be హి:he ఇన్‌:in'; // also Telugu words, so used only once a sentence is known to be English

const norm = w => w.replace(/\u200c|\u200d/g, '').replace(/ీ/g, 'ి').replace(/ూ/g, 'ు').replace(/ే/g, 'ె').replace(/ో/g, 'ొ').replace(/ఈ/g, 'ఇ').replace(/ఊ/g, 'ఉ').replace(/ఏ/g, 'ఎ').replace(/ఓ/g, 'ఒ').replace(/ళ/g, 'ల').replace(/ణ/g, 'న').replace(/ష/g, 'శ').replace(/థ/g, 'ద').replace(/మ్$/, 'ం').replace(/(్|ు)$/, '');
const table = s => new Map(s.split(/\s+/).map(x => x.split(':')).map(([k, v]) => [norm(k), v.replace('_', ' ')]));
const L = table(LOAN), E = table(ENG), S = table(SOFT);
E.delete(norm('తెలుగు'));
const COMMON = new Set([...L.values(), ...E.values(), ...S.values(), ...'pmmsy we they them his her been being after before into than then or as by an one two three four five lakh rupees aid subsidies fuel season net nets fisherman fishermen widow house education school children daughter death died missing papers paper proof link linked update updated change language english telugu forecast cyclone storm high low full half per year entitled list new old buy purchase motorised registered request draft yes no okay ready done received'.split(' ')].flatMap(x => x.toLowerCase().split(' ')));

const telugu = w => /[\u0C00-\u0C7F]/.test(w);
const split = t => t.trim().split(/\s+/).filter(Boolean);
const bare = w => w.replace(/[.,?!।"']/g, '');

// How much of a Telugu-recogniser sentence is really English.
export function weigh(text) {
  let en = 0, te = 0, loan = 0;
  for (const w of words(text)) {
    if (telugu(w)) { const k = norm(w); if (E.has(k)) en++; else if (L.has(k)) loan++; else if (!S.has(k)) te++; }
    else if (/[a-z]/.test(w)) { if ([...L.values()].includes(w)) loan++; else en++; }
  }
  return { en, te, loan, share: en / (en + te || 1) };
}
export const commonShare = text => { const w = words(text).filter(x => /[a-z]/.test(x)); return w.length ? w.filter(x => COMMON.has(x) || COMMON.has(x.replace(/s$/, ''))).length / w.length : 0; };

export function toEnglish(text) {
  const t = split(text).map(w => { if (!telugu(w)) return w; const k = norm(bare(w)); return E.get(k) || L.get(k) || S.get(k) || roman(w); }).join(' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/* ---- Telugu letters to everyday Tinglish spelling ---- */
const C = { క: 'k', ఖ: 'kh', గ: 'g', ఘ: 'gh', ఙ: 'ng', చ: 'ch', ఛ: 'ch', జ: 'j', ఝ: 'jh', ఞ: 'n', ట: 't', ఠ: 'th', డ: 'd', ఢ: 'dh', ణ: 'n', త: 't', థ: 'th', ద: 'd', ధ: 'dh', న: 'n', ప: 'p', ఫ: 'f', బ: 'b', భ: 'bh', మ: 'm', య: 'y', ర: 'r', ఱ: 'r', ల: 'l', ళ: 'l', వ: 'v', శ: 'sh', ష: 'sh', స: 's', హ: 'h' };
const V = { 'ా': 'aa', 'ి': 'i', 'ీ': 'ee', 'ు': 'u', 'ూ': 'oo', 'ృ': 'ru', 'ె': 'e', 'ే': 'e', 'ై': 'ai', 'ొ': 'o', 'ో': 'o', 'ౌ': 'au', '్': '' };
const I = { అ: 'a', ఆ: 'aa', ఇ: 'i', ఈ: 'ee', ఉ: 'u', ఊ: 'oo', ఋ: 'ru', ఎ: 'e', ఏ: 'e', ఐ: 'ai', ఒ: 'o', ఓ: 'o', ఔ: 'au' };
export function roman(word) {
  const s = [...word.replace(/\u200c|\u200d/g, '')]; let out = '';
  s.forEach((c, i) => {
    if (C[c]) out += C[c] + (V[s[i + 1]] === undefined ? 'a' : '');
    else if (V[c] !== undefined) out += V[c];
    else if (I[c]) out += I[c];
    else if (c === 'ం') out += /[పఫబభమవ]/.test(s[i + 1] || 'మ') ? 'm' : 'n';
    else if (c === 'ః') out += 'h';
    else out += c;
  });
  return out.length > 3 ? out.replace(/aa(?=$|[^a-z])/i, 'a').replace(/ee(?=$|[^a-z])/i, 'i').replace(/chch/, 'cch') : out;
}
export function toTinglish(text) {
  const t = split(text).map(w => { if (!telugu(w)) return w; const k = norm(bare(w)); return L.get(k) || E.get(k) || roman(w); }).join(' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// te and en are the two recognisers' sentences; either may be empty. prev is the language in use.
// text goes to the agent, show goes on screen. retry asks for another go with the Telugu recogniser.
export function decide({ te = '', en = '', confEn = 1, prev = 'te' }) {
  const E1 = en && { lang: detectLang(en, prev), text: en, show: en, ce: commonShare(en) };
  if (!te) {
    if (!E1) return null;
    if (E1.lang === 'en' && words(en).length > 1 && (confEn < 0.55 || E1.ce < 0.4)) return { retry: true };
    return { lang: E1.lang, text: en, show: en };
  }
  const a = weigh(te), n = a.en + a.te + a.loan;
  const latin = !telugu(te);
  const english = latin ? detectLang(te, prev) === 'en' : (a.en >= 2 && a.share >= (a.te > 1 ? 0.75 : 0.6)) || (a.en >= 1 && !a.te && n >= 2) || (n === 1 && a.en === 1 && prev === 'en')
    || (E1 && E1.lang === 'en' && E1.ce >= 0.8 && words(en).length >= 3 && a.share >= 0.3);
  if (english) { const t = E1 && E1.ce >= 0.4 ? en : latin ? te : toEnglish(te); return { lang: 'en', text: t, show: t }; }
  if (latin) return { lang: detectLang(te, prev), text: te, show: te };
  if (!a.te && !a.en && n) { const lang = prev; return { lang, text: te, show: lang === 'te' ? te : lang === 'en' ? (E1 ? en : toEnglish(te)) : toTinglish(te) }; } // only shared words, such as "diesel subsidy"
  // Spoken Tinglish and spoken Telugu sound the same. Someone reading English letters keeps them; mixed-in English words switch to them.
  const tl = prev === 'tl' || (a.en >= 2 && a.share >= 0.3);
  return { lang: tl ? 'tl' : 'te', text: te, show: tl ? toTinglish(te) : te };
}
