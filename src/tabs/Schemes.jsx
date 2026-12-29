import { useState } from 'react';
import { ScanText, Search, ChevronDown, Check, FileX2, Mic, Plus, X, CircleAlert } from 'lucide-react';
import { LIBRARY, GROUPS, CHECKED, fits, findScheme } from '../lib/library.js';
import { SCHEMES, DOCS } from '../lib/data.js';
import { CORE, STAGES, stageName, track } from '../lib/tracker.js';
import { pick } from '../lib/language.js';
import { canSearch } from '../lib/llm.js';
import { fmt, tr } from '../components/ui.jsx';

export const SchemeFacts = ({ x, l }) => (
  <><dl className="grid gap-2">{[[tr(l, 'ఎవరికి', 'Who', 'Evariki'), x.who], [tr(l, 'పత్రాలు', 'Papers', 'Papers'), x.papers], [tr(l, 'ఎక్కడ', 'Where', 'Ekkada'), x.where]].map(([k, v]) => <div key={k} className="grid grid-cols-[5.25rem_1fr] gap-2"><dt className="font-bold text-soft">{k}</dt><dd>{pick(v, l)}</dd></div>)}</dl>
    <p className="mt-2 text-[0.9375rem] text-soft">{tr(l, 'ఆధారం: ', 'Source: ', 'Source: ')}<a className="font-semibold text-teal underline" href={x.src[1]} target="_blank" rel="noreferrer">{x.src[0]}</a></p></>
);

const Progress = ({ id, stage, l }) => (
  <div role="progressbar" aria-valuemin={1} aria-valuemax={5} aria-valuenow={stage + 1} aria-valuetext={pick(stageName(id, stage), l)}>
    <p className="mb-1.5 flex items-baseline justify-between gap-2"><b className={stage === 4 ? 'text-ok' : stage === 1 ? 'text-sun' : 'text-teal'}>{pick(stageName(id, stage), l)}</b><span className="text-[0.9375rem] text-soft">{stage + 1} / 5</span></p>
    <ol className="grid grid-cols-5 gap-1.5">{STAGES.map((_, i) => <li key={i} aria-hidden="true"><span className={`block h-2.5 rounded-full transition-colors ${i > stage ? 'bg-white/15' : stage === 4 ? 'bg-ok' : i === stage && stage === 1 ? 'bg-sun' : 'bg-teal'}`} /><span className={`mt-1 hidden text-[0.875rem] leading-tight sm:block ${i === stage ? 'font-bold text-hi' : 'text-soft'}`}>{pick(stageName(id, i), l)}</span></li>)}</ol>
  </div>
);

function Card({ id, p, l, s, setStage, fix, go, drop, checkDocs }) {
  const x = LIBRARY.find(y => y.id === id), k = SCHEMES[id], r = track(p, id, s.cases, s.stage[`${p.id}:${id}`]), t = (...a) => tr(l, ...a), stuck = r.missing.length || r.blocks.length;
  return (
    <article data-track={id} data-stage={r.stage} className="panel flex flex-col gap-4 p-4">
      <header className="flex items-start gap-2"><div className="flex-1"><h3 className="text-lg leading-snug font-bold text-hi">{pick(k ? k.short : x.name, l)}</h3><p className="font-semibold text-teal">{pick(k ? k.amount : x.gives, l)}</p></div>{drop && <button aria-label={t('జాబితా నుంచి తీసేయండి', 'Stop tracking', 'Tracking aapandi')} onClick={drop} className="grid size-11 shrink-0 place-items-center rounded-xl text-silver hover:bg-foam"><X size={20} aria-hidden="true" /></button>}</header>
      <Progress id={id} stage={r.stage} l={l} />
      {stuck ? <div className="rounded-xl bg-sun-l p-3"><h4 className="mb-1 font-bold text-sun">{t('అడ్డంకులు', 'What is blocking it', 'Emi block chestondi')}</h4><ul className="grid gap-1.5">{r.blocks.map(b => <li key={b.en} className="flex gap-2 leading-snug"><CircleAlert size={19} className="mt-0.5 shrink-0 text-sun" aria-hidden="true" />{pick(b, l)}</li>)}{r.missing.map(d => <li key={d} className="flex gap-2 leading-snug"><FileX2 size={19} className="mt-0.5 shrink-0 text-sun" aria-hidden="true" /><span>{t('లేదు: ', 'Missing: ', 'Ledu: ')}{pick(DOCS[d], l)}</span></li>)}</ul></div>
        : r.stage < 2 && k ? <p className="flex gap-2 text-ok"><Check size={20} className="mt-0.5 shrink-0" aria-hidden="true" />{r.unsure ? t('అర్హత అధికారి నిర్ధారించాలి.', 'An official must confirm eligibility.', 'Eligibility officer confirm cheyali.') : t('పత్రాలన్నీ సిద్ధం.', 'All papers are ready.', 'Papers anni ready.')}</p> : null}
      <div className="mt-auto grid gap-2">
        {r.stage < 4 && <button data-fix className="btn btn-main" onClick={() => fix(id)}><Mic size={20} className="shrink-0" aria-hidden="true" />{stuck || r.stage > 1 ? t('వాయిస్ ఏజెంట్‌తో సరిచేయండి', 'Ask Voice Agent to Fix', 'Voice Agent tho fix cheyandi') : t('వాయిస్ ఏజెంట్‌తో దరఖాస్తు రాయండి', 'Ask Voice Agent to apply', 'Voice Agent tho apply cheyandi')}</button>}
        {k && r.stage < 4 && <button data-docs-for={id} className="btn btn-line" onClick={() => checkDocs(id)}><ScanText size={20} className="shrink-0" aria-hidden="true" />{t('ఈ పథకానికి పత్రాలు చూడండి', 'Check my documents', 'Ee scheme ki documents check')}</button>}
        <div className="flex items-center gap-2"><label className="flex-1"><span className="sr-only">{t('స్థితి మార్చండి', 'Update status', 'Status update')}</span><select data-status value={r.stage} onChange={e => setStage(id, +e.target.value, r)} className="field px-2 text-[1rem]">{STAGES.map((_, i) => <option key={i} value={i}>{pick(stageName(id, i), l)}</option>)}</select></label>{r.c && <button className="btn btn-line px-3" onClick={() => go('cases')}>{t('కేసు', 'Case', 'Case')}</button>}</div>
      </div>
    </article>
  );
}

export default function Schemes({ p, l, s, set, ask, fix, go, setStage, checkDocs }) {
  const [view, setView] = useState('track'), [q, setQ] = useState(''), [g, setG] = useState(''), [open, setOpen] = useState(null), find = q.trim().toLowerCase(), t = (...a) => tr(l, ...a);
  const extra = s.follow[p.id] || [], follow = (id, on) => set(o => ({ follow: { ...o.follow, [p.id]: on ? [...(o.follow[p.id] || []), id] : (o.follow[p.id] || []).filter(x => x !== id) } }));
  const hit = find.length > 2 && findScheme(find), list = LIBRARY.filter(x => (!g || x.group === g) && (!find || x === hit || [x.name, x.gives, x.who].some(o => Object.values(o).join(' ').toLowerCase().includes(find))));
  const all = [...CORE, ...extra], stages = all.map(id => track(p, id, s.cases, s.stage[`${p.id}:${id}`]).stage);
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3"><h2 className="flex-1 basis-60 text-2xl font-bold text-hi">{t('ప్రభుత్వ పథకాల ట్రాకర్', 'Govt Schemes Tracker', 'Govt Schemes Tracker')}</h2>
        <div role="group" className="panel flex w-full p-1 sm:w-auto">{[['track', t('నా పథకాలు', 'My schemes', 'Naa schemes')], ['all', t(`అన్ని పథకాలు (${LIBRARY.length})`, `All schemes (${LIBRARY.length})`, `Anni schemes (${LIBRARY.length})`)]].map(([k, n]) => <button key={k} data-view={k} aria-pressed={view === k} onClick={() => setView(k)} className={`min-h-11 flex-auto rounded-xl px-2.5 text-[1rem] font-bold whitespace-nowrap sm:px-5 ${view === k ? 'bg-silver text-navy' : 'text-hi'}`}>{n}</button>)}</div></div>
      <button data-docs onClick={() => checkDocs()} className="panel mb-4 flex w-full items-center gap-3 p-4 text-left hover:border-teal"><ScanText size={30} className="shrink-0 text-teal" aria-hidden="true" /><span className="flex-1"><b className="block text-lg leading-snug text-hi">{t('నా పత్రాలు సరిచూడండి', 'Check my documents', 'Naa documents check cheyandi')}</b>{t('పత్రాల ఫోటో ఇస్తే, ఏది లేదో చెబుతాం.', 'Add photos of your papers and see what is missing.', 'Documents photo isthe, edi ledo cheptam.')}</span><ChevronDown className="shrink-0 -rotate-90" aria-hidden="true" /></button>
      {view === 'track' ? <>
        <dl className="panel mb-4 grid grid-cols-3 divide-x divide-line text-center">{[[stages.filter(x => x === 1).length, t('మీ పని ఉంది', 'Need action', 'Mee pani undi'), 'text-sun'], [stages.filter(x => x === 2 || x === 3).length, t('ఆఫీసులో ఉన్నవి', 'With the office', 'Office lo unnavi'), 'text-teal'], [stages.filter(x => x === 4).length, t('పూర్తయినవి', 'Completed', 'Ayipoyinavi'), 'text-ok']].map(([n, k, c]) => <div key={k} className="flex flex-col-reverse px-2 py-3"><dt className="text-[0.9375rem] leading-tight">{k}</dt><dd className={`text-3xl leading-tight font-bold ${c}`}>{n}</dd></div>)}</dl>
        <div className="grid gap-4 md:grid-cols-2">{all.map(id => <Card key={id} id={id} p={p} l={l} s={s} setStage={setStage} fix={fix} go={go} checkDocs={checkDocs} drop={extra.includes(id) ? () => follow(id, false) : null} />)}
          <button data-more onClick={() => setView('all')} className="panel flex min-h-24 items-center justify-center gap-2 p-4 text-lg font-bold text-teal hover:bg-act hover:text-white"><Plus aria-hidden="true" />{t('మరో పథకం చేర్చండి', 'Track another scheme', 'Inko scheme add cheyandi')}</button></div>
        <p className="mt-4 text-[0.9375rem] text-silver">{t('ప్రభుత్వ పోర్టల్‌తో అనుసంధానం లేదు. ఆఫీసులో విన్నదాని ప్రకారం స్థితి మీరే మార్చండి.', 'Not connected to a government portal. Update the status yourself as the office tells you.', 'Govt portal tho link ledu. Office cheppina prakaram status meere update cheyandi.')}</p>
      </> : <>
        <p className="mb-3">{t(`${fmt(CHECKED, l)}న సరిచూశాం.`, `Checked on ${fmt(CHECKED, l)}.`, `${fmt(CHECKED, l)} na check chesam.`)} {canSearch() && t('ఇక్కడ లేనిది అడిగితే వెబ్‌లో వెతుకుతాను.', 'Ask about any other and the assistant searches the web.', 'Ikkada lenidi adigithe web lo vetukutanu.')}</p>
        <label className="relative block"><span className="sr-only">{t('పథకం వెతకండి', 'Search schemes', 'Scheme vetakandi')}</span><Search className="absolute top-3.5 left-3 text-silver" aria-hidden="true" /><input id="find" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t('ఉదా: పింఛన్, రుణం, ఇల్లు', 'Example: pension, loan, house', 'Example: pension, loan, illu')} className="field" style={{ paddingLeft: 46 }} /></label>
        <div className="my-3 flex flex-wrap gap-2">{[['', { te: 'అన్నీ', en: 'All', tl: 'Anni' }], ...Object.entries(GROUPS)].map(([k, n]) => <button key={k} aria-pressed={g === k} onClick={() => setG(k)} className={`min-h-11 rounded-xl border px-3.5 font-semibold ${g === k ? 'border-silver bg-silver text-navy' : 'border-silver/50 bg-navy/75 text-hi'}`}>{pick(n, l)}</button>)}</div>
        <ul className="panel divide-y divide-line overflow-hidden">{list.map(x => { const on = open === x.id, ok = fits(x, p), core = CORE.includes(x.id), mine = core || extra.includes(x.id); return (
          <li key={x.id}><button aria-expanded={on} onClick={() => setOpen(on ? null : x.id)} className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left hover:bg-foam"><span className="flex-1"><b className="block text-[1.125rem] leading-snug text-hi">{pick(x.name, l)}</b><span className={x.off ? 'font-bold text-coral' : ''}>{pick(x.gives, l)}</span>{!ok && !x.off && <span className="block text-[0.9375rem] font-semibold text-sun">{t(`మీ వయసుకు (${p.age}) ఇప్పుడు వర్తించదు`, `Not for your age (${p.age}) now`, `Mee age ki (${p.age}) ippudu vartinchadu`)}</span>}</span><ChevronDown className={`shrink-0 ${on ? 'rotate-180' : ''}`} aria-hidden="true" /></button>
            {on && <div className="px-4 pb-4"><SchemeFacts x={x} l={l} /><div className="mt-3 flex flex-wrap gap-2">{core && <button className="btn btn-main" onClick={() => fix(x.id)}><Mic size={20} aria-hidden="true" />{t('నా అర్హత చూడండి', 'Check my eligibility', 'Naa eligibility check')}</button>}{!x.off && (mine ? <button className="btn btn-line" onClick={() => setView('track')}><Check size={20} aria-hidden="true" />{t('ట్రాకర్‌లో ఉంది', 'In your tracker', 'Tracker lo undi')}</button> : <button data-follow className="btn btn-main" onClick={() => { follow(x.id, true); setView('track'); }}><Plus size={20} aria-hidden="true" />{t('ట్రాకర్‌లో చేర్చండి', 'Track this scheme', 'Tracker lo add cheyandi')}</button>)}</div></div>}</li>); })}
          {!list.length && <li className="p-4"><p className="mb-3">{t('ఈ జాబితాలో లేదు.', 'Not in this list.', 'Ee list lo ledu.')}</p><button className="btn btn-main" onClick={() => ask(q, l)}><Mic size={20} aria-hidden="true" />{t('సహాయకుడిని అడగండి', 'Ask the assistant', 'Assistant ni adagandi')}</button></li>}</ul>
        <p className="mt-3 text-[0.9375rem] text-silver">{t('మొత్తాలు, నియమాలు మారవచ్చు. దరఖాస్తుకు ముందు ఆఫీసులో నిర్ధారించుకోండి. ఇతర పథకాలు: ', 'Amounts and rules can change. Confirm at the office before you apply. More schemes: ', 'Amounts, rules maaravachu. Apply cheyyemundu office lo confirm chesukondi. Inka schemes: ')}<a className="font-semibold text-teal underline" href="https://www.myscheme.gov.in/" target="_blank" rel="noreferrer">myScheme</a></p></>}
    </>
  );
}
