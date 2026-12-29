import { ChevronRight, Thermometer, Waves, Wind } from 'lucide-react';
import { SEA, clock, tr } from './ui.jsx';

// Pinned above everything in the main app.
export default function SeaBar({ sea, p, l, go }) {
  const { w, v, busy } = sea, S = SEA[v.k], n = x => (x == null ? '–' : x);
  const src = w?.demo ? tr(l, 'నమూనా', 'Sample', 'Sample') : w && v.k !== 'unknown' ? clock(w.at) : busy ? tr(l, 'చూస్తున్నాను', 'Checking', 'Checking') : '';
  const old = v.k === 'unknown', D = old ? {} : w || {};
  const Num = ({ I, x, u, t }) => <span className="flex items-center gap-0.5 whitespace-nowrap sm:gap-1" title={t}><I size={17} className="shrink-0 text-teal" aria-hidden="true" /><span className="sr-only">{t}</span><b className="text-white">{x}</b><span className="text-[0.75rem] sm:text-[0.8125rem]">{u}</span></span>;
  return (
    <button data-sea={v.k} onClick={() => go('sea')} className="flex min-h-13 flex-1 flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-xl border border-line bg-foam px-2 py-1 text-left text-[0.875rem] hover:bg-white/15 md:min-h-12 md:flex-nowrap md:justify-start md:gap-x-5 md:px-3 md:text-[1rem]">
      <span className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 font-bold whitespace-nowrap text-white md:gap-1.5 md:px-2.5 md:py-1 ${S.bg}`}><S.I size={18} aria-hidden="true" />{tr(l, ...S.t)}</span>
      <span className="flex flex-1 items-center justify-end gap-1.5 text-[0.8125rem] leading-tight md:order-last md:gap-2 md:text-[0.9375rem]"><span className="truncate">{p.place[l === 'te' ? 'te' : 'en']}</span>{src && <span className={`whitespace-nowrap ${w?.demo ? 'rounded bg-sun px-1.5 font-bold text-navy' : 'hidden sm:inline'}`}>{src}</span>}<ChevronRight size={18} className="hidden shrink-0 md:block" aria-hidden="true" /></span>
      <span className="flex basis-full items-center justify-between gap-3 md:basis-auto md:gap-5">
        <Num I={Thermometer} x={n(D.temp != null ? Math.round(D.temp) : null)} u="°C" t={tr(l, 'ఉష్ణోగ్రత', 'Temperature', 'Temperature')} />
        <Num I={Wind} x={n(D.wind != null ? Math.round(D.wind) : null)} u="km/h" t={tr(l, 'గాలి', 'Wind', 'Gaali')} />
        <Num I={Waves} x={n(D.wave)} u="m" t={tr(l, 'అలలు', 'Waves', 'Alalu')} />
      </span>
    </button>
  );
}
