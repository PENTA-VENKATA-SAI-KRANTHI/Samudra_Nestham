import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { PLACES } from '../lib/places.js';
import { BLANK, PAPERS, check, digits, sampleForm } from '../lib/profile.js';
import { PROFILES, BOATS, DOCS } from '../lib/data.js';
import { pick } from '../lib/language.js';
import { tr } from './ui.jsx';

const Box = ({ t, err, children }) => <label className="block font-semibold text-hi">{t}<span className="mt-1 block">{children}</span>{err && <span role="alert" className="mt-1 block text-[0.9375rem] font-semibold text-coral">{err}</span>}</label>;
const Pick = ({ t, v, set, xs }) => <fieldset><legend className="mb-1 font-semibold text-hi">{t}</legend><div className="flex flex-wrap gap-2">{xs.map(([k, n]) => <button type="button" key={k} aria-pressed={v === k} onClick={() => set(k)} className={`min-h-12 flex-1 rounded-xl border px-3 py-1.5 text-[1rem] leading-tight font-semibold ${v === k ? 'border-silver bg-silver text-navy' : 'border-silver/60 bg-foam text-hi'}`}>{n}</button>)}</div></fieldset>;

export default function ProfileForm({ l, form, phone, save, label }) {
  const [f, setF] = useState(form || BLANK), [tried, setTried] = useState(false), up = o => setF(x => ({ ...x, ...o })), bad = tried ? check(f) : {}, t = (...a) => tr(l, ...a);
  const field = k => ({ id: `f-${k}`, value: f[k], onChange: e => up({ [k]: e.target.value }), className: `field ${bad[k] ? '!border-coral' : ''}`, 'aria-invalid': !!bad[k] || undefined });
  const go = e => { e.preventDefault(); const b = Object.keys(check(f)); setTried(true); if (b.length) return document.getElementById(`f-${b[0]}`)?.focus(); save(f); };
  return (
    <form onSubmit={go} noValidate className="grid gap-6">
      <div className="rounded-xl bg-foam p-3"><p className="mb-2 text-[0.9375rem] text-soft">{t('సమీక్షకులకు: నమూనా వివరాలు నింపండి', 'For reviewers: fill in a sample fisher', 'Reviewers kosam: sample details nimpandi')}</p><div className="flex flex-wrap gap-2">{PROFILES.map(p => <button type="button" data-sample={p.id} key={p.id} onClick={() => { setF(sampleForm(p.id, phone)); setTried(false); }} className="min-h-11 flex-1 rounded-xl border border-silver/60 px-3 py-1 text-[0.9375rem] leading-tight font-semibold text-hi hover:bg-foam">{pick(p.name, l)}<span className="block text-[0.875rem] font-normal text-soft">{pick(p.wants, l)}</span></button>)}</div></div>
      <section className="grid gap-4 sm:grid-cols-2">
        <Box t={t('పేరు', 'Name', 'Peru')} err={bad.name && t('పేరు రాయండి', 'Enter your name', 'Peru raayandi')}><input autoComplete="off" maxLength={40} {...field('name')} /></Box>
        <Box t={t('వయసు', 'Age', 'Age')} err={bad.age && t('16 నుంచి 100 మధ్య వయసు రాయండి', 'Enter an age from 16 to 100', '16 nunchi 100 madhya age raayandi')}><input inputMode="numeric" maxLength={3} {...field('age')} /></Box>
        <Box t={t('తీర జిల్లా', 'Coastal district', 'Coastal district')} err={bad.place && t('జిల్లా ఎంచుకోండి', 'Choose your district', 'District select cheyandi')}><select {...field('place')}><option value="">{t('ఎంచుకోండి', 'Choose', 'Select')}</option>{Object.entries(PLACES).map(([k, x]) => <option key={k} value={k}>{l === 'te' ? x.te : x.en}</option>)}</select></Box>
        <Box t={t('గ్రామం లేదా హార్బర్', 'Village or harbour', 'Village leda harbour')}><input autoComplete="off" maxLength={40} {...field('village')} /></Box>
      </section>
      <section className="grid gap-4">
        <Pick t={t('పడవ రకం', 'Boat type', 'Boat type')} v={f.boat} set={boat => up({ boat })} xs={Object.entries(BOATS).map(([k, x]) => [k, pick(x, l)])} />
        {f.boat !== 'none' && <Box t={t('పడవ రిజిస్ట్రేషన్ నంబరు', 'Boat registration number', 'Boat registration number')} err={bad.boatNo && t('రిజిస్ట్రేషన్ నంబరు రాయండి', 'Enter the registration number', 'Registration number raayandi')}><input autoComplete="off" autoCapitalize="characters" maxLength={24} placeholder="IND-AP-V5-MO-0000" {...field('boatNo')} /></Box>}
      </section>
      <section className="grid gap-4">
        <Pick t={t('ఆధార్', 'Aadhaar', 'Aadhaar')} v={f.aadhaar} set={aadhaar => up({ aadhaar })} xs={[['linked', t('బ్యాంకుతో జతైంది', 'Linked to bank', 'Bank tho link ayindi')], ['have', t('ఉంది, జత కాలేదు', 'Have it, not linked', 'Undi, link avvaledu')], ['no', t('లేదు', 'Do not have it', 'Ledu')]]} />
        <Pick t="e-KYC" v={f.ekyc} set={ekyc => up({ ekyc })} xs={[['done', t('పూర్తయింది', 'Complete', 'Complete ayindi')], ['pending', t('పెండింగ్', 'Pending', 'Pending')]]} />
        <Pick t={t('రేషన్ లేదా ఫ్యామిలీ కార్డు', 'Ration or family card', 'Ration leda family card')} v={f.ration} set={ration => up({ ration })} xs={[['yes', t('ఉంది', 'Have it', 'Undi')], ['no', t('లేదు', 'Do not have it', 'Ledu')]]} />
        <Pick t={t('2026 వేట నిషేధ భృతి', '2026 ban-period aid', '2026 ban period aid')} v={f.banAid} set={banAid => up({ banAid })} xs={[['paid', t('వచ్చింది', 'Received', 'Vachindi')], ['held', t('రాలేదు', 'Not received', 'Raaledu')]]} />
        <fieldset><legend className="mb-1 font-semibold text-hi">{t('మీ దగ్గర ఉన్న పత్రాలు', 'Papers you have', 'Mee daggara unna papers')}</legend><div className="grid gap-x-4 sm:grid-cols-2">{PAPERS.map(k => { const on = f.papers.includes(k); return <button type="button" key={k} role="checkbox" aria-checked={on} onClick={() => up({ papers: on ? f.papers.filter(x => x !== k) : [...f.papers, k] })} className="flex min-h-12 items-center gap-3 text-left"><span className={`grid size-7 shrink-0 place-items-center rounded-md border-2 ${on ? 'border-teal bg-act text-white' : 'border-silver'}`}>{on && <Check size={19} strokeWidth={3} aria-hidden="true" />}</span>{pick(DOCS[k], l)}</button>; })}</div></fieldset>
        <p className="text-[0.9375rem] text-soft">{t('ఆధార్ నంబరు అడగం, ఇవ్వకండి.', 'We never ask for your Aadhaar number.', 'Aadhaar number adagamu, ivvakandi.')}</p>
      </section>
      <section className="grid gap-4 rounded-xl border border-coral/50 bg-coral-l p-4 sm:grid-cols-2">
        <h3 className="text-lg font-bold text-hi sm:col-span-2">{t('SOS కోసం అత్యవసర కాంటాక్ట్', 'Emergency contact for SOS', 'SOS kosam emergency contact')}</h3>
        <Box t={t('పేరు', 'Name', 'Peru')} err={bad.kinName && t('పేరు రాయండి', 'Enter a name', 'Peru raayandi')}><input autoComplete="off" maxLength={40} {...field('kinName')} /></Box>
        <Box t={t('ఫోన్ నంబరు (+91)', 'Phone number (+91)', 'Phone number (+91)')} err={bad.kinPhone && t('10 అంకెల మొబైల్ నంబరు రాయండి', 'Enter a 10-digit mobile number', '10 digit mobile number raayandi')}><input type="tel" inputMode="numeric" autoComplete="off" {...field('kinPhone')} onChange={e => up({ kinPhone: digits(e.target.value) })} /></Box>
      </section>
      <button data-save className="btn btn-main min-h-14 text-lg">{label}<ArrowRight size={20} aria-hidden="true" /></button>
      <p className="text-[0.9375rem] text-soft">{t('వివరాలు ఈ పరికరంలోనే ఉంటాయి.', 'These details stay on this device.', 'Ee details ee phone lone untayi.')}</p>
    </form>
  );
}
