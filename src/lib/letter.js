// Writes the pre-filled English letter and its short Telugu summary.
import { SCHEMES, DOCS, BOATS } from './data.js';

const EN = {
  papers: 'Some of my papers are not ready yet. Please tell me the last date to submit them and keep my request open until then.',
  ekyc: 'My record shows that e-KYC is pending. Please help me complete the e-KYC and release the pending payment.',
  bank: 'My bank account does not appear to be linked to my Aadhaar for direct benefit transfer. Please update the link using the attached passbook copy.',
  boatmismatch: 'The type of boat on my record does not match the boat I use. Please verify and correct the boat details.',
  regcopy: 'My file does not have the updated copy of my boat registration. Please accept the updated copy and continue processing my request.',
  trace: 'I could not find an error in my details. Please check the payment and tell me in writing where it stands.',
  paid: 'My record shows the aid as paid. Please confirm the date and the account it was sent to.',
  clarify: 'I am not sure whether my boat type qualifies under this scheme. Please confirm my eligibility in writing.',
  claim: 'An accident has taken place. Please register this intimation and tell me the claim papers I must submit.',
  renew: 'Please include me in the accident insurance cover for the new policy year. My details and documents are attached.',
  apply: 'I request you to consider my application. My details and documents are attached.'
};
const TE = {
  papers: 'లేని పత్రాలు ఇవ్వడానికి గడువు చెప్పాలని కోరుతున్నారు.',
  ekyc: 'e-KYC పూర్తి చేసి, ఆగిన డబ్బులు విడుదల చేయాలని కోరుతున్నారు.',
  bank: 'బ్యాంకు ఖాతాను ఆధార్‌తో జత చేయాలని కోరుతున్నారు.',
  boatmismatch: 'రికార్డులో పడవ వివరాలు సరిచేయాలని కోరుతున్నారు.',
  regcopy: 'తాజా పడవ రిజిస్ట్రేషన్ కాపీ తీసుకుని దరఖాస్తు కొనసాగించాలని కోరుతున్నారు.',
  trace: 'చెల్లింపు ఎక్కడ ఆగిందో రాతపూర్వకంగా చెప్పాలని కోరుతున్నారు.',
  paid: 'డబ్బులు ఏ తేదీన, ఏ ఖాతాలో జమయ్యాయో చెప్పాలని కోరుతున్నారు.',
  clarify: 'ఈ పథకానికి అర్హత ఉందో లేదో రాతపూర్వకంగా చెప్పాలని కోరుతున్నారు.',
  claim: 'జరిగిన ప్రమాదాన్ని నమోదు చేసి, క్లెయిమ్ పత్రాలు చెప్పాలని కోరుతున్నారు.',
  renew: 'కొత్త సంవత్సరానికి ప్రమాద బీమాలో చేర్చాలని కోరుతున్నారు.',
  apply: 'దరఖాస్తును పరిశీలించాలని కోరుతున్నారు.'
};
const SUBJECT = { papers: 'time to submit pending papers', ekyc: 'completion of e-KYC and release of payment', bank: 'linking of bank account to Aadhaar', boatmismatch: 'correction of boat details', regcopy: 'updated boat registration copy', trace: 'payment status', paid: 'payment confirmation', clarify: 'confirmation of eligibility', claim: 'accident intimation', renew: 'renewal for the new policy year', apply: 'application' };

export function writeLetter(p, r, now = new Date()) {
  const s = SCHEMES[r.scheme], have = r.docs.filter(d => d.have).map(d => DOCS[d.id].en), miss = r.docs.filter(d => !d.have).map(d => DOCS[d.id].en);
  const boat = r.scheme === 'insurance' ? '' : `\nBoat: ${BOATS[r.boat].en}, registration ${p.boatNo}`;
  const about = r.goal === 'missing' && r.scheme === 'ban' ? 'I have not received the Rs 20,000 fishing ban aid for my family for the 2026 ban period.\n\n' : '';
  return {
    en: `Date: ${now.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}

To
The Fisheries Officer
${p.place.en}, Andhra Pradesh

Subject: ${s.name.en}: ${r.issues.map(i => SUBJECT[i]).join('; ')}

Respected Sir/Madam,

My name is ${p.name.en}, age ${p.age}, a fisher from ${p.village ? p.village + ', ' : ''}${p.place.en}.${boat}

${about}${r.issues.map(i => EN[i]).join('\n\n')}

Attached: ${have.join(', ')}.${miss.length ? `\nTo follow: ${miss.join(', ')}.` : ''}

Please give me a receipt for this request.

Yours faithfully,
${p.name.en}
Signature: ____________    Mobile: ____________`,
    te: `${p.name.te} (${p.place.te}) ${s.short.te} గురించి మత్స్యశాఖ అధికారికి రాసిన అభ్యర్థన. ${r.issues.map(i => TE[i]).join(' ')}`
  };
}
