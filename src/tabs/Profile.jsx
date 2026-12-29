import { useState } from 'react';
import { CircleHelp, LogOut, Pencil, RotateCcw } from 'lucide-react';
import ProfileForm from '../components/ProfileForm.jsx';
import { BOATS, DOCS } from '../lib/data.js';
import { pick } from '../lib/language.js';
import { tr } from '../components/ui.jsx';
import { Langs } from './Onboard.jsx';

export default function Profile({ go, s, set, p, l, saveForm, notify, logout, reset }) {
  const [edit, setEdit] = useState(false), [ask, setAsk] = useState(false), t = (...a) => tr(l, ...a);
  if (edit) return <div className="panel mx-auto max-w-3xl p-4 sm:p-6"><div className="mb-5 flex items-center gap-3"><h2 className="flex-1 text-2xl font-bold text-hi">{t('వివరాలు మార్చండి', 'Edit details', 'Details edit')}</h2><button className="btn btn-line" onClick={() => setEdit(false)}>{t('రద్దు', 'Cancel', 'Cancel')}</button></div><ProfileForm l={l} form={s.form} phone={s.phone} label={t('మార్పులు సేవ్ చేయండి', 'Save changes', 'Changes save')} save={f => { saveForm(f); setEdit(false); notify(t('వివరాలు సేవ్ అయ్యాయి', 'Details saved', 'Details save ayyayi')); }} /></div>;
  const miss = Object.keys(p.docs).filter(d => !p.docs[d] && !(d === 'ekyc')).map(d => pick(DOCS[d], l)).join(', ');
  const rows = [[t('ఫోన్', 'Phone', 'Phone'), `+91 ${s.phone}`], [t('వయసు', 'Age', 'Age'), p.age], [t('జిల్లా', 'District', 'District'), pick(p.place, l)], [t('గ్రామం లేదా హార్బర్', 'Village or harbour', 'Village leda harbour'), p.village || '–'], [t('పడవ', 'Boat', 'Boat'), pick(BOATS[p.boat], l)], [t('రిజిస్ట్రేషన్', 'Registration', 'Registration'), p.boat === 'none' ? '–' : p.boatNo],
    [t('ఆధార్', 'Aadhaar', 'Aadhaar'), !p.docs.aadhaar ? t('లేదు', 'Not available', 'Ledu') : p.seeded ? t('బ్యాంకుతో జతైంది', 'Linked to bank', 'Bank tho link ayindi') : t('బ్యాంకుతో జత కాలేదు', 'Not linked to bank', 'Bank tho link avvaledu')], ['e-KYC', p.kyc ? t('పూర్తయింది', 'Complete', 'Complete ayindi') : t('పెండింగ్', 'Pending', 'Pending')], [t('రేషన్ కార్డు', 'Ration card', 'Ration card'), p.docs.ration ? t('ఉంది', 'Available', 'Undi') : t('లేదు', 'Not available', 'Ledu')], [t('లేని పత్రాలు', 'Missing papers', 'Leni papers'), miss || t('ఏమీ లేవు', 'None', 'Emi levu')], [t('అత్యవసర కాంటాక్ట్', 'Emergency contact', 'Emergency contact'), `${p.kin.name}, +91 ${p.kin.phone}`]];
  return (
    <div className="panel mx-auto max-w-3xl p-4 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center gap-3"><h2 className="flex-1 text-2xl font-bold text-hi">{pick(p.name, l)}{p.id !== 'me' && <span className="block text-[0.9375rem] font-semibold text-sun">{t('నమూనా రికార్డు', 'Sample record', 'Sample record')}</span>}</h2><button data-edit className="btn btn-main" onClick={() => setEdit(true)}><Pencil size={18} aria-hidden="true" />{t('మార్చండి', 'Edit', 'Edit')}</button></div>
      <dl className="divide-y divide-line">{rows.map(([k, v]) => <div key={k} className="grid grid-cols-[42%_1fr] gap-3 py-2.5"><dt className="text-soft">{k}</dt><dd className="font-semibold break-words text-hi">{v}</dd></div>)}</dl>
      <div className="mt-5"><h3 className="mb-1.5 font-semibold text-hi">{t('భాష', 'Language', 'Bhasha')}</h3><Langs l={l} set={set} /></div>
      <button data-howto className="btn btn-line mt-5 w-full" onClick={() => go('howto')}><CircleHelp size={20} aria-hidden="true" />{t('ఈ యాప్ ఎలా వాడాలి', 'How to use this app', 'Ee app ela vaadali')}</button>
      <div className="mt-5 flex flex-wrap gap-2"><button data-logout className="btn btn-line flex-1" onClick={logout}><LogOut size={18} aria-hidden="true" />{t('లాగౌట్', 'Log out', 'Log out')}</button>{ask ? <button data-reset className="btn flex-1 bg-red text-white" onClick={reset}>{t('అవును, అన్నీ తొలగించండి', 'Yes, erase everything', 'Avunu, anni delete')}</button> : <button className="btn btn-line flex-1" onClick={() => setAsk(true)}><RotateCcw size={18} aria-hidden="true" />{t('డెమో మొదటి నుంచి', 'Erase and restart', 'Demo modati nunchi')}</button>}</div>
    </div>
  );
}
