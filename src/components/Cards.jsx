import { useState } from 'react';
import { Check, X, CircleHelp, FileText, Search, TriangleAlert, ArrowRight, Pencil, Printer, Copy, MapPin } from 'lucide-react';
import { SCHEMES, DOCS } from '../lib/data.js';
import { ISSUE } from '../lib/rules.js';
import { pick } from '../lib/language.js';
import { tr, fmt, Badge } from './ui.jsx';
import { LIBRARY } from '../lib/library.js';
import { SchemeFacts } from '../tabs/Schemes.jsx';
import { saveLetter, canPrint } from '../lib/print.js';

const MARK = { ok: [Check, 'bg-ok-l text-ok'], no: [X, 'bg-coral-l text-coral'], ask: [CircleHelp, 'bg-sun-l text-sun'] };
const Row = ({ s, children, tail }) => { const [I, c] = MARK[s]; return <li className="flex items-center gap-3 py-1.5"><span className={`grid size-7 shrink-0 place-items-center rounded ${c}`}><I size={17} strokeWidth={3} aria-hidden="true" /></span><span className="flex-1">{children}</span>{tail}</li>; };
const Shell = ({ title, children }) => <section className="panel p-4"><h3 className="mb-1 text-[1.0625rem] font-bold text-hi">{title}</h3>{children}</section>;

export function EligCard({ r, l }) {
  const s = SCHEMES[r.scheme];
  return (
    <Shell title={pick(s.name, l)}>
      <p className="mb-1 text-2xl font-extrabold text-teal">{pick(s.amount, l)}</p>
      <ul>{r.checks.map((c, i) => <Row key={i} s={c.status}>{pick(c.t, l)}</Row>)}</ul>
      <p className="mt-2 text-sm text-soft">{tr(l, 'నియమాల ఆధారం: ', 'Rules from: ', 'Rules source: ')}{s.sources.map(([t, u], i) => <span key={u}>{i > 0 && ', '}<a className="font-semibold text-teal underline" href={u} target="_blank" rel="noreferrer">{t}</a></span>)}</p>
    </Shell>
  );
}

export function DocsList({ docs, l, onToggle }) {
  return <ul>{docs.map(d => <Row key={d.id} s={d.have ? 'ok' : 'no'} tail={onToggle && (!d.have || d.got)
    ? <button className="min-h-11 rounded-xl border-[1.5px] border-line bg-well px-3 text-sm font-bold text-teal" onClick={() => onToggle(d.id)}>{d.have ? tr(l, 'లేదు', 'Undo', 'Ledu') : tr(l, 'దొరికింది', 'I have it now', 'Dorikindi')}</button>
    : <span className={`text-sm font-bold ${d.have ? 'text-ok' : 'text-coral'}`}>{d.have ? tr(l, 'ఉంది', 'Available', 'Undi') : tr(l, 'లేదు', 'Missing', 'Ledu')}</span>}>{pick(DOCS[d.id], l)}</Row>)}</ul>;
}
export const DocsCard = ({ r, l }) => <Shell title={`${tr(l, 'పత్రాలు', 'Documents', 'Papers')}: ${r.docs.filter(d => d.have).length} / ${r.docs.length}`}><DocsList docs={r.docs} l={l} /></Shell>;

export function CauseCard({ r, l }) {
  const good = r.issues.every(i => ['apply', 'renew', 'paid'].includes(i));
  return (
    <section className={`rounded-xl p-4 ${good ? 'bg-ok-l text-ok' : 'bg-sun-l text-sun'}`}>
      <h3 className="flex items-center gap-2 font-bold"><Search size={19} aria-hidden="true" />{good ? tr(l, 'ఫలితం', 'Result', 'Result') : tr(l, 'కారణం కావచ్చు', 'Likely cause', 'Karanam kaavachu')}</h3>
      {r.issues.map(i => <p key={i} className="text-lg leading-snug font-bold">{pick(ISSUE[i], l)}</p>)}
      <p className="mt-1 text-sm">{tr(l, 'ఇది యాప్‌లోని వివరాల ఆధారంగా. తుది నిర్ణయం మత్స్యశాఖది.', 'Based on the details in this app. The Fisheries Department makes the final decision.', 'Idi app lo unna details prakaram. Final decision Fisheries Department di.')}</p>
    </section>
  );
}

export function LetterCard({ c, l, onEdit, confirm, notify }) {
  const [edit, setEdit] = useState(false), [text, setText] = useState(c.letter.en);
  const copy = async () => { try { await navigator.clipboard.writeText(c.letter.en); notify(tr(l, 'కాపీ అయింది', 'Letter copied', 'Letter copy ayindi')); } catch { notify(tr(l, 'కాపీ కాలేదు', 'Could not copy. Select the text instead.', 'Copy kaledu. Text select chesukondi.')); } };
  return (
    <Shell title={<span className="flex items-center gap-2"><FileText size={20} aria-hidden="true" />{tr(l, 'అభ్యర్థన పత్రం', 'Request letter', 'Request letter')}</span>}>
      <p lang="te" className="my-2 rounded-xl bg-foam p-3">{c.letter.te}</p>
      {edit
        ? <textarea id={`letter-${c.id}`} aria-label="Edit letter" className="h-80 w-full rounded-xl border-2 border-teal bg-well p-3 text-[0.9375rem]" value={text} onChange={e => setText(e.target.value)} />
        : <div className="max-h-72 overflow-y-auto rounded-xl border border-line bg-well p-3 text-[0.9375rem] whitespace-pre-wrap">{c.letter.en}</div>}
      <div className="mt-3 flex flex-wrap gap-2">
        {confirm && !edit && <button className="btn btn-main flex-1 whitespace-nowrap" onClick={confirm}><Check size={20} aria-hidden="true" />{tr(l, 'నిర్ధారించండి', 'Confirm', 'Confirm')}</button>}
        {edit ? <button className="btn btn-main" onClick={() => { onEdit(c.id, text); setEdit(false); }}>{tr(l, 'మార్పులు దాచండి', 'Save changes', 'Changes save')}</button>
          : <button className="btn btn-line" onClick={() => { setText(c.letter.en); setEdit(true); }}><Pencil size={18} aria-hidden="true" />{tr(l, 'మార్చండి', 'Edit', 'Edit')}</button>}
        {!edit && canPrint() && <button className="btn btn-line" onClick={() => saveLetter(c, notify, l)}><Printer size={18} aria-hidden="true" />{tr(l, 'ప్రింట్', 'Print', 'Print')}</button>}
        {!edit && <button className="btn btn-line" onClick={copy}><Copy size={18} aria-hidden="true" />{tr(l, 'కాపీ', 'Copy', 'Copy')}</button>}
      </div>
    </Shell>
  );
}

export const CaseCard = ({ c, l, go }) => (
  <Shell title={tr(l, 'కేసు తెరిచాం', 'Case opened', 'Case open ayindi')}>
    <div className="flex flex-wrap items-center gap-3"><b className="text-xl text-teal">{c.caseId}</b><Badge s={c.status} l={l} /></div>
    <p className="mt-2 flex gap-2"><MapPin size={20} className="mt-0.5 shrink-0 text-coral" aria-hidden="true" />{tr(l, `${fmt(c.visitBy, l)} లోపు: గ్రామ లేదా వార్డు సచివాలయం, లేదా మత్స్యశాఖ ఆఫీసు`, `By ${fmt(c.visitBy, l)}: Grama or Ward Sachivalayam, or the fisheries office`, `${fmt(c.visitBy, l)} lopu: Grama leda Ward Sachivalayam, leda fisheries office`)}</p>
    <button className="btn btn-line mt-3 w-full" onClick={() => go('cases')}>{tr(l, 'కేసు చూడండి', 'View case', 'Case choodandi')}<ArrowRight size={18} aria-hidden="true" /></button>
  </Shell>
);

const LINKS = { documents: ['పత్రాలు సరిచూడండి', 'Check my documents', 'Documents check cheyandi'], sea: ['సముద్ర వాతావరణం చూడండి', 'Open sea weather', 'Sea weather choodandi'], schemes: ['పథకాలన్నీ చూడండి', 'See all schemes', 'Anni schemes choodandi'], cases: ['నా కేసులు చూడండి', 'Open my cases', 'Naa cases choodandi'], trip: ['వాతావరణం, ప్రయాణ జాబితా', 'Open weather and trip list', 'Weather, trip list'], reminders: ['రిమైండర్లు చూడండి', 'Open reminders', 'Reminders choodandi'] };
export const LinkCard = ({ to, l, go }) => <button className="btn btn-line self-start" onClick={() => go(to === 'trip' ? 'sea' : to)}>{tr(l, ...(LINKS[to] || LINKS.sea))}<ArrowRight size={18} aria-hidden="true" /></button>;

export const SosCard = ({ l, sos }) => <button onClick={sos} className="btn bg-red text-xl text-white"><TriangleAlert aria-hidden="true" />{tr(l, 'SOS తెరవండి', 'Open SOS', 'SOS open')}</button>;

export function SchemeCard({ id, l }) {
  const x = LIBRARY.find(y => y.id === id);
  return x ? <Shell title={pick(x.name, l)}><p className={`mb-2 text-xl leading-snug font-bold ${x.off ? 'text-coral' : 'text-teal'}`}>{pick(x.gives, l)}</p><SchemeFacts x={x} l={l} /></Shell> : null;
}
