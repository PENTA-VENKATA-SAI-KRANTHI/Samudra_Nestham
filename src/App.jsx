import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, MessageCircleQuestion, Landmark, Mic, TriangleAlert, UserRound } from 'lucide-react';
import { step, FRESH, caseFields } from './lib/agent.js';
import { detectLang, pick, words } from './lib/language.js';
import { decide } from './lib/hear.js';
import { askModel, modelName, setHosted } from './lib/llm.js';
import * as voice from './lib/voice.js';
import { setDownloads } from './lib/print.js';
import { useStore } from './lib/store.js';
import { checkSea, verdict, DEMO, FRESH_MS, canCheck, live, sampleSea } from './lib/sea.js';
import { hasGps, startGps, stopGps, sampleTrack, distance } from './lib/sos.js';
import { DISCLAIMER, Logo, tr } from './components/ui.jsx';
import SeaBar from './components/SeaBar.jsx';
import Sos from './components/Sos.jsx';
import Home from './tabs/Home.jsx';
import Checklist from './tabs/Checklist.jsx';
import Sea from './tabs/Sea.jsx';
import Schemes from './tabs/Schemes.jsx';
import Reminders from './tabs/Reminders.jsx';
import Profile from './tabs/Profile.jsx';
import Documents, { useDesk } from './tabs/Documents.jsx';
import Guide from './components/Guide.jsx';
import Onboard, { Langs } from './tabs/Onboard.jsx';
import Ocean from './components/Ocean.jsx';
import ReminderPop from './components/ReminderPop.jsx';
import { allReminders, dueSoon, ringing } from './lib/reminders.js';
import { PLACES } from './lib/places.js';
import { toProfile } from './lib/profile.js';
import { DOCS, SCHEMES } from './lib/data.js';
import { writeLetter } from './lib/letter.js';
import { schemeName } from './lib/documents.js';
import { logQuery, fromChat } from './lib/queries.js';
import { connect, saveRecords } from './lib/cloud.js';
import { LIBRARY } from './lib/library.js';

const TABS = [['schemes', Landmark, 'ప్రభుత్వ పథకాలు', 'Govt Schemes', 'Govt Schemes', 'పథకాలు', 'Schemes', 'Schemes'], ['checklist', MessageCircleQuestion, 'నా ప్రశ్నలు', 'My Queries', 'Naa queries', 'ప్రశ్నలు', 'Queries', 'Queries'], ['reminders', Bell, 'రిమైండర్లు', 'Reminders', 'Reminders', 'రిమైండర్లు', 'Reminders', 'Reminders']];
const GATES = ['language', 'login', 'intro', 'guide', 'persona'], PAGES = ['home', 'schemes', 'checklist', 'reminders', 'sea', 'profile', 'howto', 'documents'];
// form is the saved fisher profile. lang is the language of the screen and the replies; it follows the person, spoken or typed.
const START = { picked: false, phone: '', intro: false, form: null, lang: 'te', muted: false, handsFree: false, chats: {}, flows: {}, cases: [], asked: {}, done: {}, snooze: {}, own: [], stage: {}, follow: {}, sea: {}, input: '' };
const wait = ms => new Promise(r => setTimeout(r, ms));
const route = h => ({ trip: 'sea', cases: 'checklist' })[h] || h; // names used by older links
const hash = () => { const h = location.hash.slice(1); return route(h); };
// The first step still to be finished decides what may open. Finished steps can be reopened; later ones cannot be skipped to.
function resolve(s, h) {
  const need = !s.picked ? 0 : !s.phone ? 1 : !s.intro ? 3 : !s.form ? 4 : 5, at = GATES.indexOf(h);
  if (need < 5) return at >= 0 && at <= need ? h : need === 3 ? 'intro' : GATES[need];
  return PAGES.includes(h) ? h : 'home';
}

function useMedia(q) { const [mq] = useState(() => matchMedia(q)), [v, set] = useState(mq.matches); useEffect(() => { const f = () => set(mq.matches); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, [mq]); return v; }
const dateIn = (l, d) => new Date(d).toLocaleDateString(l === 'te' ? 'te-IN' : 'en-IN', { day: 'numeric', month: 'long' });

export default function App() {
  const [s, set] = useStore(START);
    const [splash, setSplash] = useState(true); // logo and name for two seconds when the site opens
  useEffect(() => { const t = setTimeout(() => setSplash(false), 2000); return () => clearTimeout(t); }, []);
  const [wanted, setTab] = useState(hash), tab = resolve(s, wanted), main = !GATES.includes(tab);
  const [mode, setMode] = useState('idle'); // idle, listening, thinking, speaking
  const [heard, setHeard] = useState('');
  const [toast, setToast] = useState('');
  const [pop, setPop] = useState(null), [reading, setReading] = useState(false), [focusAdd, setFocusAdd] = useState(0);
  const [ready, bootstrapped] = useState(0);
  const desk = useDesk();
  const [busy, setBusy] = useState(false), [failed, setFailed] = useState(false), [demo, setDemo] = useState('');
  const [track, setTrack] = useState([]), [sailing, setSailing] = useState(false), [sos, setSos] = useState(false), [gps, setGps] = useState('');
  const [, tick] = useState(0), small = useMedia('(max-width: 700px)');
  const now = useRef(s); now.current = s;
  const run = useRef(0), quiet = useRef(0), modeRef = useRef(mode); modeRef.current = mode;
  const l = s.lang, p = useMemo(() => (s.form ? toProfile(s.form) : null), [s.form]), who = useRef(p); who.current = p;

  const notify = useCallback(t => { setToast(t); clearTimeout(notify.t); notify.t = setTimeout(() => setToast(''), 5000); }, []);
  const go = useCallback(t => { t = route(t); location.hash = t; setTab(t); }, []);
  useEffect(() => { const f = () => setTab(hash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { if (hash() !== tab) try { history.replaceState(null, '', `#${tab}`); } catch { /* the page still works without the address */ } }, [tab, wanted]);
  useEffect(() => { document.documentElement.lang = l === 'te' ? 'te' : 'en'; }, [l]);
  useEffect(() => { // extras offered when the app runs inside Claude
    if (!window.claude?.use) return;
    const use = (n, f) => window.claude.use(n).then(async x => { if (x) { await f(x); bootstrapped(v => v + 1); } }, () => {});
    use('sample', setHosted); use('tts', voice.setHostedVoice); use('downloads', setDownloads);
  }, []);

  // On our own website the backend adds Sarvam voice and saves records. Without it everything still works on the phone alone.
  const [online, setOnline] = useState(false);
  useEffect(() => { if (window.claude?.use) return; connect().then(x => x && setOnline(x.records)); const f = () => voice.hasCloud() && voice.wake(); addEventListener('pointerdown', f); return () => removeEventListener('pointerdown', f); }, []);
  useEffect(() => { if (!online || !p) return; const t = setTimeout(() => saveRecords(now.current, p), 1200); return () => clearTimeout(t); }, [online, p, s.asked, s.cases, s.lang]);

  // Sea weather: one automatic check when the saved report is over three hours old, looked at again every ten minutes.
  const place = p?.placeKey, got = s.sea[place], w = demo ? DEMO[demo] : live(got) || !window.claude ? got || null : place ? sampleSea(place) : null;
  const sea = { w, v: verdict(w), busy, failed, demo, setDemo, check: () => refresh() }, tried = useRef({}), checking = useRef(false);
  async function refresh() {
    if (checking.current || !canCheck() || !who.current) return;
    const k = who.current.placeKey; checking.current = true; setBusy(true); setFailed(false); tried.current[k] = Date.now();
    try { const r = await Promise.race([checkSea(k), wait(90000).then(() => { throw new Error('timeout'); })]); set(o => ({ sea: { ...o.sea, [k]: r } })); } catch { setFailed(true); }
    checking.current = false; setBusy(false);
  }
  useEffect(() => {
    const look = () => { tick(n => n + 1); if (!place) return; const at = now.current.sea[place]?.at || 0; if (Date.now() - at > FRESH_MS && Date.now() - (tried.current[place] || 0) > 36e5 && document.visibilityState === 'visible') refresh(); };
    look(); const t = setInterval(look, 6e5); return () => clearInterval(t);
  }, [ready, place, busy]); // eslint-disable-line

  // Boat position. Points are kept only while the app is open.
  const addFix = useCallback(f => { setGps('on'); setTrack(t => { const real = t.filter(x => !x.sample), a = real[real.length - 2]; return [...(a && distance(a.pos, f.pos) < 0.03 ? real.slice(0, -1) : real), f].slice(-300); }); }, []);
  const pretend = useCallback(() => setTrack(t => (t.length ? t : sampleTrack(PLACES[who.current.placeKey].at))), []); // simulated position, always labelled
  const locate = useCallback(() => { if (hasGps()) startGps(addFix, e => { setGps(e.code === 1 ? 'denied' : 'waiting'); if (e.code === 1) pretend(); }); else pretend(); }, [addFix, pretend]);
  const trip = { track, sailing, gps, start: () => { setTrack([]); setSailing(true); locate(); }, stop: () => { stopGps(); setSailing(false); setTrack([]); } };
  const openSos = useCallback(() => { setPop(null); setToast(''); setSos(true); if (!sailingRef.current) locate(); }, [locate]);
  const closeSos = () => { setSos(false); if (!sailing) { stopGps(); setTrack([]); } };
  const sailingRef = useRef(false); sailingRef.current = sailing;
  useEffect(() => stopGps, []);

  // Queries asked before this page kept a list are picked up from the saved conversation.
  useEffect(() => { if (p && !s.asked[p.id]) set(o => ({ asked: { ...o.asked, [p.id]: fromChat(o.chats[p.id] || []) } })); }, [p, s.asked]); // eslint-disable-line

  const stop = useCallback(() => { run.current++; voice.cancelListening(); voice.hush(); setHeard(''); setMode('idle'); }, []);
  useEffect(() => { if (tab !== 'home') stop(); }, [tab, stop]);

  const addMsg = (pid, m) => set(o => ({ chats: { ...o.chats, [pid]: [...(o.chats[pid] || []), { id: Math.random().toString(36).slice(2), ...m }].slice(-60) } }));

  async function speakReply(id, reply, lang) {
    if (now.current.muted) { if (id === run.current) { setMode('idle'); again(id); } return; }
    setMode('speaking');
    const res = await voice.speak({ lang, text: pick(reply.text, lang), te: reply.text.te });
    if (id !== run.current) return;
    if (res === 'novoice') notify(tr(lang, 'ఈ పరికరంలో తెలుగు గొంతు లేదు. సమాధానం తెరపై ఉంది.', 'This device has no voice for this language. The answer is on screen.', 'Ee phone lo Telugu voice ledu. Answer screen meeda undi.'));
    setMode('idle'); if (res === 'ok') again(id);
  }
  function again(id) { if (now.current.handsFree && quiet.current < 2 && id === run.current) setTimeout(() => id === run.current && modeRef.current === 'idle' && startListening(), 350); }

  async function send(text, forcedLang, show, intent) {
    text = text.trim(); if (!text) return;
    const id = ++run.current, st = now.current, me = who.current, pid = me.id;
    voice.cancelListening(); voice.hush(); setHeard(''); setMode('thinking'); set({ input: '' });
    const chat = st.chats[pid] || [], last = [...chat].reverse().find(m => m.from === 'agent');
    const ctx = { text, state: { ...(st.flows[pid] || FRESH), lang: st.lang }, profile: me, cases: st.cases, sea: seaRef.current, lastReply: last && last.reply };
    // One English word such as "yes" or "weather" is not a change of language.
    const w = words(text), lang = forcedLang || (w.length === 1 && detectLang(text, st.lang) === 'en' ? st.lang : detectLang(text, st.lang));
    let r = step({ ...ctx, forced: { lang, intent } });
    addMsg(pid, { from: 'user', lang, text: show || text }); set({ lang });
    voice.mark('reply');
    if (r.unknown && modelName()) {
      const c = new AbortController(), t = setTimeout(() => c.abort(), 45000);
      try {
        const m = await Promise.race([askModel(text, me, chat.slice(-4).map(x => ({ from: x.from, text: x.text })), c.signal), wait(45500).then(() => null)]);
        if (id !== run.current) return;
        const known = m && (m.scheme || ['ekyc', 'submit', 'weather', 'reminders', 'status', 'docs', 'help', 'schemes'].includes(m.intent));
        if (known && m.intent !== 'none') r = step({ ...ctx, forced: { lang, intent: { name: m.intent === 'claim' ? 'claim' : m.intent, scheme: m.intent === 'claim' ? 'insurance' : m.scheme } } });
        else if (m?.reply) r = { ...r, reply: { ...r.reply, text: { [lang]: m.reply }, ai: modelName(), sources: m.sources } };
      } catch { /* keep the honest "I do not know" answer */ } finally { clearTimeout(t); }
      if (id !== run.current) return;
    }
    if (r.effect?.type === 'sos') openSos();
    if (r.effect?.type === 'draft') set(o => ({ cases: [r.effect.draft, ...o.cases] }));
    if (r.effect?.type === 'confirm') set(o => ({ cases: o.cases.map(c => (c.id === r.effect.id ? { ...c, ...r.effect.fields, log: [...c.log, ['opened', Date.now()]] } : c)) }));
    set(o => ({ flows: { ...o.flows, [pid]: r.state }, asked: { ...o.asked, [pid]: logQuery(o.asked[pid], { text: show || text, lang, r, before: ctx.state }) } }));
    addMsg(pid, { from: 'agent', lang: r.lang, text: pick(r.reply.text, r.lang), reply: r.reply });
    await speakReply(id, r.reply, r.lang);
    if (r.effect?.type === 'documents' && run.current === id) checkDocs(r.effect.scheme);
  }

  function startListening() {
    if (!voice.canListen()) return notify(tr(l, 'ఈ బ్రౌజర్‌లో మైక్ పనిచేయదు. Chrome వాడండి, లేదా కింద టైప్ చేయండి.', 'Voice input does not work in this browser. Use Chrome, or type below.', 'Ee browser lo mic pani cheyadu. Chrome vaadandi, leda type cheyandi.'));
    const id = ++run.current, st = now.current;
    voice.hush(); setHeard(''); setMode('listening');
    voice.listenAny({
      prefer: st.lang === 'en' ? 'en-IN' : 'te-IN',
      onWait: () => id === run.current && setMode('thinking'),
      onText: x => id === run.current && setHeard(decide({ ...x, prev: st.lang })?.show || x.te || x.en),
      onEnd: ({ error, ...x }) => {
        if (id !== run.current) return;
        const d = decide({ ...x, prev: st.lang });
        if (d?.retry) { // an English-only listener could not follow, so the person is probably speaking Telugu
          set({ lang: 'te' }); setHeard(''); notify('తెలుగులో వింటున్నాను. మళ్లీ చెప్పండి. / Listening in Telugu. Please say it again.');
          now.current = { ...st, lang: 'te' }; return startListening();
        }
        if (d) { quiet.current = 0; return send(d.text, d.lang, d.show); }
        setMode('idle'); quiet.current++;
        if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(error)) notify(tr(l, 'మైక్ అనుమతి లేదు. బ్రౌజర్‌లో అనుమతించి మళ్లీ నొక్కండి, లేదా టైప్ చేయండి.', 'The microphone is blocked. Allow it in your browser and tap again, or type below.', 'Mic block ayindi. Browser lo allow chesi malli nokkandi, leda type cheyandi.'));
        else if (error === 'cloud') notify(tr(l, 'మాట చేరలేదు. మళ్లీ నొక్కి చెప్పండి, లేదా టైప్ చేయండి.', 'Your voice did not get through. Tap and say it again, or type below.', 'Maata cheraledu. Malli nokki cheppandi, leda type cheyandi.'));
        else if (error === 'network') notify(tr(l, 'మాట గుర్తించడానికి ఇంటర్నెట్ కావాలి.', 'Speech recognition needs the internet.', 'Maata gurtinchadaniki internet kaavali.'));
        else if (error === 'language-not-supported') notify(tr(l, 'ఈ పరికరం ఈ భాషను వినలేదు. Chrome వాడండి.', 'This device cannot listen in this language. Try Chrome.', 'Ee device ee bhasha vinaledu. Chrome vaadandi.'));
        else notify(tr(l, 'ఏమీ వినబడలేదు. మళ్లీ నొక్కి మాట్లాడండి.', 'I did not hear anything. Tap and speak again.', 'Emi vinabadaledu. Malli nokki matladandi.'));
      }
    });
  }
  const seaRef = useRef(sea); seaRef.current = sea;
  const mic = { down: () => { quiet.current = 0; if (mode === 'listening') voice.finishListening(); else startListening(); }, release: () => voice.finishListening() };

  const updateCase = (id, f) => set(o => ({ cases: o.cases.map(c => (c.id === id ? { ...c, ...f(c) } : c)) }));
  const editLetter = (id, en) => updateCase(id, c => ({ letter: { ...c.letter, en } }));
  const confirmDraft = id => { updateCase(id, c => ({ ...caseFields(p, c), log: [...c.log, ['opened', Date.now()]] })); set(o => ({ flows: { ...o.flows, [p.id]: { ...FRESH, lang: o.lang } } })); };
  const saveForm = form => { stop(); if (form.id !== now.current.form?.id) desk.clear(); set(o => ({ form, flows: { ...o.flows, [form.id]: { ...FRESH, lang: o.lang } } })); if (!sailing) setTrack([]); };
  // Document check: open it for a scheme, hear a yes or no, keep the result in My Queries, and turn it into a letter or a reminder.
  const checkDocs = scheme => { if (scheme && SCHEMES[scheme] && scheme !== desk.scheme) desk.patch({ scheme, answers: {}, checked: false, query: null }); go('documents'); };
  function hearAnswer(parse, done) {
    if (mode === 'listening') return voice.finishListening();
    if (!voice.canListen()) return notify(tr(l, 'ఈ బ్రౌజర్‌లో మైక్ పనిచేయదు. బటన్ నొక్కండి.', 'Voice input does not work in this browser. Tap a button.', 'Ee browser lo mic panicheyadu. Button nokkandi.'));
    stop(); const id = ++run.current; setMode('listening');
    voice.listenAny({ prefer: l === 'en' ? 'en-IN' : 'te-IN', onWait: () => id === run.current && setMode('thinking'), onText: () => {}, onEnd: x => {
      if (id !== run.current) return; setMode('idle'); const v = [x.te, x.en].filter(Boolean).map(parse).find(Boolean);
      if (v) done(v); else notify(tr(l, 'అర్థం కాలేదు. మళ్లీ చెప్పండి, లేదా బటన్ నొక్కండి.', 'I did not catch that. Say it again or tap a button.', 'Artham kaledu. Malli cheppandi, leda button nokkandi.'));
    } });
  }
  const checkId = useRef(null);
  const logCheck = (a, reply) => {
    const id = desk.query || (checkId.current = Math.random().toString(36).slice(2)); if (!desk.query) desk.patch({ query: id });
    const q = { id, text: tr(l, `పత్రాల పరిశీలన: ${schemeName(a.scheme, 'te')}`, `Document check: ${schemeName(a.scheme, 'en')}`, `Document check: ${schemeName(a.scheme, 'tl')}`), lang: l, at: Date.now(), reply, sources: null, ai: null, waiting: false, unsure: a.verdict === 'office', check: true, scheme: a.scheme };
    set(o => { const old = (o.asked[p.id] || []); return { asked: { ...o.asked, [p.id]: old.some(x => x.id === id) ? old.map(x => (x.id === id ? { ...x, ...q } : x)) : [q, ...old].slice(0, 60) } }; });
  };
  const openCase = a => {
    const id = Math.random().toString(36).slice(2, 8), draft = { id, profile: p.id, scheme: a.scheme, status: 'draft', issues: a.result.issues, docs: a.result.docs, letter: writeLetter(p, a.result), created: Date.now(), log: [['draft', Date.now()]] };
    set(o => ({ cases: [draft, ...o.cases], asked: { ...o.asked, [p.id]: (o.asked[p.id] || []).map(x => (x.id === desk.query ? { ...x, ref: id } : x)) } })); go('cases');
  };
  const remind = a => {
    const d = new Date(Date.now() + 3 * 864e5), names = a.missing.map(k => pick(DOCS[k], l)).join(', ');
    set(o => ({ own: [...o.own, { id: Date.now().toString(36), profile: p.id, text: tr(l, `సిద్ధం చేయండి: ${names}`, `Get ready: ${names}`, `Ready cheyandi: ${names}`), date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, time: '09:00' }] }));
  };
  const logout = () => { stop(); desk.clear(); setPop(null); set({ phone: '' }); go('login'); };
  const reset = () => { stop(); desk.clear(); setPop(null); setSailing(false); stopGps(); setTrack([]); set({ ...START, lang: l }); go('language'); };

  // Scheme tracker: a status picked by hand moves the case too, when there is one.
  const setStage = (id, n, r) => {
    set(o => ({ stage: { ...o.stage, [`${p.id}:${id}`]: n } }));
    if (r.c) { const st = n >= 4 ? 'resolved' : n >= 2 ? 'submitted' : r.c.docs.some(d => !d.have) ? 'action' : 'ready'; if (st !== r.c.status) updateCase(r.c.id, c => ({ status: st, log: [...c.log, [st === 'action' || st === 'ready' ? 'opened' : st, Date.now()]] })); }
  };
  const ask = (t, lang, intent) => { go('home'); setTimeout(() => send(t, lang, null, intent), 80); };
  const fix = id => {
    const k = SCHEMES[id], n = k ? k.short : LIBRARY.find(x => x.id === id).name;
    ask({ te: `${n.te}: ఏం అడ్డుగా ఉందో చూసి సరిచేయండి`, en: `${n.en}: find what is blocking it and fix it`, tl: `${n.tl || n.en}: emi block ayindo chusi fix cheyandi` }[l], l, k ? { name: id === 'ban' && p.banAid === 'held' ? 'missing' : 'check', scheme: id } : { name: 'lib', id });
  };

  // Reminder pop-ups
  const aloud = async (text, lang) => { stop(); const id = ++run.current; setMode('speaking'); setReading(true); const res = await voice.speak({ lang, text: pick(text, lang), te: text.te }); if (id !== run.current) return; setMode('idle'); setReading(false); if (res === 'novoice') notify(tr(l, 'ఈ పరికరంలో ఈ భాష గొంతు లేదు.', 'This device has no voice for this language.', 'Ee phone lo ee bhasha voice ledu.')); };
  useEffect(() => { if (mode !== 'speaking') setReading(false); }, [mode]);
  useEffect(() => {
    if (!main || pop || sos || mode !== 'idle') return;
    const look = () => { const r = who.current && ringing(now.current, who.current); if (r) { setPop({ r }); navigator.vibrate?.([120, 80, 120]); } };
    const a = setTimeout(look, 1500), b = setInterval(look, 20000); return () => { clearTimeout(a); clearInterval(b); };
  }, [main, pop, sos, mode, s.done, s.snooze, s.own, s.cases, p]);
  const testPop = () => { const all = allReminders(s, p), open = all.filter(r => !s.done[r.key]); setPop({ r: (open.length ? open : all)[0], test: true }); navigator.vibrate?.([120, 80, 120]); };
  const endPop = patch => { if (reading) stop(); if (patch) set(patch); setPop(null); };
  const rest = (key, ms) => o => ({ snooze: { ...o.snooze, [key]: Date.now() + ms } });
  const popUp = pop && main && !sos && <ReminderPop key={pop.r.key} r={pop.r} l={l} test={pop.test} reading={reading} hush={stop}
    read={() => aloud({ te: `గుర్తు చేస్తున్నాను. ${pop.r.t.te}. ${dateIn('te', pop.r.date)}. ${pop.r.n?.te || ''}`, en: `Reminder. ${pop.r.t.en}. ${dateIn('en', pop.r.date)}. ${pop.r.n?.en || ''}` }, l)}
    snooze={h => { endPop(rest(pop.r.key, h * 36e5)); notify(tr(l, 'తర్వాత గుర్తు చేస్తాను', 'I will remind you again', 'Tarvata gurthu chestanu')); }} done={() => endPop(o => ({ done: { ...o.done, [pop.r.key]: true } }))}
    add={() => { endPop(pop.test ? null : rest(pop.r.key, 864e5)); setFocusAdd(n => n + 1); go('reminders'); }} close={() => endPop(pop.test ? null : rest(pop.r.key, 864e5))} />;

  const note = <div role="status" className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-4">{toast && <p data-toast className="enter max-w-md rounded-xl border border-silver bg-navy px-4 py-3 text-center text-lg font-semibold text-white shadow-2xl">{toast}</p>}</div>;
    if (splash) return <><Ocean line={0.82} spot={small ? 0.56 : 0.73} /><div data-splash className="enter fixed inset-0 z-10 flex flex-col items-center justify-center gap-5 px-6 pb-[30vh] text-center"><Logo size={small ? 132 : 168} /><h1 lang="en" className="text-4xl font-bold text-hi [text-shadow:0_2px_16px_#041524] md:text-6xl">Samudra Nestham</h1></div></>;
  if (!main) return <><Ocean line={small ? 0.8 : 0.66} spot={small ? 0.56 : 0.73} /><Onboard route={tab} s={s} set={set} l={l} next={go} notify={notify} aloud={aloud} finish={f => { setToast(''); saveForm(f); go('home'); }} />{note}</>;

  const badge = { checklist: s.cases.filter(c => c.profile === p.id && ['action', 'draft'].includes(c.status)).length, reminders: dueSoon(s, p).length };
  const Count = ({ n }) => <i className="grid h-5 min-w-5 place-items-center rounded-full bg-red px-1 text-[0.8125rem] text-white not-italic">{n}</i>;
  const name = l === 'te' ? 'సముద్ర నేస్తం' : 'Samudra Nestham', account = tr(l, 'ప్రొఫైల్', 'Profile', 'Profile');
  const shared = { s, set, p, l, go, notify, updateCase, editLetter, confirmDraft, sea, trip, sos: openSos, ask, fix, setStage, aloud, checkDocs, mode };
  const pages = { checklist: () => <Checklist {...shared} />, sea: () => <Sea {...shared} />, schemes: () => <Schemes {...shared} />, reminders: () => <Reminders {...shared} testPop={testPop} focusAdd={focusAdd} />, profile: () => <Profile {...shared} saveForm={saveForm} logout={logout} reset={reset} />,
    documents: () => <Documents {...shared} desk={desk} hearAnswer={hearAnswer} openCase={openCase} remind={remind} logCheck={logCheck} />,
    howto: () => <div className="panel mx-auto max-w-md p-4 sm:p-5"><Guide l={l} aloud={aloud} done={() => go('home')} label={tr(l, 'సరే, మాట్లాడదాం', 'Done, start talking', 'Sare, matladadam')} /></div> };

  return (
    <div className="shell flex h-full">
      <Ocean mode={mode} line={0.72} spot={0.6} />
      {/* computer: fixed sidebar */}
      <aside className="bar z-20 hidden w-52 shrink-0 flex-col gap-1.5 border-r border-line p-3 md:flex lg:w-62 lg:p-4">
        <button data-home onClick={() => go('home')} aria-current={tab === 'home' ? 'page' : undefined} aria-label={`${name}, ${tr(l, 'మాట్లాడండి', 'voice agent', 'voice agent')}`} className="mb-4 flex min-h-13 items-center gap-2.5 rounded-xl px-1 text-left hover:bg-foam"><Logo size={56} /><h1 className="text-lg leading-tight font-bold text-hi lg:text-xl">{name}</h1></button>
        <nav aria-label="Main" className="grid gap-1.5">{TABS.map(([id, I, ...n]) => <button key={id} data-tab={id} onClick={() => go(id)} aria-current={tab === id ? 'page' : undefined} className={`flex min-h-13 items-center gap-3 rounded-xl border px-3 text-left text-[1.0625rem] leading-tight font-bold ${tab === id ? 'border-teal/60 bg-abyss text-hi' : 'border-transparent text-silver hover:bg-foam hover:text-hi'}`}><I size={24} className={`shrink-0 ${tab === id ? 'text-teal' : ''}`} aria-hidden="true" /><span className="flex-1">{tr(l, ...n)}</span>{badge[id] > 0 && <Count n={badge[id]} />}</button>)}
          <button data-sosbtn onClick={openSos} className="mt-2 flex min-h-14 items-center gap-3 rounded-xl border border-[#ff8d84]/60 bg-[linear-gradient(180deg,#d02a20,#a3160f)] px-3 text-left text-xl font-bold text-white shadow-[0_.4rem_1.6rem_rgb(196_35_27/.35)] hover:brightness-110"><TriangleAlert size={26} className="shrink-0" aria-hidden="true" />SOS</button></nav>
        <button data-profile onClick={() => go('profile')} aria-current={tab === 'profile' ? 'page' : undefined} className={`mt-auto flex min-h-14 items-center gap-3 rounded-xl border px-3 text-left leading-tight ${tab === 'profile' ? 'border-teal/60 bg-abyss' : 'border-line hover:bg-foam'}`}><UserRound size={24} className="shrink-0 text-teal" aria-hidden="true" /><span className="flex-1"><b className="block truncate text-hi">{pick(p.name, l)}</b><span className="text-[0.9375rem] text-soft">{account}</span></span></button>
      </aside>

      <div className="flex h-full flex-1 flex-col">
        {/* weather and profile stay on top of every screen */}
        <header className="bar z-20 flex shrink-0 items-center gap-2 border-b border-line p-2 text-white md:gap-3 md:px-4 md:py-2.5">
          <SeaBar sea={sea} p={p} l={l} go={go} />
          <Langs l={l} set={o => { if (mode !== 'idle') stop(); set(o); }} className="hidden shrink-0 lg:grid" />
          <button data-profile onClick={() => go('profile')} aria-current={tab === 'profile' ? 'page' : undefined} aria-label={account} className={`grid size-13 shrink-0 place-items-center rounded-full border-2 md:size-12 ${tab === 'profile' ? 'border-teal bg-abyss text-teal' : 'border-silver/60 bg-foam hover:bg-white/15'}`}><UserRound size={24} aria-hidden="true" /></button>
        </header>
        <main className="relative min-h-0 flex-1">
          {tab === 'home' ? <Home {...shared} chat={s.chats[p.id] || []} flow={s.flows[p.id] || FRESH} mode={mode} heard={heard} mic={mic} send={send} stop={stop} clear={() => { stop(); set(o => ({ chats: { ...o.chats, [p.id]: [] }, flows: { ...o.flows, [p.id]: { ...FRESH, lang: l } } })); }}
            mute={() => { if (!s.muted) { voice.hush(); if (mode === 'speaking') setMode('idle'); } set({ muted: !s.muted }); }} replay={m => { stop(); const id = ++run.current; if (s.muted) set({ muted: false }); now.current = { ...now.current, muted: false, handsFree: false }; speakReply(id, m.reply, m.reply.text[l] ? l : m.lang); }} />
            : <><div key={tab} className="rise h-full overflow-y-auto"><div className="mx-auto max-w-6xl px-3 py-5 pb-24 sm:px-6">{pages[tab]()}<p lang="en" className="mt-6 text-center text-[0.875rem] text-silver">{DISCLAIMER}</p></div></div>
              <button data-talk onClick={() => go('home')} aria-label={tr(l, 'వాయిస్ ఏజెంట్‌తో మాట్లాడండి', 'Back to the voice agent', 'Voice agent tho matladandi')} className="absolute right-4 bottom-4 z-10 flex min-h-14 min-w-14 items-center justify-center gap-2 rounded-full border-2 border-white bg-[linear-gradient(160deg,#ffffff,#b9c7d0)] text-[1.0625rem] font-bold text-navy md:px-5 shadow-[0_.4rem_1.6rem_rgb(0_0_0/.5)]"><Mic size={26} aria-hidden="true" /><span className="hidden md:inline">{tr(l, 'మాట్లాడండి', 'Talk', 'Matladandi')}</span></button></>}
        </main>
        {/* phone: four large buttons */}
        <nav aria-label="Main" className="bar z-20 grid shrink-0 grid-cols-4 border-t border-line md:hidden">{TABS.map(([id, I, , , , ...n]) => <button key={id} data-tab={id} onClick={() => go(tab === id ? 'home' : id)} aria-current={tab === id ? 'page' : undefined} className={`flex min-h-17 flex-col items-center justify-center gap-1 border-t-3 text-[0.8125rem] leading-tight font-bold ${tab === id ? 'border-teal bg-abyss text-teal' : 'border-transparent text-silver'}`}><span className="relative"><I size={27} aria-hidden="true" />{badge[id] > 0 && <span className="absolute -top-1.5 -right-3.5"><Count n={badge[id]} /></span>}</span>{tr(l, ...n)}</button>)}
          <button data-sosbtn onClick={openSos} className="flex min-h-17 flex-col items-center justify-center bg-[linear-gradient(180deg,#d02a20,#a3160f)] text-lg leading-tight font-bold text-white"><TriangleAlert size={28} aria-hidden="true" />SOS</button></nav>
      </div>
      {sos && <Sos p={p} l={l} track={track} gps={gps} fallback={pretend} notify={notify} close={closeSos} />}
      {popUp}{note}
    </div>
  );
}
