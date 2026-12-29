import { useEffect, useRef, useState } from 'react';
import { Phone, X, MapPin, MessageSquare, MessageCircle, Copy, TriangleAlert, Check, Satellite, LoaderCircle } from 'lucide-react';
import { RELAY, relay, message, nearest, compass, dms } from '../lib/sos.js';
import { clock, tr } from './ui.jsx';
import Track from './Track.jsx';

const Call = ({ n, tel, t }) => <a href={`tel:${tel || n}`} className="btn-line flex min-h-15 items-center gap-3 rounded-xl px-4 py-2"><Phone size={24} className="shrink-0 text-coral" aria-hidden="true" /><span className="flex-1 leading-tight"><b className="block text-xl">{n}</b><span>{t}</span></span></a>;

export default function Sos({ p, l, track, gps, fallback, close, notify }) {
  const fix = track[track.length - 1], sample = !!fix?.sample, st = fix && nearest(fix.pos)[0], t = (...a) => tr(l, ...a);
  const [left, setLeft] = useState(3), [sent, setSent] = useState(0), [relayed, setRelayed] = useState(null), dialled = useRef(false), dial = useRef(null);
  const active = left <= 0, text = fix ? message(p, fix, sample) : '';
  useEffect(() => { if (left <= 0) return; const x = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(x); }, [left]);
  useEffect(() => { if (active && !dialled.current) { dialled.current = true; dial.current?.click(); navigator.vibrate?.([300, 120, 300]); } }, [active]); // opens the phone's dialler with 1554 filled in
  useEffect(() => { if (!active || fix) return; const x = setTimeout(fallback, 5000); return () => clearTimeout(x); }, [active, !!fix]); // eslint-disable-line
  useEffect(() => { if (!active || !fix || sent > 1) return; const x = setTimeout(() => setSent(sent + 1), 900); return () => clearTimeout(x); }, [active, !!fix, sent]);
  useEffect(() => { // only a receiver that an authority has agreed to run is alerted for real, and never with a sample position
    if (!active || !RELAY || !fix || sample || relayed) return;
    setRelayed('trying');
    relay({ name: p.name.en, boat: p.boatNo, lat: fix.pos[0], lon: fix.pos[1], accuracy: fix.acc, at: new Date(fix.at).toISOString(), station: st.name.en, message: text }).then(ok => setRelayed(ok ? 'ok' : 'failed'), () => setRelayed('failed'));
  }, [active, fix, relayed]); // eslint-disable-line
  const copy = async () => { try { await navigator.clipboard.writeText(text); notify(t('సందేశం కాపీ అయింది', 'Message copied', 'Message copy ayindi')); } catch { notify(t('కాపీ కాలేదు. సందేశం చదవండి.', 'Could not copy. Read the message out instead.', 'Copy kaledu. Message chadavandi.')); } };
  const Row = ({ n, I, via }) => <li className="flex items-center gap-3 py-2"><I size={22} className="shrink-0 text-teal" aria-hidden="true" /><span className="flex-1"><b className="text-hi">{via}</b> {p.kin.name}, +91 {p.kin.phone}</span>{sent >= n ? <span className="flex items-center gap-1 font-bold text-ok"><Check size={18} strokeWidth={3} aria-hidden="true" />{t('నమూనా', 'Simulated', 'Simulated')}</span> : <LoaderCircle className="animate-spin text-silver" aria-hidden="true" />}</li>;

  return (
    <div role="dialog" aria-modal="true" aria-label="SOS" data-sos={active ? 'active' : 'count'} className="fixed inset-0 z-40 overflow-y-auto bg-navy/95 backdrop-blur-md">
      <a ref={dial} href="tel:1554" className="hidden" tabIndex={-1} aria-hidden="true">1554</a>
      {!active ? <div className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center gap-5 p-6 text-center">
        <h2 className="text-3xl leading-tight font-bold text-hi">{t('SOS పంపుతున్నాం', 'Sending SOS', 'SOS pamputunnam')}</h2>
        <div className="relative grid size-44 place-items-center"><span className="bell-ring absolute inset-0 rounded-full bg-red" aria-hidden="true" /><b role="timer" aria-live="assertive" className="relative grid size-36 place-items-center rounded-full bg-red text-8xl leading-none text-white tabular-nums">{left}</b></div>
        <p className="text-lg">{t('మీ స్థానం తీసుకుని 1554 డయలర్ తెరుస్తాం.', 'We will get your position and open the dialler with 1554.', 'Mee location teesukuni 1554 dialler open chestam.')}</p>
        <button data-cancel onClick={close} className="btn min-h-18 w-full bg-silver text-2xl text-navy"><X aria-hidden="true" />{t('రద్దు చేయండి', 'Cancel', 'Cancel')}</button>
      </div> : <>
        <div className="sticky top-0 z-10 flex min-h-16 items-center gap-3 bg-red px-4 text-white"><TriangleAlert className="shrink-0" aria-hidden="true" /><h2 className="flex-1 text-lg leading-tight font-bold sm:text-xl">{!fix ? t('స్థానం వెతుకుతున్నాం', 'Finding your position', 'Location vetukutunnam') : t('అత్యవసర హెచ్చరిక పంపాం (నమూనా)', 'Emergency Alert Sent (simulated)', 'Emergency Alert pampam (simulated)')}</h2><button data-safe onClick={close} className="min-h-11 shrink-0 rounded-xl border-2 border-white px-3 font-bold">{t('నేను క్షేమం', 'I am safe', 'Nenu safe')}</button></div>
        <div className="mx-auto grid max-w-5xl items-start gap-4 p-4 md:grid-cols-2">
          <section className="grid gap-4">
            <a data-dial href="tel:1554" className="flex min-h-22 items-center gap-4 rounded-2xl border border-white/40 bg-red px-5 text-white"><Phone size={38} className="shrink-0" aria-hidden="true" /><span className="leading-tight"><b className="block text-3xl">{t('1554కు కాల్', 'Call 1554', '1554 ki call')}</b>{t('కోస్ట్ గార్డ్ సముద్ర రక్షణ', 'Coast Guard sea rescue', 'Coast Guard sea rescue')}</span></a>
            <p className="rounded-xl bg-sun-l p-3 font-semibold text-sun">{relayed === 'ok' ? t('నియంత్రణ కేంద్రానికి మీ స్థానం చేరింది. కాల్ కూడా చేయండి.', 'The control room has your position. Call as well.', 'Control room ki location cherindi. Call kuda cheyandi.') : t('ఇది ప్రోటోటైప్. SMS, WhatsApp పంపడం నమూనా మాత్రమే, కోస్ట్ గార్డ్‌కు ఏమీ చేరలేదు. నిజమైన ప్రమాదంలో 1554కు కాల్ చేయండి.', 'Prototype: SMS and WhatsApp sending is simulated in the browser, and the Coast Guard has not been alerted. In real danger, call 1554.', 'Idi prototype. SMS, WhatsApp pampadam simulation matrame, Coast Guard ki emi cheraledu. Real danger lo 1554 ki call cheyandi.')}</p>
            <div className="panel p-4"><h3 className="font-bold text-hi">{t('కుటుంబానికి సందేశం', 'Message to family', 'Family ki message')}</h3>
              {fix ? <ul className="divide-y divide-line"><Row n={1} I={MessageSquare} via="SMS" /><Row n={2} I={MessageCircle} via="WhatsApp" /></ul> : <p className="mt-1">{t('స్థానం కోసం ఆగండి.', 'Waiting for your position.', 'Location kosam wait cheyandi.')}</p>}
              {fix && <><p className="mt-2 mb-2 text-[0.9375rem] text-soft">{t('నిజంగా పంపడానికి:', 'To really send it:', 'Nijam ga pampadaniki:')}</p><div className="grid grid-cols-2 gap-2"><a data-sms className="btn btn-main" href={`sms:+91${p.kin.phone}?body=${encodeURIComponent(text)}`}>{t('SMS తెరవండి', 'Open SMS', 'SMS open')}</a><a data-wa className="btn btn-main" target="_blank" rel="noreferrer" href={`https://wa.me/91${p.kin.phone}?text=${encodeURIComponent(text)}`}>WhatsApp</a></div></>}</div>
            <div className="grid gap-2">{st && <Call n={st.show} tel={st.tel} t={t(`${st.name.te} కోస్ట్ గార్డ్, సుమారు ${Math.round(st.km)} కి.మీ`, `Coast Guard ${st.name.en}, about ${Math.round(st.km)} km ${compass(st.dir)}`, `Coast Guard ${st.name.en}, sumaru ${Math.round(st.km)} km ${compass(st.dir)}`)} />}<Call n="112" t={t('పోలీసు, అంబులెన్స్', 'Police and ambulance', 'Police, ambulance')} /></div>
          </section>
          <section className="grid gap-4">
            <div className="panel p-4">
              <h3 className="flex items-center gap-2 font-bold text-hi"><MapPin size={20} className="text-teal" aria-hidden="true" />{t('మీ స్థానం', 'Your position', 'Mee location')}</h3>
              {fix ? <><p data-pos className="mt-1 text-2xl leading-tight font-bold text-hi tabular-nums">{fix.pos[0].toFixed(5)}, {fix.pos[1].toFixed(5)}</p><p className="tabular-nums">{dms(fix.pos)}</p>
                {sample ? <p className="mt-2 rounded-xl bg-sun-l px-3 py-2 font-bold text-sun">{gps === 'denied' ? t('GPS అనుమతి లేదు. ఇది నమూనా స్థానం, మీది కాదు.', 'GPS is blocked. This is a simulated position, not yours.', 'GPS block ayindi. Idi simulated location, meedi kaadu.') : t('ఇక్కడ GPS లేదు. ఇది నమూనా స్థానం, మీది కాదు.', 'No GPS here. This is a simulated position, not yours.', 'Ikkada GPS ledu. Idi simulated location, meedi kaadu.')}</p>
                  : <p className="text-soft">{clock(fix.at)}, {t(`± ${fix.acc} మీటర్లు`, `within ${fix.acc} metres`, `± ${fix.acc} metres`)}. {Date.now() - fix.at > 12e4 ? t('ఇది పాత స్థానం.', 'This is an old position.', 'Idi paatha location.') : t('కదిలితే మారుతుంది.', 'Updates as you move.', 'Kadilithe update avutundi.')}</p>}</>
                : <p className="mt-1 text-lg font-bold text-coral">{t('GPS వెతుకుతున్నాను.', 'Finding your position.', 'GPS vetukutunnanu.')}</p>}
              {fix && <div className="mt-3"><Track track={track} l={l} /></div>}
            </div>
            {fix && <div className="panel p-4"><div className="flex items-center gap-2"><h3 className="flex-1 font-bold text-hi">{t('సందేశం', 'Message', 'Message')}</h3><button className="btn btn-line min-h-11" onClick={copy}><Copy size={18} aria-hidden="true" />{t('కాపీ', 'Copy', 'Copy')}</button></div><p data-msg lang="en" className="mt-2 text-[1rem] break-words select-text">{text}</p></div>}
            <p className="panel flex gap-3 p-4"><Satellite className="mt-0.5 shrink-0 text-teal" aria-hidden="true" />{t('ఫోన్ సిగ్నల్ లేదా? పడవలోని ట్రాన్స్‌పాండర్‌లో SOS నొక్కండి, VHF చానల్ 16లో పిలవండి.', 'No phone signal? Press SOS on the boat’s transponder and call on VHF channel 16.', 'Phone signal leda? Boat transponder lo SOS nokkandi, VHF channel 16 lo pilavandi.')}</p>
          </section>
        </div></>}
    </div>
  );
}
