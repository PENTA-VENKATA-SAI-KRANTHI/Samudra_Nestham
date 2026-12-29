import { useEffect, useRef, useState } from 'react';
import { BellRing, Check, Plus, Trash2 } from 'lucide-react';
import { allReminders, daysLeft } from '../lib/reminders.js';
import { daysText } from '../components/ReminderPop.jsx';
import { pick } from '../lib/language.js';
import { clock, fmt, tr } from '../components/ui.jsx';

export default function Reminders({ s, set, p, l, notify, testPop, focusAdd }) {
  const [text, setText] = useState(''), [date, setDate] = useState(''), [time, setTime] = useState(''), box = useRef(null), list = allReminders(s, p), t = (...a) => tr(l, ...a);
  useEffect(() => { if (focusAdd) { box.current?.scrollIntoView({ block: 'center' }); box.current?.focus(); } }, [focusAdd]);
  const add = e => {
    e.preventDefault(); if (!text.trim() || !date) return notify(t('పని, తేదీ రెండూ ఇవ్వండి', 'Add both a note and a date', 'Pani, date rendu ivvandi'));
    set(o => ({ own: [...o.own, { id: Date.now().toString(36), profile: p.id, text: text.trim(), date, time }] })); setText(''); setDate(''); setTime(''); notify(t('రిమైండర్ చేర్చాం', 'Reminder added', 'Reminder add ayindi'));
  };
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3"><h2 className="flex-1 basis-36 text-2xl font-bold text-hi">{t('రిమైండర్లు', 'Reminders', 'Reminders')}</h2><button data-test-pop className="btn btn-line" onClick={testPop}><BellRing size={20} aria-hidden="true" />{t('పాప్-అప్ పరీక్షించండి', 'Test Reminder Pop-up', 'Test Reminder Pop-up')}</button></div>
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
        <ul className="panel divide-y divide-line overflow-hidden">{list.map(r => {
          const done = !!s.done[r.key], hot = !done && daysLeft(r.date) <= 3, z = s.snooze?.[r.key];
          return <li key={r.key} className={`flex items-center gap-3 p-3 sm:gap-5 sm:p-4 ${hot ? 'bg-sun-l' : ''}`}>
            <span className={`w-15 shrink-0 rounded-xl border py-1.5 text-center leading-tight ${hot ? 'border-sun text-sun' : 'border-silver/60 text-hi'} ${done ? 'opacity-60' : ''}`}><b className="block text-2xl">{new Date(r.date).getDate()}</b><span className="text-[0.9375rem]">{fmt(r.date, l, { month: 'short' })}</span></span>
            <span className="flex-1"><b className={`block text-[1.125rem] leading-snug break-words ${done ? 'text-soft line-through' : 'text-hi'}`}>{pick(r.t, l)}</b>{r.n && <span className="block text-[0.9375rem] text-soft">{pick(r.n, l)}</span>}<span className={`block text-[1rem] font-bold ${hot ? 'text-sun' : 'text-teal'}`}>{done ? t('పూర్తయింది', 'Done', 'Ayipoyindi') : daysText(r, l)}{r.timed && !done && `, ${clock(r.date)}`}{!done && z > Date.now() && <span className="font-normal text-soft"> ({t('మళ్లీ', 'snoozed to', 'malli')} {clock(z)})</span>}</span></span>
            {r.own && <button aria-label={t('తొలగించండి', 'Delete', 'Delete')} onClick={() => set(o => ({ own: o.own.filter(x => x.id !== r.id) }))} className="grid size-11 shrink-0 place-items-center rounded-xl text-silver hover:bg-foam"><Trash2 size={20} aria-hidden="true" /></button>}
            <button aria-pressed={done} aria-label={t('పూర్తయింది', 'Mark done', 'Ayipoyindi')} onClick={() => set(o => ({ done: { ...o.done, [r.key]: !done } }))} className={`grid size-12 shrink-0 place-items-center rounded-xl border-2 ${done ? 'border-teal bg-act text-white' : 'border-silver/60 text-teal'}`}><Check size={24} strokeWidth={3} aria-hidden="true" /></button>
          </li>;
        })}</ul>
        <form className="panel grid gap-3 p-4" onSubmit={add}>
          <h3 className="text-lg font-bold text-hi">{t('కొత్త రిమైండర్', 'Add a reminder', 'Kotha reminder')}</h3>
          <label className="font-semibold text-hi">{t('ఏం గుర్తు చేయాలి?', 'What for?', 'Emi gurthu cheyali?')}<input id="rtext" ref={box} maxLength={80} value={text} onChange={e => setText(e.target.value)} placeholder={t('ఉదా: లైసెన్స్ రెన్యూవల్', 'Example: renew the licence', 'Example: licence renewal')} className="field mt-1" /></label>
          <div className="grid grid-cols-2 gap-3"><label className="font-semibold text-hi">{t('తేదీ', 'Date', 'Date')}<input id="rdate" type="date" value={date} onChange={e => setDate(e.target.value)} className="field mt-1 px-2" /></label><label className="font-semibold text-hi">{t('సమయం', 'Time', 'Time')}<input id="rtime" type="time" value={time} onChange={e => setTime(e.target.value)} className="field mt-1 px-2" /></label></div>
          <button data-add-rem className="btn btn-main"><Plus size={20} aria-hidden="true" />{t('చేర్చండి', 'Add', 'Add')}</button>
          <p className="text-[0.9375rem] text-soft">{t('యాప్ తెరిచి ఉన్నప్పుడే పాప్-అప్ వస్తుంది.', 'Pop-ups appear while the app is open.', 'App open lo unnappude pop-up vastundi.')}</p>
        </form>
      </div>
    </>
  );
}
