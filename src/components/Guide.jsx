import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, FileText, Mic, Pointer, Plus, RotateCcw, Volume2, X } from 'lucide-react';
import { Logo, tr } from './ui.jsx';

// How to use the app: a small phone in which a hand taps through four steps. Everything is HTML and CSS, so it is light and stays sharp.
const STEP_MS = 4200;
export const GUIDE = [
  { te: 'మైక్ నొక్కి మీ సమస్య చెప్పండి', en: 'Tap the mic and say your problem', tl: 'Mic nokki mee samasya cheppandi' },
  { te: 'రెండు మూడు చిన్న ప్రశ్నలకు జవాబు చెప్పండి', en: 'Answer two or three short questions', tl: 'Rendu moodu chinna prashnalaki answer cheppandi' },
  { te: 'మీ పత్రాల ఫోటోలు చేర్చండి', en: 'Add photos of your documents', tl: 'Mee documents photos add cheyandi' },
  { te: 'ఏం లేదో, తర్వాత ఏం చేయాలో చూడండి', en: 'See what is missing and what to do next', tl: 'Emi ledo, tarvata emi cheyalo choodandi' }
];

const Said = ({ me, late, children }) => <p className={`max-w-[88%] rounded-xl border px-2.5 py-1.5 text-[0.8125rem] leading-snug text-hi ${me ? 'self-end border-teal/40 bg-[#0b4f58]' : 'self-start border-line bg-foam'} ${late ? 'g-late' : ''}`}>{children}</p>;
const Row = ({ ok, name, l, d }) => <li className="g-row flex items-center gap-1.5 rounded-lg bg-foam px-2 py-1.5 text-[0.8125rem] leading-tight" style={{ animationDelay: `${d}s` }}>{ok ? <Check size={15} strokeWidth={3} className="shrink-0 text-ok" /> : <X size={15} strokeWidth={3} className="shrink-0 text-sun" />}<span className="flex-1 text-hi">{name}</span><b className={ok ? 'text-ok' : 'text-sun'}>{ok ? tr(l, 'ఉంది', 'Available', 'Undi') : tr(l, 'లేదు', 'Missing', 'Ledu')}</b></li>;

function Scene({ n, l }) {
  const t = (...a) => tr(l, ...a), papers = [t('మత్స్యకార కార్డు', 'Fisher ID card', 'Fisher ID card'), t('ఆధార్ కార్డు', 'Aadhaar card', 'Aadhaar card'), t('బ్యాంకు పాస్‌బుక్', 'Bank passbook', 'Bank passbook')];
  const Hand = ({ x, y }) => <span className="g-hand" style={{ left: x, top: y }}><i className="g-ripple" /><Pointer size={34} fill="#fff" color="#041524" strokeWidth={1.5} /></span>;
  if (n === 0) return <><div className="flex flex-1 flex-col"><Said me late>{t('నాకు వేట నిషేధ భృతి రాలేదు', 'My fishing ban aid has not come', 'Naaku ban period aid raledu')}</Said></div><span className="g-press mx-auto mb-7 grid size-19 place-items-center rounded-full border-3 border-white bg-[radial-gradient(circle_at_35%_28%,#ef5b50,#b81b13)] text-white"><Mic size={34} strokeWidth={1.8} /></span><Hand x="50%" y="76%" /></>;
  if (n === 1) return <><div className="flex flex-1 flex-col gap-2"><Said me>{t('నాకు వేట నిషేధ భృతి రాలేదు', 'My fishing ban aid has not come', 'Naaku ban period aid raledu')}</Said><Said>{t('మీ e-KYC పూర్తయిందా?', 'Have you completed your e-KYC?', 'Mee e-KYC ayipoyinda?')}</Said><Said me late>{t('లేదు', 'No', 'Ledu')}</Said></div><div className="mb-5 grid grid-cols-2 gap-2 text-center text-[0.875rem] font-bold text-hi"><span className="rounded-xl border border-teal bg-aqua py-2.5">{t('అవును', 'Yes', 'Avunu')}</span><span className="g-press rounded-xl border border-teal bg-act py-2.5">{t('లేదు', 'No', 'Ledu')}</span></div><Hand x="87%" y="86%" /></>;
  if (n === 2) return <><span className="g-press flex items-center justify-center gap-1.5 rounded-xl border border-teal bg-act py-2.5 text-[0.875rem] font-bold text-white"><Plus size={17} />{t('పత్రాలు చేర్చండి', 'Add documents', 'Documents add cheyandi')}</span><ul className="mt-3 grid flex-1 content-start gap-2">{papers.map((x, i) => <li key={x} className="g-row flex items-center gap-2 rounded-lg border border-line bg-foam p-2 text-[0.8125rem] text-hi" style={{ animationDelay: `${1.7 + i * 0.4}s` }}><span className="grid h-8 w-11 shrink-0 place-items-center rounded bg-silver text-navy"><FileText size={17} /></span><span className="flex-1 leading-tight">{x}</span><Check size={16} strokeWidth={3} className="text-ok" /></li>)}</ul><Hand x="84%" y="11%" /></>;
  return <><b className="g-row text-[0.9375rem] leading-snug text-sun" style={{ animationDelay: '.1s' }}>{t('మీరు అర్హులు కావచ్చు, ఒక పత్రం లేదు', 'Potentially eligible, one document missing', 'Meeru eligible kavachu, oka document ledu')}</b><ul className="mt-2.5 grid flex-1 content-start gap-1.5">{papers.map((x, i) => <Row key={x} ok name={x} l={l} d={0.3 + i * 0.2} />)}<Row name={t('రేషన్ కార్డు', 'Ration card', 'Ration card')} l={l} d={0.9} /></ul><span className="g-press mb-4 rounded-xl border border-teal bg-act py-2.5 text-center text-[0.875rem] font-bold text-white">{t('అభ్యర్థన పత్రం రాయండి', 'Write my request letter', 'Request letter rayandi')}</span><Hand x="82%" y="89%" /></>;
}

export default function Guide({ l, done, skip, aloud, label }) {
  const [n, setN] = useState(0), [turn, setTurn] = useState(0), [held, setHeld] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches), t = (...a) => tr(l, ...a), last = n === GUIDE.length - 1;
  useEffect(() => { if (held || last) return; const x = setTimeout(() => setN(n + 1), STEP_MS); return () => clearTimeout(x); }, [n, held, last, turn]);
  const to = i => { setHeld(true); setN(i); setTurn(v => v + 1); };
  return (
    <div data-guide={n + 1}>
      <div className="mb-3 flex items-center gap-2"><h1 className="flex-1 text-2xl leading-tight font-bold text-hi">{t('ఇలా వాడండి', 'How to use this app', 'Ila vaadandi')}</h1>{skip && <button data-skip onClick={skip} className="btn min-h-11 px-3 text-teal">{t('దాటవేయండి', 'Skip', 'Skip')}</button>}</div>
      <div aria-hidden="true" className="relative mx-auto flex h-[21rem] w-[15.5rem] flex-col overflow-hidden rounded-[1.9rem] border-4 border-silver/70 bg-[linear-gradient(180deg,#0a2239,#041524)] px-3 pt-2 shadow-2xl">
        <div className="mb-3 flex items-center gap-2 border-b border-line pb-2 text-[0.8125rem] font-bold text-hi"><Logo size={24} />{l === 'te' ? 'సముద్ర నేస్తం' : 'Samudra Nestham'}</div>
        <div key={`${n}-${turn}`} className="relative flex min-h-0 flex-1 flex-col"><Scene n={n} l={l} /></div>
      </div>
      <div className="mt-4 flex min-h-15 items-center gap-2"><p aria-live="polite" className="flex-1 text-center text-lg leading-snug font-bold text-hi"><span className="text-teal">{n + 1}. </span>{tr(l, GUIDE[n].te, GUIDE[n].en, GUIDE[n].tl)}</p><button data-say onClick={() => { setHeld(true); aloud(GUIDE[n], l); }} aria-label={t('చదివి వినిపించండి', 'Read aloud', 'Chadivi vinipinchandi')} className="grid size-11 shrink-0 place-items-center rounded-xl text-teal hover:bg-foam"><Volume2 size={23} aria-hidden="true" /></button></div>
      <div className="mt-1 flex justify-center">{GUIDE.map((g, i) => <button key={i} onClick={() => to(i)} aria-label={`${i + 1} / 4`} aria-current={i === n ? 'step' : undefined} className="grid size-11 place-items-center"><i className={`h-2.5 rounded-full transition-all ${i === n ? 'w-7 bg-teal' : 'w-2.5 bg-silver/50'}`} /></button>)}</div>
      <div className="mt-2 grid grid-cols-[auto_auto_1fr] gap-2">
        <button data-back disabled={!n} onClick={() => to(n - 1)} aria-label={t('వెనక్కి', 'Back', 'Back')} className="btn btn-line px-4"><ArrowLeft size={20} aria-hidden="true" /></button>
        <button data-replay onClick={() => { setHeld(false); setN(0); setTurn(v => v + 1); }} aria-label={t('మళ్లీ చూపించండి', 'Replay', 'Malli choopinchandi')} className="btn btn-line px-4"><RotateCcw size={19} aria-hidden="true" /></button>
        {last ? <button data-start onClick={done} className="btn btn-main">{label || t('మొదలుపెట్టండి', 'Start', 'Start cheyandi')}<ArrowRight size={20} aria-hidden="true" /></button> : <button data-next onClick={() => to(n + 1)} className="btn btn-main">{t('తర్వాత', 'Next', 'Next')}<ArrowRight size={20} aria-hidden="true" /></button>}
      </div>
    </div>
  );
}
