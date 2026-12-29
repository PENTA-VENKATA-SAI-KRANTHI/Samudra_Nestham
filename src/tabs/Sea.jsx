import { useState } from 'react';
import { Wind, Waves, Thermometer, RefreshCw, Navigation, Square } from 'lucide-react';
import { pick } from '../lib/language.js';
import { LIMITS, verdict, canCheck } from '../lib/sea.js';
import { hasGps, nearest } from '../lib/sos.js';
import { SEA, clock, fmt, tr } from '../components/ui.jsx';
import Track from '../components/Track.jsx';

const WHY = {
  warning: ['మత్స్యకారులకు హెచ్చరిక ఉంది.', 'A warning for fishermen is in force.', 'Fishermen ki warning undi.'], wind: ['గాలి బలంగా ఉంది.', 'The wind is strong.', 'Gaali balam ga undi.'], gust: ['ఈదురు గాలులు ఉన్నాయి.', 'Gusts are strong.', 'Eeduru gaalulu unnayi.'],
  wave: ['అలలు ఎత్తుగా ఉన్నాయి.', 'The waves are high.', 'Alalu ettuga unnayi.'], partial: ['గాలి లేదా అలల లెక్క దొరకలేదు. అందుకే జాగ్రత్త.', 'Wind or wave figures were not found, so take care.', 'Gaali leda alala reading dorakaledu. Anduke jagratta.']
};
export default function Sea({ go, s, set, p, l, sea, trip }) {
  const [d, setD] = useState(0), { w, busy, failed, check, demo, setDemo} = sea, v = d ? verdict(w, new Date(Date.now() + d * 864e5), d) : sea.v, S = SEA[v.k], x = w && (d ? w.days?.[d] : w) || {};
  const { track, sailing, start, stop, gps } = trip, st = track.length && nearest(track[track.length - 1].pos)[0];
  const days = [tr(l, 'ఇప్పుడు', 'Now', 'Ippudu'), tr(l, 'రేపు', 'Tomorrow', 'Repu'), fmt(Date.now() + 2 * 864e5, l, { weekday: 'long' })];
  return (
    <>
      <h2 className="mb-4 text-2xl font-bold text-hi">{tr(l, `${p.place.te} సముద్ర వాతావరణం`, `Sea weather, ${p.place.en}`, `${p.place.en} sea weather`)}</h2>
      <div className="grid items-start gap-5 md:grid-cols-2">
        <section>
          <div role="group" aria-label={tr(l, 'రోజు', 'Day', 'Roju')} className="mb-3 flex gap-2">{days.map((t, i) => <button key={i} aria-pressed={d === i} onClick={() => setD(i)} className={`btn flex-1 px-2 ${d === i ? 'bg-silver text-navy' : 'btn-line'}`}>{t}</button>)}</div>
          <div className={`rounded-2xl border border-white/25 p-5 text-white ${S.bg}`}><p className="flex items-center gap-3 text-3xl leading-tight font-bold"><S.I size={42} className="shrink-0" aria-hidden="true" />{tr(l, ...S.t)}</p><p className="mt-1 text-lg">{tr(l, ...S.d)}</p>{v.why && <p className="mt-2 text-lg">{tr(l, ...WHY[v.why])}</p>}{v.k === 'unknown' && <p className="mt-2 text-lg">{busy ? tr(l, 'IMD, INCOIS, వార్తలు చూస్తున్నాను.', 'Checking IMD, INCOIS and news.', 'IMD, INCOIS, news check chestunnanu.') : tr(l, 'తాజా నివేదిక లేకుండా వెళ్లవచ్చని చెప్పలేను.', 'Without a fresh report I cannot say it is safe.', 'Fresh report lekunda safe ani cheppalenu.')}</p>}</div>
          {w?.demo ? <p className="mt-3 rounded-xl bg-sun-l px-3 py-2 font-bold text-sun">{tr(l, 'ఇవి నమూనా అంకెలు, నిజమైన వాతావరణం కాదు.', 'These are sample numbers, not the real sea.', 'Ivi sample numbers, real weather kaadu.')}</p> : null}
          <dl className="mt-3 grid grid-cols-3 gap-2">{[[Wind, x.wind, 'km/h', tr(l, 'గాలి', 'Wind', 'Gaali')], [Waves, x.wave, 'm', tr(l, 'అలలు', 'Waves', 'Alalu')], d ? [Wind, x.gust, 'km/h', tr(l, 'ఈదురు గాలి', 'Gusts', 'Eeduru gaali')] : [Thermometer, x.temp, '°C', tr(l, 'ఉష్ణోగ్రత', 'Air', 'Vedi')]].map(([I, y, u, t], i) => <div key={i} className="panel p-2.5 text-hi"><dt className="flex items-center gap-1 text-[0.9375rem] leading-tight font-semibold"><I size={18} aria-hidden="true" />{t}</dt><dd className="text-2xl font-bold whitespace-nowrap">{(i !== 1 && y != null ? Math.round(y) : y) ?? tr(l, 'లేదు', 'n/a', 'ledu')}{y != null && <span className="text-[0.9375rem]"> {u}</span>}</dd></div>)}</dl>
          {!d && w?.summary && <p className="panel mt-3 p-3">{pick(w.summary, l)}</p>}
          <div className="panel mt-3 p-4">
            <div className="flex flex-wrap items-center gap-3"><h3 className="flex-1 font-bold text-hi">{tr(l, 'ఆధారాలు', 'Sources', 'Sources')}{w && !w.demo && <span className="block text-[0.9375rem] font-normal text-soft">{tr(l, 'చూసిన సమయం', 'Checked', 'Chusina time')} {fmt(w.at, l, { day: 'numeric', month: 'short' })} {clock(w.at)}</span>}</h3>{!demo && canCheck() && <button className="btn btn-line" disabled={busy} onClick={check}><RefreshCw size={18} aria-hidden="true" />{busy ? tr(l, 'చూస్తున్నాను', 'Checking', 'Chustunnanu') : tr(l, 'మళ్లీ చూడండి', 'Check again', 'Malli check')}</button>}</div>
            {failed && !busy && <p className="mt-2 font-bold text-coral">{tr(l, 'తాజా సమాచారం రాలేదు. ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి.', 'The latest report did not load. Check the internet and try again.', 'Latest report raaledu. Internet chusi malli try cheyandi.')}</p>}
            <ul className="mt-2">{[...(w?.sources || []), { title: 'IMD', url: 'https://mausam.imd.gov.in/' }, { title: 'INCOIS', url: 'https://incois.gov.in/' }].map((q, i) => <li key={i} className="py-1"><a className="font-semibold break-words text-teal underline" href={q.url} target="_blank" rel="noreferrer">{q.title}</a></li>)}</ul>
            <p className="mt-2 text-[0.9375rem] text-soft">{tr(l, `గాలి ${LIMITS.wind[1]} km/h లేదా అలలు ${LIMITS.wave[1]} m దాటితే, లేదా హెచ్చరిక ఉంటే “తీవ్ర హెచ్చరిక”. తుది మాట IMDది.`, `“High Alert” shows at wind of ${LIMITS.wind[1]} km/h, waves of ${LIMITS.wave[1]} m, or any warning. The IMD bulletin has the final word.`, `Gaali ${LIMITS.wind[1]} km/h, alalu ${LIMITS.wave[1]} m, leda warning unte “High Alert”. Final maata IMD di.`)}</p>
            <label className="mt-3 block text-[0.9375rem] font-semibold text-soft">{tr(l, 'ప్రదర్శన కోసం', 'For presenting', 'Presentation kosam')}<select id="demo" value={demo} onChange={e => setDemo(e.target.value)} className="field mt-1"><option value="">{tr(l, 'నిజమైన నివేదిక', 'Real report', 'Real report')}</option><option value="calm">{tr(l, 'డెమో: ప్రశాంత సముద్రం', 'Demo: calm sea', 'Demo: calm sea')}</option><option value="rough">{tr(l, 'డెమో: ప్రమాదకర సముద్రం', 'Demo: dangerous sea', 'Demo: dangerous sea')}</option></select></label>
          </div>
        </section>
        <div className="grid gap-5">
          <section className="panel p-4">
            <h3 className="text-xl font-bold text-hi">{tr(l, 'పడవ స్థానం', 'Boat tracking', 'Boat tracking')}</h3>
            <p className="mt-1 mb-3">{sailing ? track.length ? tr(l, `స్థానం నమోదవుతోంది. దగ్గరి కోస్ట్ గార్డ్ ${st.name.te}, సుమారు ${Math.round(st.km)} కి.మీ.`, `Recording your position. Nearest Coast Guard is ${st.name.en}, about ${Math.round(st.km)} km away.`, `Location record avutondi. Daggari Coast Guard ${st.name.en}, sumaru ${Math.round(st.km)} km.`) : gps === 'denied' ? tr(l, 'స్థానానికి అనుమతి లేదు.', 'Location is blocked in this browser.', 'Location block ayindi.') : tr(l, 'GPS వెతుకుతున్నాను.', 'Finding your position.', 'GPS vetukutunnanu.') : tr(l, 'వేటకు బయలుదేరినప్పుడు మొదలుపెట్టండి. యాప్ తెరిచి ఉంచాలి.', 'Start when you leave shore. Keep the app open while at sea.', 'Bayaluderinappudu start cheyandi. App open lo unchandi.')}</p>
            {sailing && <Track track={track} l={l} />}
            {(sailing ? track[0]?.sample : !hasGps()) && <p className="my-3 rounded bg-sun-l px-3 py-2 font-bold text-sun">{tr(l, 'ఇక్కడ GPS లేదు, అందుకే నమూనా ప్రయాణం చూపిస్తాం.', 'GPS is not available here, so a sample trip is shown.', 'Ikkada GPS ledu, anduke sample trip chupistam.')}</p>}
            <button data-trip onClick={sailing ? stop : start} className={`btn mt-2 mb-4 w-full ${sailing ? 'btn-line' : 'btn-main'}`}>{sailing ? <Square size={18} fill="currentColor" aria-hidden="true" /> : <Navigation size={20} aria-hidden="true" />}{sailing ? tr(l, 'ఒడ్డుకు చేరాను, ఆపండి', 'I am ashore, stop', 'Odduku cheranu, stop') : tr(l, 'స్థానం నమోదు మొదలు', 'Start tracking', 'Tracking start')}</button>
            <button className="flex min-h-12 w-full items-center gap-3 text-left" onClick={() => go('profile')}><span className="flex-1">{tr(l, 'అత్యవసర కాంటాక్ట్', 'Emergency contact', 'Emergency contact')}<b className="block text-hi">{p.kin.name}, {p.kin.phone}</b></span><span className="font-bold text-teal">{tr(l, 'మార్చండి', 'Change', 'Change')}</span></button>
          </section>
        </div>
      </div>
    </>
  );
}
