import { useState } from 'react';
import { Trash2, Check } from 'lucide-react';
import { SCHEMES } from '../lib/data.js';
import { ISSUE } from '../lib/rules.js';
import { pick } from '../lib/language.js';
import { DocsList, LetterCard } from '../components/Cards.jsx';
import { Badge, fmt, tr } from '../components/ui.jsx';

const LOG = { draft: ['పత్రం రాశాం', 'Letter drafted', 'Letter rasam'], opened: ['కేసు తెరిచాం', 'Case opened', 'Case open ayindi'], docs: ['పత్రాలన్నీ దొరికాయి', 'All documents collected', 'Papers anni dorikayi'], submitted: ['ఆఫీసులో సమర్పించారు', 'Submitted at the office', 'Office lo ichharu'], resolved: ['పరిష్కారమైంది', 'Resolved', 'Solve ayindi'] };

export default function Cases({ s, set, p, l, notify, updateCase, editLetter, confirmDraft, only }) {
  const mine = s.cases.filter(c => c.profile === p.id && (!only || only.includes(c.id))), [open, setOpen] = useState(mine[0]?.id), [ask, setAsk] = useState(null);
  const toggle = (c, id) => updateCase(c.id, x => {
    const docs = x.docs.map(d => (d.id === id ? { ...d, have: !d.have, got: !d.have } : d)), all = docs.every(d => d.have);
    const moves = ['action', 'ready'].includes(x.status);
    return { docs, status: moves ? (all ? 'ready' : 'action') : x.status, log: moves && all && x.status === 'action' ? [...x.log, ['docs', Date.now()]] : x.log };
  });
  const mark = (c, st) => updateCase(c.id, x => ({ status: st, log: [...x.log, [st, Date.now()]] }));
  return (
    <>
      <div className="grid gap-4">{mine.map(c => {
        const on = open === c.id;
        return (
          <article key={c.id} className="panel overflow-hidden">
            <button aria-expanded={on} onClick={() => setOpen(on ? null : c.id)} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 p-4 text-left hover:bg-foam"><span className="flex-1 basis-52"><b className="block text-lg text-hi">{pick(SCHEMES[c.scheme].short, l)}</b><span className="text-soft">{c.caseId || tr(l, 'కేసు నంబరు ఇంకా లేదు', 'No case ID yet', 'Case ID inka ledu')}, {fmt(c.created, l)}</span></span><Badge s={c.status} l={l} /></button>
            {on && <div className="grid items-start gap-5 border-t border-line p-4 md:grid-cols-2">
              <div>
                {c.issues.map(i => <p key={i} className={`mb-3 rounded-xl p-3 font-bold ${['apply', 'renew', 'paid'].includes(i) ? 'bg-ok-l text-ok' : 'bg-sun-l text-sun'}`}>{pick(ISSUE[i], l)}</p>)}
                <h3 className="font-bold text-hi">{tr(l, 'పత్రాలు', 'Documents', 'Papers')}</h3><DocsList docs={c.docs} l={l} onToggle={c.status === 'submitted' || c.status === 'resolved' ? null : id => toggle(c, id)} />
                <h3 className="mt-4 font-bold text-hi">{tr(l, 'జరిగినవి', 'Progress', 'Jariginavi')}</h3>
                <ol className="mt-1">{c.log.map(([k, t], i) => <li key={i} className="flex items-center gap-3 border-l-[3px] border-teal py-1.5 pl-3"><b className="flex-1 font-semibold">{tr(l, ...LOG[k])}</b><span className="text-sm text-soft">{fmt(t, l)}</span></li>)}</ol>
                <div className="mt-4 flex flex-wrap gap-2">
                  {c.status === 'draft' && <button className="btn btn-main" onClick={() => { confirmDraft(c.id); notify(tr(l, 'కేసు తెరిచాం, రిమైండర్ పెట్టాం', 'Case opened and reminders set', 'Case open ayindi, reminder pettam')); }}><Check size={20} aria-hidden="true" />{tr(l, 'నిర్ధారించి కేసు తెరవండి', 'Confirm and open case', 'Confirm chesi case open')}</button>}
                  {c.status === 'ready' && <button className="btn btn-main" onClick={() => mark(c, 'submitted')}><Check size={20} aria-hidden="true" />{tr(l, 'ఆఫీసులో ఇచ్చాను', 'I handed it in', 'Office lo ichhanu')}</button>}
                  {c.status === 'action' && <p className="font-semibold text-sun">{tr(l, 'లేని పత్రం దొరికాక “దొరికింది” నొక్కండి.', 'Get the missing item, then tap “I have it now”.', 'Leni paper dorikaka “Dorikindi” nokkandi.')}</p>}
                  {c.status === 'submitted' && <button className="btn btn-main" onClick={() => mark(c, 'resolved')}><Check size={20} aria-hidden="true" />{tr(l, 'సమస్య తీరింది, సరిచూశాను', 'Solved, I have checked', 'Samasya teerindi, check chesanu')}</button>}
                  {ask === c.id ? <button className="btn bg-red text-white" onClick={() => { set(o => ({ cases: o.cases.filter(x => x.id !== c.id) })); setAsk(null); }}>{tr(l, 'అవును, తొలగించండి', 'Yes, delete it', 'Avunu, delete')}</button> : <button className="btn btn-line" onClick={() => setAsk(c.id)}><Trash2 size={18} aria-hidden="true" />{tr(l, 'తొలగించండి', 'Delete', 'Delete')}</button>}
                </div>
              </div>
              <LetterCard key={c.id + c.letter.en.length} c={c} l={l} onEdit={editLetter} notify={notify} />
            </div>}
          </article>);
      })}</div>
    </>
  );
}
