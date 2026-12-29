import { useState } from 'react';
import { BellRing, Check, Clock, Plus, Square, Volume2, X } from 'lucide-react';
import { daysLeft } from '../lib/reminders.js';
import { pick } from '../lib/language.js';
import { fmt, tr } from './ui.jsx';

export const daysText = (r, l) => { const n = daysLeft(r.date); return n < 0 ? tr(l, `${-n} రోజులు దాటింది`, `${-n} days late`, `${-n} rojulu daatindi`) : n === 0 ? tr(l, 'ఈ రోజు', 'Today', 'Ee roju') : n === 1 ? tr(l, 'రేపు', 'Tomorrow', 'Repu') : tr(l, `${n} రోజుల్లో`, `In ${n} days`, `${n} rojullo`); };
export default function ReminderPop({ r, l, test, reading, read, hush, snooze, done, add, close }) {
  const [zz, setZz] = useState(false), t = (...a) => tr(l, ...a);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center p-3 pt-16 sm:pt-20">
      <section role="alertdialog" aria-labelledby="rem-t" data-pop className="pop pointer-events-auto w-full max-w-md rounded-2xl border border-[#ffc76b] bg-navy p-4">
        <div className="flex items-start gap-3">
          <span className="relative grid size-13 shrink-0 place-items-center"><span className="bell-ring absolute inset-0 rounded-full border-2 border-sun" aria-hidden="true" /><span className="grid size-12 place-items-center rounded-full bg-sun text-navy"><BellRing size={26} className="bell" aria-hidden="true" /></span></span>
          <div className="flex-1"><p className="text-[0.9375rem] font-semibold text-sun">{test ? t('పరీక్ష రిమైండర్', 'Test reminder', 'Test reminder') : t('రిమైండర్', 'Reminder', 'Reminder')}</p><h2 id="rem-t" className="text-xl leading-snug font-bold break-words text-hi">{pick(r.t, l)}</h2><p className="font-semibold text-hi">{fmt(r.date, l, { day: 'numeric', month: 'long', year: 'numeric' })}, {daysText(r, l)}</p>{r.n && <p className="mt-1 text-[1rem]">{pick(r.n, l)}</p>}</div>
          <button aria-label={t('మూసివేయండి', 'Close', 'Close')} data-close onClick={close} className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-foam"><X aria-hidden="true" /></button>
        </div>
        {zz ? <div className="mt-4"><p className="mb-2 font-semibold text-hi">{t('మళ్లీ ఎప్పుడు గుర్తు చేయాలి?', 'Remind me again in', 'Malli eppudu gurthu cheyali?')}</p><div className="grid grid-cols-3 gap-2">{[[1 / 6, t('10 నిమిషాలు', '10 minutes', '10 minutes')], [1, t('1 గంట', '1 hour', '1 ganta')], [24, t('రేపు', '1 day', 'Repu')]].map(([h, n]) => <button key={h} data-snooze={h} className="btn btn-line px-2 text-[1rem]" onClick={() => snooze(h)}>{n}</button>)}</div></div>
          : <div className="mt-4 grid grid-cols-2 gap-2">
            <button data-read className="btn btn-main col-span-2" onClick={reading ? hush : read}>{reading ? <Square size={18} fill="currentColor" aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}{reading ? t('ఆపండి', 'Stop reading', 'Aapandi') : t('చదివి వినిపించండి', 'Read Aloud', 'Chadivi vinipinchandi')}</button>
            <button data-snooze-open className="btn btn-line px-2" onClick={() => setZz(true)}><Clock size={18} aria-hidden="true" />{t('తర్వాత', 'Snooze', 'Snooze')}</button>
            <button data-done className="btn btn-line px-2" onClick={done}><Check size={20} aria-hidden="true" />{t('పూర్తయింది', 'Mark Done', 'Ayipoyindi')}</button>
            <button data-add className="col-span-2 flex min-h-11 items-center justify-center gap-2 font-bold text-teal" onClick={add}><Plus size={18} aria-hidden="true" />{t('కొత్త రిమైండర్ చేర్చండి', 'Add Custom Reminder', 'Kotha reminder add cheyandi')}</button></div>}
      </section>
    </div>
  );
}
