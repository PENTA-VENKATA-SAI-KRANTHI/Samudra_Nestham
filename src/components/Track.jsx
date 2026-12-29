import { compass, distance, nearest } from '../lib/sos.js';
import { tr } from './ui.jsx';

// Track plot, drawn from the recorded positions alone. North is up. It is not a chart and shows no coastline.
export default function Track({ track, l }) {
  if (!track.length) return null;
  const last = track[track.length - 1].pos, st = nearest(last)[0], W = 320, H = 190, k = Math.cos(last[0] * Math.PI / 180);
  const xy = track.map(f => [(f.pos[1] - last[1]) * k * 111.3, (f.pos[0] - last[0]) * 111.3]);
  const xs = xy.map(a => a[0]), ys = xy.map(a => a[1]), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const span = Math.max(0.4, (Math.max(...xs) - Math.min(...xs)) * 1.35, (Math.max(...ys) - Math.min(...ys)) * 1.35 * W / H), z = W / span;
  const at = ([x, y]) => [W / 2 + (x - cx) * z, H / 2 - (y - cy) * z], P = xy.map(at), [ex, ey] = P[P.length - 1];
  const unit = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].filter(u => u * z < W * 0.4).pop() || 0.1;
  const a = (st.dir - 90) * Math.PI / 180;
  const run = track.slice(1).reduce((n, f, i) => n + distance(track[i].pos, f.pos), 0);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-xl border border-line bg-foam" role="img" aria-label={tr(l, 'పడవ ప్రయాణించిన దారి', 'Track of the boat', 'Boat vellina daari')}>
        {[1, 2, 3, 4].map(i => <path key={i} d={`M${i * 64} 0V${H}M0 ${i * 38}H${W}`} stroke="rgba(196,214,224,.18)" strokeWidth="1" />)}
        <polyline points={P.map(p => p.join()).join(' ')} fill="none" stroke="#74e2d3" strokeWidth="2.5" />
        {P.slice(0, -1).map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="2.5" fill="#74e2d3" />)}
        <path d={`M${ex} ${ey}L${ex + Math.cos(a) * 34} ${ey + Math.sin(a) * 34}`} stroke="#ff8a7d" strokeWidth="2" strokeDasharray="4 3" />
        <circle cx={ex} cy={ey} r="6" fill="#e0372c" stroke="#fff" strokeWidth="2" />
        <path d="M300 34V14M295 20l5-7 5 7" stroke="#fff" strokeWidth="2" fill="none" /><text x="300" y="47" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">N</text>
        <path d={`M12 ${H - 12}h${unit * z}M12 ${H - 16}v8M${12 + unit * z} ${H - 16}v8`} stroke="#fff" strokeWidth="2" /><text x="12" y={H - 21} fontSize="12" fontWeight="700" fill="#fff">{unit < 1 ? `${unit * 1000} m` : `${unit} km`}</text>
      </svg>
      <figcaption className="mt-1 text-[0.9375rem] text-soft">{tr(l, `ప్రయాణం ${run.toFixed(1)} కి.మీ. ఎర్ర గీత ${st.name.te} కోస్ట్ గార్డ్ వైపు (${compass(st.dir)}).`, `Travelled ${run.toFixed(1)} km. The red line points to Coast Guard ${st.name.en} (${compass(st.dir)}).`, `Prayanam ${run.toFixed(1)} km. Red line Coast Guard ${st.name.en} vaipu (${compass(st.dir)}).`)}</figcaption>
    </figure>
  );
}
