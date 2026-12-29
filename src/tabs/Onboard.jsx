import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Phone, ShieldCheck } from 'lucide-react';
import ProfileForm from '../components/ProfileForm.jsx';
import Guide from '../components/Guide.jsx';
import { digits, validPhone } from '../lib/profile.js';
import { DISCLAIMER, Logo, tr } from '../components/ui.jsx';

export const LANGS = [['te', 'తెలుగు', 'Telugu'], ['en', 'English', 'English'], ['tl', 'Tinglish', 'Telugu in English letters']];
const OTP = '123456';
// The language switch used in the top bar and on the profile page.
export const Langs = ({ l, set, className = '' }) => <div role="group" aria-label={tr(l, 'భాష', 'Language', 'Bhasha')} className={`grid grid-cols-3 gap-1 rounded-xl border border-line bg-well p-1 ${className}`}>{[LANGS[0], LANGS[2], LANGS[1]].map(([k, t]) => <button key={k} data-say={k} aria-pressed={l === k} onClick={() => set({ lang: k })} className={`min-h-10 rounded-lg px-2.5 text-[1rem] font-bold ${l === k ? 'bg-silver text-navy' : 'text-hi hover:bg-foam'}`}>{t}</button>)}</div>;

function Login({ l, s, set, next, notify }) {
  const [num, setNum] = useState(s.phone || ''), [sent, setSent] = useState(false), [code, setCode] = useState(''), [err, setErr] = useState(''), [wait, setWait] = useState(0), box = useRef(null), t = (...a) => tr(l, ...a);
  useEffect(() => { if (wait <= 0) return; const x = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(x); }, [wait]);
  const show = () => { setCode(''); setErr(''); setWait(30); notify(`Demo OTP: ${OTP}`); setTimeout(() => box.current?.focus(), 60); };
  const send = e => { e.preventDefault(); if (!validPhone(num)) return setErr(t('6 నుంచి 9తో మొదలయ్యే 10 అంకెల నంబరు రాయండి.', 'Enter a 10-digit number that starts with 6, 7, 8 or 9.', '6, 7, 8 leda 9 tho start ayye 10 digit number raayandi.')); setSent(true); show(); };
  const verify = c => { if (c !== OTP) { setErr(t('OTP సరిపోలేదు. మళ్లీ చూడండి.', 'That OTP does not match. Check it and try again.', 'OTP match avvaledu. Malli choodandi.')); return; } notify(''); set({ phone: num, intro: false }); next('intro'); // the intro and guide show after every login
 };
  const type = v => { const c = v.replace(/\D/g, '').slice(0, 6); setCode(c); setErr(''); if (c.length === 6) verify(c); };
  return !sent ? (
    <form onSubmit={send} noValidate className="grid gap-4">
      <h1 className="text-3xl leading-tight font-bold text-hi">{t('మీ ఫోన్ నంబరు', 'Your phone number', 'Mee phone number')}</h1>
      <p>{t('లాగిన్ కోసం 6 అంకెల OTP వస్తుంది.', 'You will get a 6-digit OTP to log in.', 'Login kosam 6 digit OTP vastundi.')}</p>
      <label className="flex items-center gap-3 rounded-xl border border-silver/60 bg-well pl-4 focus-within:outline-3 focus-within:outline-[#ffb454]"><Phone size={20} className="shrink-0 text-teal" aria-hidden="true" /><b className="text-xl text-hi">+91</b><span className="sr-only">{t('ఫోన్ నంబరు', 'Phone number', 'Phone number')}</span><input id="phone" type="tel" inputMode="numeric" autoComplete="tel-national" value={num} onChange={e => { setNum(digits(e.target.value)); setErr(''); }} placeholder="98765 43210" className="min-h-15 flex-1 bg-transparent pr-3 text-xl tracking-wider text-white outline-none placeholder:text-[#8ea4b2]" /></label>
      {err && <p role="alert" className="font-semibold text-coral">{err}</p>}
      <button data-otp className="btn btn-main min-h-14 text-lg">{t('OTP పంపండి', 'Send OTP', 'OTP pampandi')}<ArrowRight size={20} aria-hidden="true" /></button>
      <p className="text-[0.9375rem] text-soft">{t('ఇది డెమో లాగిన్. నిజమైన SMS రాదు, నంబరు ఈ పరికరంలోనే ఉంటుంది.', 'Demo login. No real SMS is sent, and the number stays on this device.', 'Idi demo login. Real SMS raadu, number ee phone lone untundi.')}</p>
    </form>
  ) : (
    <form onSubmit={e => { e.preventDefault(); verify(code); }} className="grid gap-4">
      <h1 className="text-3xl leading-tight font-bold text-hi">{t('OTP రాయండి', 'Enter the OTP', 'OTP raayandi')}</h1>
      <p>+91 {num.slice(0, 5)} {num.slice(5)} <button type="button" onClick={() => { setSent(false); setErr(''); }} className="min-h-11 px-2 font-bold text-teal underline">{t('నంబరు మార్చండి', 'Change number', 'Number change')}</button></p>
      <label className="relative block"><span className="sr-only">{t('6 అంకెల OTP', '6-digit OTP', '6 digit OTP')}</span><input id="otp" ref={box} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e => type(e.target.value)} className="peer absolute inset-0 z-10 h-full w-full cursor-text opacity-0" />
        <span aria-hidden="true" className="grid grid-cols-6 gap-2">{[0, 1, 2, 3, 4, 5].map(i => <span key={i} className={`grid h-15 place-items-center rounded-xl border-2 bg-well text-2xl font-bold text-hi ${i === Math.min(code.length, 5) ? 'border-teal' : 'border-silver/50'}`}>{code[i] || ''}</span>)}</span></label>
      {err && <p role="alert" className="font-semibold text-coral">{err}</p>}
      <button type="button" data-fill onClick={() => type(OTP)} className="btn btn-line">{t(`డెమో OTP నింపండి: ${OTP}`, `Fill demo OTP: ${OTP}`, `Demo OTP nimpandi: ${OTP}`)}</button>
      <button className="btn btn-main min-h-14 text-lg" disabled={code.length < 6}><ShieldCheck size={20} aria-hidden="true" />{t('నిర్ధారించండి', 'Verify and continue', 'Verify chesi munduku')}</button>
      <button type="button" disabled={wait > 0} onClick={show} className="min-h-11 font-bold text-teal">{wait > 0 ? t(`${wait} సెకన్లలో మళ్లీ పంపవచ్చు`, `Resend in ${wait} seconds`, `${wait} seconds lo malli pampachu`) : t('OTP మళ్లీ పంపండి', 'Resend OTP', 'OTP malli pampandi')}</button>
    </form>
  );
}

// The first thing a new person sees after logging in.
const Intro = ({ l, next, skip }) => (
  <div className="enter flex flex-1 flex-col justify-end pb-4 [text-shadow:0_2px_14px_#041524] sm:justify-center">
    <h1 data-intro className="text-4xl leading-tight font-bold text-balance text-hi sm:text-5xl sm:leading-tight">{tr(l, 'పథకానికి మీరు అర్హులని అనుకుంటున్నారా?', 'Think you are eligible for a scheme,', 'Scheme ki meeru eligible anukuntunnara?')} <span className="text-sun">{tr(l, 'అయినా డబ్బులు రావడం లేదా?', 'but not getting the benefit?', 'Ayina dabbulu ravadam leda?')}</span></h1>
    <p className="mt-4 text-xl leading-snug text-ink">{tr(l, 'మాట్లాడితే చాలు. ఏం అడ్డుగా ఉందో కనుక్కోవడానికి సహాయం చేస్తాం.', 'Just speak. We will help you find what is missing.', 'Matladithe chalu. Emi missing o kanukkovadaniki help chestam.')}</p>
    <button data-how onClick={next} className="btn btn-main mt-7 min-h-15 text-lg">{tr(l, 'ఎలా పనిచేస్తుందో చూడండి', 'See how it works', 'Ela panichestundo choodandi')}<ArrowRight size={21} aria-hidden="true" /></button>
    <button data-skip onClick={skip} className="mt-1 min-h-12 font-bold text-teal">{tr(l, 'దాటవేయండి', 'Skip', 'Skip')}</button>
  </div>
);

export default function Onboard({ route, s, set, l, next, finish, notify, aloud }) {
  const n = { language: 1, login: 2, intro: 3, guide: 4, persona: 5 }[route], seen = () => { set({ intro: true }); next(s.form ? 'home' : 'persona'); };
  return (
    <main className="h-full overflow-y-auto" data-step={route}>
      <div className={`mx-auto flex min-h-full flex-col px-4 py-5 sm:py-8 ${n === 5 ? 'max-w-3xl' : 'max-w-md lg:mr-auto lg:ml-[9%]'}`}>
        <div className="mb-5 flex min-h-11 items-center gap-3">{n > 1 && <button aria-label={tr(l, 'వెనక్కి', 'Back', 'Back')} onClick={() => next({ 2: 'language', 4: 'intro', 5: 'guide' }[n] || 'login')} className="btn-line grid size-11 place-items-center rounded-xl"><ArrowLeft aria-hidden="true" /></button>}<Logo size={n === 1 ? 76 : 56} /><b className="flex-1 text-xl leading-tight text-hi">{l === 'te' ? 'సముద్ర నేస్తం' : 'Samudra Nestham'}</b><span className="text-[0.9375rem] font-semibold text-silver">{tr(l, `దశ ${n} / 5`, `Step ${n} of 5`, `Step ${n} / 5`)}</span></div>
        {route === 'language' ? <div key="a" className="enter panel p-5">
          <h1 className="text-3xl leading-snug font-bold text-hi"><span lang="te">మీ భాష ఎంచుకోండి</span><span className="block text-xl font-semibold text-silver">Choose your language</span></h1>
          <div className="mt-5 grid gap-3">{LANGS.map(([k, a, b]) => <button key={k} data-pick={k} onClick={() => { set({ lang: k, picked: true }); next('login'); }} className={`flex min-h-18 items-center gap-3 rounded-xl border px-5 text-left hover:bg-act ${s.picked && l === k ? 'border-teal bg-aqua' : 'border-silver/60 bg-foam'}`}><span className="flex-1"><b className="block text-2xl leading-snug text-hi">{a}</b>{a !== b && <span className="text-[0.9375rem]">{b}</span>}</span><ArrowRight className="text-teal" aria-hidden="true" /></button>)}</div>
          <p className="mt-4 text-[0.9375rem] text-soft">{tr(l, 'మాట్లాడేటప్పుడు మూడు భాషలూ పనిచేస్తాయి.', 'You can speak in any of the three at any time.', 'Matladetappudu moodu bhashalu pani chestayi.')}</p>
        </div> : route === 'login' ? <div key="b" className="enter panel p-5"><Login l={l} s={s} set={set} next={next} notify={notify} /></div>
          : route === 'intro' ? <Intro key="i" l={l} next={() => next('guide')} skip={seen} />
          : route === 'guide' ? <div key="g" className="enter panel p-4 sm:p-5"><Guide l={l} aloud={aloud} skip={seen} done={seen} /></div>
          : <div key="c" className="enter panel p-4 sm:p-6"><h1 className="mb-1 text-3xl leading-tight font-bold text-hi">{tr(l, 'మీ వివరాలు', 'Your details', 'Mee details')}</h1><p className="mb-5">{tr(l, 'పథకాలు, SOS మీకు సరిపోయేలా ఇవి వాడతాం.', 'These set up your schemes and SOS.', 'Schemes, SOS kosam ivi vaadatam.')}</p><ProfileForm l={l} form={s.form} phone={s.phone} save={finish} label={tr(l, 'సేవ్ చేసి మొదలుపెట్టండి', 'Save and start', 'Save chesi start')} /></div>}
        <p lang="en" className="mt-auto pt-6 text-center text-[0.875rem] text-silver">{DISCLAIMER}</p>
      </div>
    </main>
  );
}