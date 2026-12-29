// Sample records and published scheme facts. Every person, number and payment below is invented.

export const PROFILES = [
  {
    id: 'ramesh', name: { te: 'రమేష్', en: 'Ramesh' }, place: { te: 'విశాఖపట్నం', en: 'Visakhapatnam' }, code: 'VSP', age: 42, colour: '#F2A65A',
    about: { te: 'మోటారు పడవ మత్స్యకారుడు', en: 'Motor boat fisher', tl: 'Motor boat fisher' },
    wants: { te: 'వేట నిషేధ భృతి రాలేదు', en: 'Ban aid has not arrived', tl: 'Ban aid raaledu' },
    boat: 'motor', boatNo: 'IND-AP-V5-MO-0000', kyc: false, seeded: true, fisherId: true, regCopy: true,
    docs: { aadhaar: 1, ration: 1, fisher: 1, passbook: 1, boatreg: 1, ekyc: 0, licence: 1, nominee: 1 },
    banAid: 'held', cover: 'active'
  },
  {
    id: 'lakshmi', name: { te: 'లక్ష్మి', en: 'Lakshmi' }, place: { te: 'కాకినాడ', en: 'Kakinada' }, code: 'KKD', age: 39, colour: '#F07A6A',
    about: { te: 'మోటారు పడవ యజమాని', en: 'Motor boat owner', tl: 'Motor boat owner' },
    wants: { te: 'డీజిల్ సబ్సిడీ కావాలి', en: 'Wants the diesel subsidy', tl: 'Diesel subsidy kaavali' },
    boat: 'motor', boatNo: 'IND-AP-K7-MO-0000', kyc: true, seeded: true, fisherId: true, regCopy: false,
    docs: { aadhaar: 1, ration: 1, fisher: 1, passbook: 1, boatreg: 0, ekyc: 1, licence: 1, nominee: 1 },
    banAid: 'paid', cover: 'active'
  },
  {
    id: 'srinivas', name: { te: 'శ్రీనివాస్', en: 'Srinivas' }, place: { te: 'మచిలీపట్నం', en: 'Machilipatnam' }, code: 'MTM', age: 47, colour: '#6CC3A0',
    about: { te: 'మోటారు పడవ మత్స్యకారుడు', en: 'Motor boat fisher', tl: 'Motor boat fisher' },
    wants: { te: 'ప్రమాద బీమా పునరుద్ధరణ', en: 'Accident insurance renewal', tl: 'Accident insurance renewal' },
    boat: 'motor', boatNo: 'IND-AP-M2-MO-0000', kyc: true, seeded: true, fisherId: true, regCopy: true,
    docs: { aadhaar: 1, ration: 1, fisher: 1, passbook: 1, boatreg: 1, ekyc: 1, licence: 1, nominee: 1 },
    banAid: 'paid', cover: 'due'
  }
];

export const SCHEMES = {
  ban: {
    name: { te: 'వేట నిషేధ కాల భృతి (మత్స్యకారుల సేవలో)', en: 'Sea fishing ban aid (Matsyakarula Sevalo)', tl: 'Ban period aid (Matsyakarula Sevalo)' },
    short: { te: 'వేట నిషేధ భృతి', en: 'Ban-period aid', tl: 'Ban period aid' },
    amount: { te: 'కుటుంబానికి ₹20,000', en: '₹20,000 per family', tl: 'Family ki ₹20,000' },
    docs: ['aadhaar', 'ration', 'fisher', 'passbook', 'boatreg', 'ekyc'],
    ask: ['boat', 'ekyc', 'bank'],
    sources: [
      ['Deccan Chronicle: 2026 ban dates, exclusions and e-KYC rule', 'https://www.deccanchronicle.com/southern-states/andhra-pradesh/andhra-government-imposes-seasonal-marine-fishing-ban-for-resource-conservation-1950199'],
      ['Private scheme guide: age, ID and documents', 'https://www.govtschemes.in/node/73825']
    ]
  },
  diesel: {
    name: { te: 'పడవ డీజిల్ సబ్సిడీ', en: 'Boat diesel subsidy', tl: 'Boat diesel subsidy' },
    short: { te: 'డీజిల్ సబ్సిడీ', en: 'Diesel subsidy', tl: 'Diesel subsidy' },
    amount: { te: 'లీటరుకు ₹9', en: '₹9 per litre', tl: 'Litre ki ₹9' },
    docs: ['aadhaar', 'fisher', 'passbook', 'boatreg', 'licence'],
    ask: ['boat', 'regcopy'],
    sources: [['Devdiscourse: ₹9 per litre, continued in 2026-27', 'https://www.devdiscourse.com/article/headlines/3914134-fishing-ban-period-relief-andhra-cm-disburses-rs-262-crore']]
  },
  insurance: {
    name: { te: 'ప్రమాద బీమా (PMMSY)', en: 'Accident insurance (PMMSY)', tl: 'Accident insurance (PMMSY)' },
    short: { te: 'ప్రమాద బీమా', en: 'Accident insurance', tl: 'Accident insurance' },
    amount: { te: '₹5 లక్షల వరకు', en: 'Up to ₹5 lakh', tl: '₹5 lakh varaku' },
    docs: ['aadhaar', 'fisher', 'passbook', 'nominee'],
    ask: ['accident', 'active'],
    sources: [['National Fisheries Development Board: insurance rules 2024-25', 'https://nfdb.gov.in/PDF/GAIS_SOP_From2024to2025.pdf']]
  },
  gear: {
    name: { te: 'పడవ, వల సబ్సిడీ', en: 'Boat and net subsidy', tl: 'Boat, net subsidy' },
    short: { te: 'పడవ, వల సబ్సిడీ', en: 'Boat and net subsidy', tl: 'Boat, net subsidy' },
    amount: { te: 'శాతం ఆఫీసులో అడగండి', en: 'Ask the office for the current percentage', tl: 'Percentage office lo adagandi' },
    docs: ['aadhaar', 'fisher', 'passbook', 'boatreg'],
    ask: ['regcopy'],
    sources: [['The Hans India, August 2026', 'https://www.thehansindia.com/andhra-pradesh/fishermen-safety-govt-priority-minister-1108473']]
  },
  kcc: {
    name: { te: 'మత్స్యకారుల కిసాన్ క్రెడిట్ కార్డు', en: 'Kisan Credit Card for fishers', tl: 'Fishers ki Kisan Credit Card' },
    short: { te: 'కిసాన్ క్రెడిట్ కార్డు', en: 'Kisan Credit Card', tl: 'Kisan Credit Card' },
    amount: { te: '₹5 లక్షల వరకు రుణం', en: 'Loan of up to ₹5 lakh', tl: '₹5 lakh varaku loan' },
    docs: ['aadhaar', 'fisher', 'passbook', 'boatreg'],
    ask: ['bank'],
    sources: [['PIB, July 2025', 'https://pib.gov.in/PressReleasePage.aspx?PRID=2149639']]
  }
};

export const DOCS = {
  aadhaar: { te: 'ఆధార్ కార్డు', en: 'Aadhaar card' },
  ration: { te: 'రేషన్ కార్డు', en: 'Family (ration) card' },
  fisher: { te: 'మత్స్యకార గుర్తింపు కార్డు', en: 'Fisher ID card' },
  passbook: { te: 'బ్యాంకు పాస్‌బుక్', en: 'Bank passbook' },
  boatreg: { te: 'తాజా పడవ రిజిస్ట్రేషన్ కాపీ', en: 'Updated boat registration copy' },
  ekyc: { te: 'e-KYC పూర్తయిన రుజువు', en: 'Proof that e-KYC is done', tl: 'e-KYC ayina proof' },
  licence: { te: 'వేట లైసెన్స్', en: 'Fishing licence' },
  nominee: { te: 'నామినీ వివరాలు', en: 'Nominee details', tl: 'Nominee vivaralu' }
};

export const BOATS = {
  motor: { te: 'మోటారు పడవ', en: 'Motor boat', tl: 'Motor boat' },
  mech: { te: 'పెద్ద మెకనైజ్డ్ బోటు', en: 'Large mechanised boat', tl: 'Pedda mechanised boat' },
  none: { te: 'మోటారు లేని పడవ', en: 'Boat without a motor', tl: 'Motor leni padava' }
};


const next = (m, d, now) => { const x = new Date(now.getFullYear(), m, d); if (x < new Date(now.getFullYear(), now.getMonth(), now.getDate())) x.setFullYear(x.getFullYear() + 1); return x; };
const monthly = (d, now) => { const x = new Date(now.getFullYear(), now.getMonth(), d); if (x < new Date(now.getFullYear(), now.getMonth(), now.getDate())) x.setMonth(x.getMonth() + 1); return x; };
export function deadlines(now = new Date()) {
  return [
    { id: 'kyc', date: next(3, 5, now), t: { te: 'e-KYC పునరుద్ధరణ గడువు', en: 'e-KYC renewal deadline', tl: 'e-KYC renewal deadline' }, n: { te: 'యాప్ సూచించిన తేదీ. అధికారిక గడువు సచివాలయంలో అడగండి.', en: 'Date suggested by this app. Ask the Sachivalayam for the official deadline.', tl: 'Ee date app suggest chesindi. Official deadline Sachivalayam lo adagandi.' } },
    { id: 'ban', date: next(3, 15, now), t: { te: 'సముద్ర వేట నిషేధం మొదలు', en: 'Sea fishing ban starts', tl: 'Samudra veta ban start' }, n: { te: '61 రోజులు, జూన్ 14 వరకు', en: '61 days, until 14 June', tl: '61 rojulu, June 14 varaku' } },
    { id: 'enum', date: next(3, 17, now), t: { te: 'పడవలు, సిబ్బంది లెక్కింపు', en: 'Boat and crew count at landing centres', tl: 'Boats, crew lekkimpu' }, n: { te: '2026లో ఏప్రిల్ 17న జరిగింది. ఈసారి తేదీ నిర్ధారించుకోండి.', en: 'Held on 17 April in 2026. Confirm this year’s date.', tl: '2026 lo April 17 na jarigindi. Ee sari date confirm chesukondi.' } },
    { id: 'ins', date: next(4, 31, now), t: { te: 'ప్రమాద బీమా సంవత్సరం ముగింపు', en: 'Accident insurance year ends', tl: 'Accident insurance year mugimpu' }, n: { te: '2024-25 నిబంధనల ప్రకారం జూన్ 1 నుంచి మే 31', en: 'Runs 1 June to 31 May under the 2024-25 rules', tl: '2024-25 rules prakaram June 1 nunchi May 31' } },
    { id: 'diesel', date: monthly(5, now), t: { te: 'డీజిల్ సబ్సిడీ క్లెయిమ్ సమయం', en: 'Diesel subsidy claim window', tl: 'Diesel subsidy claim time' }, n: { te: 'గత నెల డీజిల్ బిల్లులు ఇవ్వండి. తేదీ యాప్ సూచించింది.', en: 'Hand in last month’s fuel bills. Date suggested by this app.', tl: 'Last month diesel bills ivvandi. Date app suggest chesindi.' } },
    { id: 'inspect', date: next(5, 8, now), t: { te: 'పడవ భద్రతా తనిఖీ', en: 'Boat safety inspection', tl: 'Boat safety inspection' }, n: { te: 'జాకెట్లు, ఇంజన్, GPS, రేడియో చూడండి. తేదీ యాప్ సూచించింది.', en: 'Check jackets, engine, GPS and radio. Date suggested by this app.', tl: 'Jackets, engine, GPS, radio check cheyandi. Date app suggest chesindi.' } },
    { id: 'end', date: next(5, 14, now), t: { te: 'వేట నిషేధం చివరి రోజు', en: 'Last day of the fishing ban', tl: 'Ban chivari roju' }, n: { te: 'వెళ్లే ముందు పడవ, పత్రాలు సిద్ధం చేయండి', en: 'Get the boat and papers ready', tl: 'Boat, papers ready cheyandi' } }
  ];
}

// Tap-to-try questions on the first screen.
export const SAMPLES = {
  te: ['నాకు వేట నిషేధ భృతి రాలేదు', 'ఈ రోజు వేటకు వెళ్లవచ్చా?', 'మత్స్యకార పింఛన్ ఎంత?', 'పడవకు రుణం కావాలి'],
  tl: ['Naaku ban aid dabbulu raaledu', 'Ee roju veta ki vellacha?', 'Fisher pension entha?', 'Boat ki loan kaavali'],
  en: ['I have not received my ban aid', 'Can I go fishing today?', 'How much is the fisher pension?', 'I need a loan for my boat']
};
