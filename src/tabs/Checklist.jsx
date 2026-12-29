import { useState } from 'react';
import { ChevronDown, MessageCircleQuestion, Mic, RotateCcw, Trash2, Volume2 } from 'lucide-react';
import Cases from './Cases.jsx';
import { Badge, clock, fmt, tr } from '../components/ui.jsx';

// Every question the person asked, with the answer and any letter or case that came out of it.
export default function Checklist(props) {
  const { s, set, p, l, go, ask, aloud, checkDocs } = props, t = (...a) => tr(l, ...a), list = s.asked[p.id] || [];
  const [open, setOpen] = useState(list[0]?.id);
  const cases = s.cases.filter(c => c.profile === p.id), linked = new Set(list.map(q => q.ref)), loose = cases.filter(c => !linked.has(c.id)).map(c => c.id);
  const drop = q => set(o => ({ asked: { ...o.asked, [p.id]: (o.asked[p.id] || []).filter(x => x.id !== q.id) } }));
  const tag = (n, c) => <span className={`shrink-0 rounded border px-2.5 py-0.5 text-[0.9375rem] font-bold ${c}`}>{n}</span>;
  return (
    <>
      <h2 className="text-2xl font-bold text-hi">{t('మీరు అడిగిన ప్రశ్నలు', 'Queries you asked', 'Meeru adigina queries')}</h2>
      <p className="mb-4">{t('ప్రతి ప్రశ్నకు సమాధానం, పత్రం, కేసు ఇక్కడ ఉంటాయి.', 'Each one keeps its answer, letter and case.', 'Prati query ki answer, letter, case ikkada untayi.')}</p>
      {!list.length && <div className="panel p-8 text-center"><MessageCircleQuestion size={44} className="mx-auto text-teal" aria-hidden="true" /><p className="mx-auto my-3 max-w-md text-lg">{t('ఇంకా ఏమీ అడగలేదు. మీరు అడిగినవన్నీ ఇక్కడ కనిపిస్తాయి.', 'Nothing asked yet. Everything you ask will be listed here.', 'Inka emi adagaledu. Meeru adiginavanni ikkada kanipistayi.')}</p><button className="btn btn-main" onClick={() => go('home')}><Mic size={20} aria-hidden="true" />{t('ప్రశ్న అడగండి', 'Ask a question', 'Question adagandi')}</button></div>}
      <ul className="grid gap-3" data-queries={list.length}>{list.map(q => {
        const on = open === q.id, c = cases.find(x => x.id === q.ref), said = q.reply[l] || q.reply.en || Object.values(q.reply)[0];
        return (
          <li key={q.id} data-query className="panel overflow-hidden">
            <button aria-expanded={on} onClick={() => setOpen(on ? null : q.id)} className="flex min-h-16 w-full flex-wrap items-center gap-x-3 gap-y-1.5 p-4 text-left hover:bg-foam"><MessageCircleQuestion size={24} className="shrink-0 text-teal" aria-hidden="true" /><span className="flex-1 basis-40"><b className="block text-lg leading-snug break-words text-hi">{q.text}</b>{q.at && <span className="text-[0.9375rem] text-soft">{fmt(q.at, l)}, {clock(q.at)}</span>}</span>
              {c ? <Badge s={c.status} l={l} /> : q.waiting ? tag(t('మీ జవాబు కావాలి', 'Needs your reply', 'Mee reply kaavali'), 'border-sun/40 bg-sun-l text-sun') : q.unsure ? tag(t('ఆఫీసులో అడగండి', 'Ask the office', 'Office lo adagandi'), 'border-sun/40 bg-sun-l text-sun') : tag(t('సమాధానం ఇచ్చాను', 'Answered', 'Answer ichanu'), 'border-ok/40 bg-ok-l text-ok')}
              <ChevronDown size={22} className={`shrink-0 transition-transform ${on ? 'rotate-180' : ''}`} aria-hidden="true" /></button>
            {on && <div className="border-t border-line p-4">
              <p className="text-[1.0625rem] text-hi">{said}</p>
              {q.ai && <p className="mt-1 text-[0.9375rem] text-soft">{t(`${q.ai} సమాధానం. అధికారితో నిర్ధారించుకోండి.`, `Answered by ${q.ai}. Please confirm with an official.`, `${q.ai} answer. Officer tho confirm chesukondi.`)}</p>}
              {q.sources?.map(x => <a key={x.url} className="mt-1 block font-semibold break-words text-teal underline" href={x.url} target="_blank" rel="noreferrer">{x.title || x.url}</a>)}
              <div className="mt-4 flex flex-wrap gap-2">
                {q.waiting ? <button data-reply className="btn btn-main" onClick={() => go('home')}><Mic size={20} aria-hidden="true" />{t('జవాబు చెప్పండి', 'Reply now', 'Reply cheppandi')}</button> : <button data-again className="btn btn-main" onClick={() => (q.check ? checkDocs(q.scheme) : ask(q.text, q.lang))}><RotateCcw size={18} aria-hidden="true" />{t('మళ్లీ అడగండి', 'Ask again', 'Malli adagandi')}</button>}
                <button data-hear className="btn btn-line" onClick={() => aloud({ ...q.reply, [l]: said }, l)}><Volume2 size={20} aria-hidden="true" />{t('చదివి వినిపించండి', 'Read Aloud', 'Chadivi vinipinchandi')}</button>
                <button data-drop className="btn btn-line" onClick={() => drop(q)}><Trash2 size={18} aria-hidden="true" />{t('తీసేయండి', 'Remove', 'Remove')}</button>
              </div>
              {c && <div className="mt-4"><Cases {...props} only={[c.id]} /></div>}
            </div>}
          </li>);
      })}</ul>
      {loose.length > 0 && <div className="mt-8"><h2 className="mb-3 text-2xl font-bold text-hi">{t('ఇతర పత్రాలు, కేసులు', 'Other letters and cases', 'Itara letters, cases')}</h2><Cases {...props} only={loose} /></div>}
    </>
  );
}
