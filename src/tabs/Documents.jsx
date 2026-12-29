import { useCallback, useEffect, useRef, useState } from 'react';
import { BellPlus, Camera, Check, CircleHelp, ExternalLink, FilePlus2, FileText, LoaderCircle, Mic, RotateCcw, ScanText, ShieldCheck, TriangleAlert, Trash2, Volume2, X } from 'lucide-react';
import { SCHEMES, BOATS } from '../lib/data.js';
import { QUESTIONS } from '../lib/agent.js';
import { pick } from '../lib/language.js';
import { TYPES, TITLE, GUIDANCE, assess, nextStep, schemeName, summary } from '../lib/documents.js';
import { SAMPLE_DOCS, drawSample, prepare } from '../lib/docfile.js';
import { readDocument } from '../lib/cloud.js';
import { fmt, tr } from '../components/ui.jsx';

const uid = () => Math.random().toString(36).slice(2, 10), MOST = 10;
const BLANK = { type: '', name: '', yob: null, district: '', active: null, boat: null, until: null, account: null, last4: null, check: [] };
const NEW = { scheme: 'ban', items: [], answers: {}, checked: false, query: null };

// The documents being checked. They live in memory only, so a photo is gone when the page closes or the person logs out.
export function useDesk() {
  const [desk, setDesk] = useState(NEW), jobs = useRef({ open: 0, line: [] }), gone = useRef(new Set());
  const patch = useCallback(f => setDesk(d => ({ ...d, ...(typeof f === 'function' ? f(d) : f) })), []);
  const item = useCallback((id, f) => patch(d => ({ items: d.items.map(x => (x.id === id ? { ...x, ...f } : x)) })), [patch]);
  const next = useCallback(() => { // three at a time
    const q = jobs.current;
    while (q.open < 3 && q.line.length) {
      const it = q.line.shift(); if (gone.current.has(it.id)) continue;
      q.open++; item(it.id, { state: 'reading', err: null });
      (async () => {
        try {
          const blob = it.sample != null ? await drawSample(SAMPLE_DOCS[it.sample]) : await prepare(it.file);
          item(it.id, { url: URL.createObjectURL(blob) });
          const read = await readDocument(blob, it.sample != null ? 20000 : 58000);
          item(it.id, { state: 'done', read: { ...BLANK, ...read }, live: true });
        } catch (e) {
          if (it.sample != null) item(it.id, { state: 'done', read: SAMPLE_DOCS[it.sample].read, live: false });
          else item(it.id, { state: 'failed', err: e.code || 'read', read: BLANK });
        }
        q.open--; next();
      })();
    }
  }, [item]);
  const add = useCallback(list => { const fresh = list.map(x => ({ id: uid(), state: 'waiting', read: null, ...x })); patch(d => ({ items: [...d.items, ...fresh], checked: false })); jobs.current.line.push(...fresh); next(); }, [patch, next]);
  const retry = it => { jobs.current.line.push(it); item(it.id, { state: 'waiting', err: null }); next(); };
  const remove = it => { gone.current.add(it.id); if (it.url) URL.revokeObjectURL(it.url); patch(d => ({ items: d.items.filter(x => x.id !== it.id), checked: false })); };
  const clear = useCallback(() => setDesk(d => { d.items.forEach(x => { gone.current.add(x.id); if (x.url) URL.revokeObjectURL(x.url); }); jobs.current.line = []; return NEW; }), []);
  return { ...desk, patch, item, add, retry, remove, clear };
}

const ERR = {
  size: ['ఫైల్ చాలా పెద్దది. 4 MB లోపు ఫైల్ ఇవ్వండి.', 'This file is too large. Use one under 4 MB.', 'File chala peddadi. 4 MB lopu file ivvandi.'],
  type: ['ఈ ఫైల్ తెరవలేకపోయాం. JPG, PNG లేదా PDF వాడండి.', 'This file could not be opened. Use JPG, PNG or PDF.', 'Ee file open avvaledu. JPG, PNG leda PDF vaadandi.'],
  offline: ['ఇప్పుడు చదవలేం. ఇది ఏ పత్రమో మీరే ఎంచుకోండి.', 'Reading is not available now. Choose what this document is.', 'Ippudu chadavalem. Idi ey document o meere select cheyandi.'],
  read: ['చదవలేకపోయాం. మళ్లీ ప్రయత్నించండి, లేదా ఏ పత్రమో ఎంచుకోండి.', 'Could not read it. Try again, or choose what it is.', 'Chadavaleka poyam. Malli try cheyandi, leda ey document o select cheyandi.']
};
const Label = ({ t, warn, l, children }) => <label className="block text-[0.9375rem] font-semibold text-soft">{t}{warn && <b className="ml-2 text-sun">{tr(l, 'సరిచూడండి', 'Please check', 'Check cheyandi')}</b>}<span className="mt-1 block">{children}</span></label>;

function Item({ it, l, desk }) {
  const t = (...a) => tr(l, ...a), r = it.read, warn = k => r?.check?.includes(k), busy = it.state === 'waiting' || it.state === 'reading';
  const edit = f => { desk.item(it.id, { read: { ...r, ...f, check: r.check.filter(k => !(k in f)) } }); desk.patch({ checked: false }); };
  return (
    <li data-doc={it.state} className="panel p-3.5">
      <div className="flex items-center gap-3">
        {it.url && !(it.file?.type === 'application/pdf') ? <img src={it.url} alt="" className="h-14 w-20 shrink-0 rounded-lg border border-line object-cover" /> : <span className="grid h-14 w-20 shrink-0 place-items-center rounded-lg bg-foam"><FileText className="text-teal" aria-hidden="true" /></span>}
        <div className="flex-1"><b className="block leading-snug break-words text-hi">{r?.type ? pick(TYPES[r.type], l) : it.sample != null ? SAMPLE_DOCS[it.sample].title : it.file?.name || t('పత్రం', 'Document', 'Document')}</b>
          <span role="status" className={`flex items-center gap-1.5 text-[0.9375rem] ${it.state === 'failed' ? 'text-sun' : it.state === 'done' ? 'text-ok' : 'text-soft'}`}>{busy ? <><LoaderCircle size={17} className="shrink-0 animate-spin" aria-hidden="true" />{it.state === 'waiting' ? t('వేచి ఉంది', 'Waiting', 'Waiting') : t('చదువుతున్నాం', 'Reading', 'Chaduvutunnam')}</> : it.state === 'done' ? <><Check size={17} className="shrink-0" aria-hidden="true" />{it.live ? t('AI చదివింది', 'Read by AI', 'AI chadivindi') : t('నమూనా ఫలితం', 'Sample result', 'Sample result')}</> : t(...(ERR[it.err] || ERR.read))}</span></div>
        <button aria-label={t('తీసేయండి', 'Remove', 'Remove')} onClick={() => desk.remove(it)} className="grid size-11 shrink-0 place-items-center rounded-xl text-silver hover:bg-foam"><Trash2 size={20} aria-hidden="true" /></button>
      </div>
      {!busy && !['size', 'type'].includes(it.err) && <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Label l={l} warn={warn('type')} t={t('ఇది ఏ పత్రం', 'What this is', 'Idi ey document')}><select data-type value={r.type} onChange={e => edit({ type: e.target.value })} className="field px-2"><option value="" disabled>{t('ఎంచుకోండి', 'Choose', 'Select cheyandi')}</option>{Object.keys(TYPES).map(k => <option key={k} value={k}>{pick(TYPES[k], l)}</option>)}</select></Label>
        <Label l={l} warn={warn('name')} t={t('పేరు', 'Name', 'Peru')}><input value={r.name} maxLength={60} onChange={e => edit({ name: e.target.value })} className="field" /></Label>
        {['aadhaar', 'fisher', 'ration', 'licence'].includes(r.type) && <Label l={l} warn={warn('yob')} t={t('పుట్టిన సంవత్సరం', 'Year of birth', 'Puttina year')}><input inputMode="numeric" value={r.yob || ''} maxLength={4} onChange={e => edit({ yob: +e.target.value.replace(/\D/g, '') || null })} className="field" /></Label>}
        {['boatreg', 'licence'].includes(r.type) && <Label l={l} warn={warn('boat')} t={t('పడవ రకం', 'Boat type', 'Boat type')}><select value={r.boat || ''} onChange={e => edit({ boat: e.target.value || null })} className="field px-2"><option value="">{t('తెలియదు', 'Not known', 'Teliyadu')}</option>{Object.keys(BOATS).map(k => <option key={k} value={k}>{pick(BOATS[k], l)}</option>)}</select></Label>}
        {(r.last4 || r.until || r.account) && <p className="self-end text-[0.9375rem] text-soft sm:col-span-2">{[r.last4 && t(`చివరి అంకెలు ${r.last4}`, `Ends in ${r.last4}`, `Last digits ${r.last4}`), r.account && t('ఖాతా నంబరు కనిపిస్తోంది', 'Account number is visible', 'Account number kanipistondi'), r.until && t(`${fmt(r.until, l)} వరకు చెల్లుతుంది`, `Valid until ${fmt(r.until, l)}`, `${fmt(r.until, l)} varaku valid`)].filter(Boolean).join(' · ')}</p>}
      </div>}
      {it.state === 'failed' && !['size', 'type'].includes(it.err) && <button data-retry className="btn btn-line mt-3" onClick={() => desk.retry(it)}><RotateCcw size={18} aria-hidden="true" />{t('మళ్లీ చదవండి', 'Try again', 'Malli try cheyandi')}</button>}
    </li>
  );
}

const MARK = { ok: [Check, 'text-ok', ['సరిపోయింది', 'Met', 'Match ayindi']], no: [X, 'text-coral', ['సరిపోలేదు', 'Not met', 'Match avvaledu']], ask: [CircleHelp, 'text-sun', ['నిర్ధారించాలి', 'Need to confirm', 'Confirm cheyali']] };
const Line = ({ I, c, name, tag }) => <li className="flex items-center gap-2.5 py-2"><I size={20} strokeWidth={2.6} className={`shrink-0 ${c}`} aria-hidden="true" /><span className="flex-1 leading-snug text-hi">{name}</span><b className={`shrink-0 text-[0.9375rem] ${c}`}>{tag}</b></li>;
const HEAD = 'mt-4 mb-1 font-bold text-soft';

function Report({ a, l, desk, say, hearAnswer, mode, openCase, remind }) {
  const t = (...x) => tr(l, ...x), good = a.verdict === 'potential', k = a.questions[0], q = k && QUESTIONS[k], [told, setTold] = useState(false);
  const reply = v => { if (v) desk.patch(d => ({ answers: { ...d.answers, [k]: v } })); };
  useEffect(() => setTold(false), [a.scheme]);
  return (
    <section data-report={a.verdict} aria-live="polite" className="panel mt-5 p-4 sm:p-5">
      <p className="text-soft">{schemeName(a.scheme, l)}</p>
      <h3 className={`flex items-start gap-2.5 text-2xl leading-tight font-bold ${good ? 'text-ok' : 'text-sun'}`}>{good ? <ShieldCheck size={30} className="shrink-0" aria-hidden="true" /> : <TriangleAlert size={30} className="shrink-0" aria-hidden="true" />}{pick(TITLE[a.verdict], l)}</h3>
      <p data-guidance className="mt-1 text-[0.9375rem] text-soft">{pick(GUIDANCE, l)}</p>
      {q && <div data-question={k} className="mt-4 rounded-xl border border-teal/50 bg-aqua p-3.5">
        <p className="flex items-center gap-2 text-lg leading-snug font-bold text-hi"><span className="flex-1">{pick(q.q, l)}</span><button aria-label={t('ప్రశ్న వినండి', 'Hear the question', 'Question vinandi')} onClick={() => say(q.q)} className="grid size-11 shrink-0 place-items-center rounded-xl text-teal hover:bg-foam"><Volume2 aria-hidden="true" /></button></p>
        <div className="mt-2 grid grid-cols-2 gap-2">{q.chips.map((c, i) => <button key={i} data-answer onClick={() => reply(q.parse(c.en))} className="btn btn-line px-2 py-1 leading-tight">{pick(c, l)}</button>)}<button data-answer-mic onClick={() => hearAnswer(q.parse, reply)} className="btn btn-main px-2 py-1 leading-tight"><Mic size={20} aria-hidden="true" />{mode === 'listening' ? t('వింటున్నాను', 'Listening', 'Vintunnanu') : mode === 'thinking' ? t('ఆలోచిస్తున్నాను', 'Thinking', 'Aalochistunnanu') : t('మాట్లాడి చెప్పండి', 'Say it', 'Matladi cheppandi')}</button></div>
      </div>}
      <div className="grid gap-x-8 md:grid-cols-2">
        <div><h4 className={HEAD}>{t('పత్రాలు', 'Documents', 'Documents')}</h4><ul className="divide-y divide-line">{a.have.filter(d => d !== 'other').map(d => <Line key={d} I={Check} c="text-ok" name={pick(TYPES[d], l)} tag={t('ఉంది', 'Available', 'Undi')} />)}{a.missing.map(d => <Line key={d} I={X} c="text-sun" name={pick(TYPES[d], l)} tag={t('లేదు', 'Missing', 'Ledu')} />)}</ul></div>
        <div><h4 className={HEAD}>{t('ఇతర నిబంధనలు', 'Other requirements', 'Itara rules')}</h4><ul className="divide-y divide-line">{a.checks.map((c, i) => { const [I, col, tag] = MARK[c.status]; return <Line key={i} I={I} c={col} name={c.key === 'age' && c.status === 'ask' ? t('వయసు', 'Age', 'Age') : pick(c.t, l)} tag={t(...tag)} />; })}</ul></div>
      </div>
      {a.notes.map(n => <p key={n.en} className="mt-3 flex gap-2 rounded-xl bg-sun-l p-3 text-sun"><TriangleAlert size={20} className="mt-0.5 shrink-0" aria-hidden="true" />{pick(n, l)}</p>)}
      <h4 className={HEAD}>{t('తర్వాత ఏం చేయాలి', 'What to do next', 'Tarvata emi cheyali')}</h4><p data-next className="text-lg leading-snug font-semibold text-hi">{pick(nextStep(a), l)}</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <button data-listen className="btn btn-line" onClick={() => say(summary(a))}><Volume2 size={20} aria-hidden="true" />{t('మళ్లీ వినండి', 'Listen again', 'Malli vinandi')}</button>
        <button data-letter className="btn btn-main" onClick={() => openCase(a)}><FileText size={20} aria-hidden="true" />{t('అభ్యర్థన పత్రం రాయండి', 'Write my request letter', 'Request letter rayandi')}</button>
        {a.missing.length > 0 && <button data-remind disabled={told} className="btn btn-line" onClick={() => { remind(a); setTold(true); }}><BellPlus size={20} aria-hidden="true" />{told ? t('రిమైండర్ పెట్టాం', 'Reminder set', 'Reminder pettam') : t('3 రోజుల్లో గుర్తు చేయండి', 'Remind me in 3 days', '3 days lo gurthu cheyandi')}</button>}
      </div>
      <h4 className={HEAD}>{t('ఆధారం', 'Source', 'Source')}</h4>{SCHEMES[a.scheme].sources.map(([n, u]) => <a key={u} href={u} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-2 font-semibold break-words text-teal underline"><ExternalLink size={17} className="shrink-0" aria-hidden="true" />{n}</a>)}
    </section>
  );
}

export default function Documents({ s, set, p, l, desk, aloud, hearAnswer, mode, openCase, remind, logCheck }) {
  const t = (...a) => tr(l, ...a), files = useRef(null), camera = useRef(null), [want, setWant] = useState(null), end = useRef(null);
  const busy = desk.items.some(x => ['waiting', 'reading'].includes(x.state)), ready = desk.items.filter(x => x.read?.type).map(x => x.read);
  const a = desk.checked && ready.length ? assess({ scheme: desk.scheme, docs: ready, answers: desk.answers, profile: p }) : null;
  const say = text => aloud(text, l), key = a && JSON.stringify([desk.scheme, desk.answers]);
  useEffect(() => { // each new result is saved to My Queries and spoken; an open question is asked straight after it
    if (!a) return; logCheck(a, summary(a));
    if (!s.muted) { const q = a.questions[0] && QUESTIONS[a.questions[0]].q, m = summary(a); say(q ? Object.fromEntries(['te', 'en', 'tl'].map(x => [x, `${m[x]} ${q[x]}`])) : m); }
    if (!Object.keys(desk.answers).length) end.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [key]); // eslint-disable-line
  const open = k => (k === 'camera' ? camera : files).current?.click();
  const start = k => (s.docOk ? open(k) : setWant(k));
  const took = e => { const room = MOST - desk.items.length, list = [...e.target.files].slice(0, room); e.target.value = ''; if (list.length) desk.add(list.map(file => ({ file }))); };
  return (
    <div className="mx-auto max-w-4xl">
      <h2 className="text-2xl font-bold text-hi">{t('నా పత్రాలు సరిచూడండి', 'Check my documents', 'Naa documents check cheyandi')}</h2>
      <p className="mb-4">{t('ఏ పత్రం ఉందో, ఏది లేదో, తర్వాత ఏం చేయాలో చెబుతాం.', 'See which papers you have, what is missing and what to do next.', 'Ey document undi, edi ledu, tarvata emi cheyalo cheptam.')}</p>
      <h3 className="mb-2 font-bold text-soft">1. {t('పథకం', 'Scheme', 'Scheme')}</h3>
      <div role="group" className="mb-5 flex flex-wrap gap-2">{Object.keys(SCHEMES).map(k => <button key={k} data-scheme={k} aria-pressed={desk.scheme === k} onClick={() => desk.patch({ scheme: k, answers: {}, checked: false, query: null })} className={`min-h-12 rounded-xl border px-3.5 font-semibold ${desk.scheme === k ? 'border-silver bg-silver text-navy' : 'border-silver/50 bg-navy/75 text-hi'}`}>{schemeName(k, l)}</button>)}</div>
      <h3 className="mb-2 font-bold text-soft">2. {t('పత్రాలు చేర్చండి', 'Add documents', 'Documents add cheyandi')}</h3>
      <input ref={files} data-files type="file" multiple accept="image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf" className="hidden" onChange={took} /><input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={took} />
      {want ? <div data-consent className="panel p-4"><h4 className="flex items-center gap-2 text-lg font-bold text-hi"><ShieldCheck className="shrink-0 text-teal" aria-hidden="true" />{t('పంపే ముందు', 'Before you send a document', 'Pampe mundu')}</h4>
        <p className="mt-1.5">{t('చదవడం కోసం ఫోటో Sarvam AIకి వెళ్తుంది. మా యాప్ ఫోటోను దాచదు. ఇది నమూనా యాప్, కాబట్టి నమూనా పత్రాలు వాడటం మంచిది.', 'The photo is sent to Sarvam AI to be read. Our app does not save the photo. This is a prototype, so sample documents are recommended.', 'Chadavadaniki photo Sarvam AI ki veltundi. Maa app photo ni save cheyadu. Idi prototype, kabatti sample documents vaadatam manchidi.')}</p>
        <div className="mt-3 flex flex-wrap gap-2"><button data-agree className="btn btn-main" onClick={() => { const k = want; set({ docOk: true }); setWant(null); open(k); }}>{t('సరే, ఫోటో ఇస్తాను', 'I agree, continue', 'Sare, continue')}</button><button className="btn btn-line" onClick={() => setWant(null)}>{t('వద్దు', 'Cancel', 'Cancel')}</button></div></div>
        : <div className="grid gap-2 sm:grid-cols-3"><button disabled={desk.items.length >= MOST} className="btn btn-main" onClick={() => start('camera')}><Camera size={20} aria-hidden="true" />{t('ఫోటో తీయండి', 'Take a photo', 'Photo teeyandi')}</button><button data-choose disabled={desk.items.length >= MOST} className="btn btn-line" onClick={() => start('files')}><FilePlus2 size={20} aria-hidden="true" />{t('ఫైల్ ఎంచుకోండి', 'Choose files', 'Files select cheyandi')}</button><button data-samples disabled={desk.items.some(x => x.sample != null)} className="btn btn-line" onClick={() => desk.add(SAMPLE_DOCS.map((_, i) => ({ sample: i })))}><ScanText size={20} aria-hidden="true" />{t('నమూనా పత్రాలతో చూడండి', 'Try with sample documents', 'Sample documents tho try')}</button></div>}
      {desk.items.length > 0 && <><h3 className="mt-5 mb-2 font-bold text-soft">3. {t('చదివినవి సరిచూడండి', 'Check what was read', 'Chadivinavi check cheyandi')}</h3><ul className="grid gap-3">{desk.items.map(it => <Item key={it.id} it={it} l={l} desk={desk} />)}</ul>
        <button data-check disabled={busy || !ready.length || desk.checked} className="btn btn-main mt-3 min-h-14 w-full text-lg" onClick={() => desk.patch({ checked: true })}>{busy ? <LoaderCircle size={21} className="animate-spin" aria-hidden="true" /> : <Check size={21} aria-hidden="true" />}{busy ? t('పత్రాలు చదువుతున్నాం', 'Reading your documents', 'Documents chaduvutunnam') : t('ఇవి సరిగ్గా ఉన్నాయి, అర్హత చూడండి', 'These are correct, check eligibility', 'Ivi correct, eligibility choodandi')}</button></>}
      <div ref={end} className="scroll-mt-3">{a && <Report a={a} l={l} desk={desk} say={say} hearAnswer={hearAnswer} mode={mode} openCase={openCase} remind={remind} />}</div>
    </div>
  );
}
