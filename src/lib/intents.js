// Intent parser. Rules run first because scheme answers must be exact and explainable.
// Anything it cannot place goes to the optional language model in llm.js.
import { words } from './language.js';
import { findScheme } from './library.js';

const RX = {
  sos: /\bsos\b|mayday|sinking|drown|munigi|muniguth|munuguth|kapadandi|help me at sea|మునిగి|మునుగు|కాపాడండి|ఎస్ఓఎస్/i,
  accident: /accident happen|had an accident|injured|gayam|gaayam|chanipoy|died|death claim|గాయం|గాయప|చనిపో|ప్రమాదం జరిగ/i,
  insurance: /insur|bh?eema|\bbima\b|బీమా|భీమా|ఇన్సూరె|ఇన్సురె|ఇన్షూరె/i,
  diesel: /d[ie]+[sz]e?l|\bfuel subsid|డీజిల్|డీజల్|డిజిల్|డీసెల్/i,
  ban: /\bban\b|matsyakar\w* sev|nishedh|20,?000|20 ?vel|iravai vel|బ్యాన్|బాన్ |నిషేధ|మత్స్యకారుల సేవలో|మత్స్యకార భరోసా|ఇరవై వేల|భృతి/i,
  money: /money|payment|dabb?ul?u?|paisal|amount|credited|డబ్బు|పైసలు|మనీ|పేమెంట్|సొమ్ము/i,
  missing: /not (come|received|arrived|credited|got)|n[o']t (yet )?(come|receive|get|got|arrive)|haven'?t|didn'?t|missing|where is|stuck|pending|raa?ledh?u|raa?le\b|padaledh?u|jama kaledh?u|enduku|రాలేదు|రాలే|పడలేదు|జమ కాలేదు|అందలేదు|ఆగిపో|ఎందుకు|నాట్ రిసీవ్డ్|నాట్ కం/i,
  status: /status|stetas|\bmy cases?\b|case (enti|ela|ekkada|number)|track|స్టేటస్|స్థితి|ఎక్కడి వరకు|నా కేసు/i,
  weather: /weather|\bwind|\bwaves?\b|\bsail|go (out )?(to|fishing)|safe to|gaali|\balalu|toofan|tufan|cyclone|vatavaran|vellacha|vellocha|వాతావరణ|వెదర్|గాలి|అలలు|తుఫాను|వెళ్లవచ్చా|వెళ్లొచ్చా|వెళ్ళొచ్చా|వెళ్ళవచ్చా|వేటకు వెళ్/i,
  remind: /remind|deadline|last date|gadu?vu|gurthu|రిమైండ|గడువు|చివరి తేదీ|గుర్తు చే/i,
  docs: /document|papers?\b|patral|pathral|పత్రా|డాక్యుమెం|కాగితా/i,
  mydocs: /(check|scan|upload|verify|read) (my |the |naa )?(document|paper)|(na|naa|naaku|maa) (documents?|papers|patralu|pathralu) (check|chud|chood|choos|scan|upload)|(document|patral\w*|papers?) (check|scan|upload) chey|నా (పత్రాలు|పత్రాలను|డాక్యుమెంట్స్|డాక్యుమెంట్లు) (చూడ|చూసి|సరిచూడ|చెక్|పరిశీలి|స్కాన్)|(పత్రాలు|డాక్యుమెంట్స్) (అప్‌?లోడ్|స్కాన్|చెక్)|చెక్ మై డాక్యుమెం/i,
  ekyc: /\bekyc\b|కేవైసీ/i,
  submit: /where.*(submit|go|give)|ekkada (ivv|submit|vell|vel)|sachivalayam|ఎక్కడ (ఇవ్వ|సమర్ప|వెళ్)|సచివాలయ/i,
  schemes: /scheme|pathak|benefit|subsid|పథక|స్కీమ్|సబ్సిడీ|ప్రయోజన/i,
  hello: /^(hi|hello|hey|namaste|namaskaram|నమస్తే|నమస్కారం|హలో|హాయ్)\b|^(నమస్తే|నమస్కారం|హలో|హాయ్)/i,
  thanks: /thank|dhanya|థాంక్|ధన్యవాద/i,
  help: /what can you|help|sahay|sahaay|em cheyagal|సహాయం|ఏం చేయగల|ఏమి చేయగల/i,
  again: /repeat|say again|malli cheppu|malli cheppandi|once more|మళ్లీ చెప్ప|మళ్ళీ చెప్ప/i
};

const GENERIC = /scheme|pathak|benefit|subsid|పథక|స్కీమ్|సబ్సిడీ|ప్రయోజన|^(what|which|tell|about|there|show|list|have|government|govt|avail|available|eligible|apply|does|fisher|fishermen|fishing|please|give|many|need|want|this|that|your|with|from|gurinchi|cheppandi|cheppu|unnayi|unnai|emiti|enti|kaavali|kavali|naaku|naku|meeku|anni|evi|prabhutva|matsyakarula|vastayi|vartistayi|ప్రభుత్వ|గురించి|చెప్పండి|చెప్పు|ఉన్నాయి|ఏమిటి|ఏంటి|కావాలి|నాకు|మాకు|ఏమున్నాయి|అన్ని|వస్తాయి|మత్స్యకార.*|ఇంకా|వర్తిస్తాయి)$/i;
export function parseIntent(raw) {
  const t = ' ' + words(raw).join(' ') + ' ', s = raw.trim(), has = k => RX[k].test(t) || RX[k].test(s);
  const lib = findScheme(t) || findScheme(s);
  const scheme = lib && ['pmsby', 'pmjjby', 'boatins', 'gear'].includes(lib.id) ? null : has('insurance') ? 'insurance' : has('diesel') ? 'diesel' : has('ban') ? 'ban' : null;
  if (has('sos')) return { name: 'sos' };
  if (has('mydocs')) return { name: 'mydocs', scheme };
  if (has('again')) return { name: 'again' };
  if (has('accident')) return { name: 'claim', scheme: 'insurance' };
  if (!scheme && !lib && has('weather')) return { name: 'weather' };
  if (!lib && has('remind')) return { name: 'reminders', scheme };
  if (scheme && has('docs')) return { name: 'docs', scheme };
  if (scheme && has('missing')) return { name: 'missing', scheme };
  if (scheme && has('status')) return { name: 'status', scheme };
  if (scheme) return { name: 'check', scheme };
  if (lib) return { name: 'lib', id: lib.id };
  if (has('money') && has('missing')) return { name: 'missing', scheme: 'ban' };
  if (has('ekyc')) return { name: 'ekyc' };
  if (has('status')) return { name: 'status' };
  if (has('docs')) return { name: 'docs' };
  if (has('submit')) return { name: 'submit' };
  // "Which schemes are there?" gets the list. A scheme named in words we do not know is a real question, so it goes to the web search.
  if (has('schemes')) return { name: words(raw).some(w => w.length > 3 && !GENERIC.test(w)) ? 'unknown' : 'schemes' };
  if (has('thanks')) return { name: 'thanks' };
  if (has('hello')) return { name: 'hello' };
  if (has('help')) return { name: 'help' };
  return { name: 'unknown' };
}

const YES = new Set('yes yeah yep yup ok okay sure correct right done confirm confirmed avunu avnu haa haan ha sare sari undi unnadi undhi ayindi ayyindi ayipoyindi aipoyindi chesanu chesam cheyandi cheyyandi cheyi kavali rayandi linked అవును ఔను ఆ హా సరే సరి ఉంది ఉన్నాయి అయ్యింది అయింది అయిపోయింది చేశాను చేసాను చేశాం చేయండి చెయ్యండి రాయండి కావాలి కరెక్ట్ ఎస్ యెస్ ఓకే నిర్ధారిస్తున్నాను'.split(' '));
const NO = new Set('no nope not never later pending ledu ledhu ledandi kadu kaadu kaledu kaaledu kaledhu cheyaledu cheyyaledu cheyaledhu vaddu oddu tarvata taruvata avvaledu isnt hasnt dont లేదు లేదండి కాదు కాలేదు అవ్వలేదు అవలేదు చేయలేదు చెయ్యలేదు చేయించలేదు వద్దు తర్వాత తరువాత పెండింగ్ నో'.split(' '));
const UNSURE = /don'?t know|not sure|no idea|maybe|telidh?u|teli[yv]a|teliyadh?u|gurthu ledh?u|తెలియదు|తెలీదు|తెలియడం|గుర్తు లేదు|గుర్తులేదు|ఖచ్చితంగా/i;

export function parseYesNo(raw) {
  if (UNSURE.test(raw)) return 'unsure';
  const ws = words(raw.replace(/n't\b/gi, ' not'));
  if (ws.some(w => NO.has(w))) return 'no'; // "e-KYC avvaledu, sare" is a no
  if (ws.some(w => YES.has(w))) return 'yes';
  return null;
}

export function parseBoat(raw) {
  const s = ' ' + words(raw).join(' ') + ' ';
  if (/without (a |any )?(motor|engine)|no (motor|engine)|non ?motor|motor led|motor leni|engine led|engine leni|country boat|\btheppa|\bteppa|nava\b|(మోటారు|మోటార్|ఇంజిన్|ఇంజన్) ?(లేని|లేదు)|తెప్ప|నాటు పడవ/i.test(s)) return 'none';
  if (/mechani|trawl|large|big|pedda|మెకనై|ట్రాల|పెద్ద/i.test(s)) return 'mech';
  if (/motor|engine|fib(re|er)|మోటార|మోటర్|ఇంజిన్|ఇంజన్|ఫైబర్/i.test(s)) return 'motor';
  if (UNSURE.test(raw)) return 'unsure';
  return null;
}
