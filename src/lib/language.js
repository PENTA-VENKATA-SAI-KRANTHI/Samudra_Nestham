// Works out which of the three styles a sentence is in, so the reply can mirror it.
// 'te' = Telugu script, 'en' = English, 'tl' = Tinglish (Telugu in English letters, or both scripts mixed).

const NEUTRAL = new Set('ekyc kyc id gps sms otp aadhaar aadhar ok ban period status subsidy diesel insurance payment pmmsy vhf motor boat mechanised registration copy card aid accident renewal scheme bank account link online'.split(' '));

const TINGLISH = new Set(`naa na naaku naku nenu maa maaku maku meeru miru mee mi meeku enti emiti emi em enduku ela eppudu ekkada evaru entha enni yela yeppudu yekkada
undi unda unnadi unnayi unnaya undha ledu ledhu leda ledha kadu kaadu kada avunu avnu haa haan sare sari kavali kaavali kavala cheyali cheyyali cheyandi cheyyandi chey cheppu cheppandi chudu chudandi choodandi chusi
dabbu dabbulu dabulu paisalu padava boatu vala chepa chepalu veta samudram samudramlo gaali alalu raledu raaledu raledhu vachindi vachinda vachaya vastundi vasthundi vastayi ravali kaledu kaaledu ayyindi ayindi ayipoyindi aipoyindi chesanu chesa chesam cheyaledu cheyyaledu
telidu teliyadu telusu ikkada akkada idi adi ee aa inka kuda kooda mariyu kani kaani ante anta aithe ayite vaddu oddu tarvata taruvata malli malla repu ivala ivvala ninna roju vellacha vellocha vellali pattukuni rayandi rayi raasi pampu pampandi garu andi amma anna namaskaram dhanyavadalu gurinchi kosam valla nunchi nundi pramadam bheema bhima pathakam pathakalu arhata patralu`.split(/\s+/));

// English words that Telugu speech recognisers write in Telugu letters.
const EN_IN_TELUGU = new Set('చెక్ మై ఐ ఈజ్ ఇస్ ది వాట్ వై హౌ వేర్ వెన్ మనీ నాట్ హావ్ హాజ్ హాస్ రిసీవ్డ్ ఎలిజిబిలిటీ ఎలిజిబిలిటి ఎలిజిబుల్ ఫర్ ప్లీజ్ అండ్ యు యువర్ కెన్ డు వాంట్ నీడ్ కం నో ఎస్ యెస్ అప్లై రెన్యూ ఆర్ ఆమ్ టు మి గివ్ టెల్ అబౌట్ మీ'.split(' '));

export const words = t => t.toLowerCase().replace(/e[\s-]?kyc|ఈ[\s-]?కేవైసీ|ఇ[\s-]?కేవైసీ/g, 'ekyc').replace(/[^\p{L}\p{M}\p{N}₹]+/gu, ' ').trim().split(' ').filter(Boolean);

const tinglishWord = w => TINGLISH.has(w) || (w.length > 4 && /(aledu|andi|unnay|tundi|thundi|taru|taaru|unnanu|aali|ledhu|kavali|lekapo|inda|undha)$/.test(w));

export function detectLang(text, previous = 'te') {
  const ws = words(text);
  const telugu = ws.filter(w => /[\u0C00-\u0C7F]/.test(w));
  const latin = ws.filter(w => /[a-z]/.test(w) && !NEUTRAL.has(w));
  if (telugu.length) {
    if (latin.length >= 1) return 'tl';
    const strong = telugu.filter(w => EN_IN_TELUGU.has(w) && w !== 'మీ').length;
    return strong >= 2 && strong / telugu.length >= 0.4 ? 'en' : 'te';
  }
  if (!latin.length) return previous; // "e-KYC" or "diesel subsidy" alone says nothing about style
  const tl = latin.filter(tinglishWord).length;
  if (tl / latin.length >= 0.2) return 'tl';
  if (latin.length === 1 && /^(ok|okay|yes|no|yeah|hi|hello)$/.test(latin[0])) return latin[0] === 'yes' || latin[0] === 'no' ? (previous === 'te' ? 'en' : previous) : previous;
  return 'en';
}

export const pick = (o, lang) => (typeof o === 'string' ? o : o?.[lang] ?? o?.en ?? '');
