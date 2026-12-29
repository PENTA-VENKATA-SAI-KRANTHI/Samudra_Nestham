import { useEffect, useRef } from 'react';
import { level } from '../lib/voice.js';
import { drawBoat, drawCatch, fish, HOLD, ROUND, SPAN } from './crew.js';

// The sea behind every screen, drawn on one canvas: moonlight before dawn, headland, a fishing boat and its crew, layered swell
// and schools of fish. It rolls gently at rest. When someone starts to talk the net is thrown and the
// waves follow the voice; when the reply ends the net is hauled in.
// An element marked data-stage tells it where the boat should sit; without one, line and spot do.
const SWELL = [ // depth, height, wavelength, speed, top colour, bottom colour
  [0, 0.35, 260, 0.35, '#1f6f78', '#0d3a50'], [0.1, 0.55, 340, -0.42, 'rgba(23,84,98,.9)', 'rgba(10,44,64,.94)'], [0.27, 0.8, 430, 0.5, 'rgba(15,62,82,.88)', 'rgba(8,34,54,.94)'], [0.5, 1, 560, -0.55, 'rgba(10,44,66,.88)', 'rgba(5,26,43,.95)'], [0.76, 1.15, 700, 0.62, 'rgba(7,33,54,.88)', 'rgba(4,17,30,.96)']
];
const SCHOOLS = [[0.2, 0.24, 13, 15, 0.016, 1], [0.7, 0.46, 17, 20, 0.012, -1], [0.4, 0.68, 12, 27, 0.01, 1]].map(([x, y, n, size, v, dir], s) => ({
  x, y, size, v, dir, fish: Array.from({ length: n }, (_, i) => { const r = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453, q = r - Math.floor(r); return { dx: (i % 5) * 1.75 + q * 0.9 - Math.abs((i % 5) - 2) * 0.2, dy: (Math.floor(i / 5) - 1) * 0.95 + (q - 0.5) * 0.8, k: 0.8 + q * 0.4, p: q * 6.28 }; })
}));


export default function Ocean({ mode = 'idle', line = 0.6, spot = 0.7 }) {
  const ref = useRef(null), st = useRef({ amp: 0.2, t: 0, sp: 1 });
  Object.assign(st.current, { mode, line, spot });
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d'), S = st.current, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, raf = 0, prev = 0, n = 0, now3 = null, to = null; // now3 and to: boat x, waterline y and scale, current and wanted
    const size = () => { const r = Math.min(devicePixelRatio || 1, 1.75); W = c.clientWidth; H = c.clientHeight; c.width = Math.round(W * r); c.height = Math.round(H * r); g.setTransform(r, 0, 0, r, 0, 0); };
    const aim = () => {
      const b = document.querySelector('[data-stage]')?.getBoundingClientRect(), wide = SPAN.left + SPAN.right;
      if (b && b.width > 60 && b.height > 40) { const s = Math.min(b.width / wide, (b.height - 8) / (SPAN.top + 26), 1.7); to = [b.left + b.width / 2 + (SPAN.left - SPAN.right) / 2 * s, b.bottom - 22 * s, s]; }
      else { const s = Math.min(W * 0.62 / wide, H / 620, 1.5); to = [W * S.spot, H * S.line, Math.max(s, 0.62)]; }
    };
    const wave = (i, x) => { const [, h, len, sp] = SWELL[i], u = Math.min(1, W / 900) * 0.45 + 0.55, a = (4 + S.amp * 30) * h; return Math.sin(x / (len * u) * 6.283 + S.t * sp * 1.6 + i * 1.7) * a * 0.62 + Math.sin(x / (len * u * 0.43) * 6.283 - S.t * sp * 2.1 + i) * a * 0.28 + Math.sin(x / (len * u * 0.17) * 6.283 + S.t * 2.4) * a * 0.08; };
    const draw = () => {
      const [bx, y0, bs] = now3, deep = Math.max(120, H - y0), sun = bx + 30 * bs, G = (a, b, ...s) => { const q = g.createLinearGradient(0, a, 0, b); s.forEach(([o, k]) => q.addColorStop(o, k)); return q; };
      const R = (x, y, r, ...s) => { const q = g.createRadialGradient(x, y, 0, x, y, r); s.forEach(([o, k]) => q.addColorStop(o, k)); return q; }, z = Math.min(1.15, Math.max(0.6, H / 800));
      g.fillStyle = G(0, y0, [0, '#041524'], [0.4, '#0a2239'], [0.74, '#143f55'], [0.93, '#1f6f78'], [1, '#4b979a']); g.fillRect(0, 0, W, y0 + 30);
      g.fillStyle = R(sun, y0 - 6, Math.max(260, W * 0.46), [0, 'rgba(206,240,236,.62)'], [0.16, 'rgba(140,205,204,.32)'], [0.5, 'rgba(70,140,150,.13)'], [1, 'rgba(70,140,150,0)']); g.fillRect(0, 0, W, y0 + 30);
      for (let k = 0; k < 46; k++) { const q = Math.sin(k * 78.2) * 9631.7, u = q - Math.floor(q), y = (((k * 37) % 100) / 100) * y0 * 0.42; g.fillStyle = `rgba(226,240,246,${(0.16 + 0.3 * u) * (1 - y / (y0 * 0.45)) * (0.75 + 0.25 * Math.sin(S.t * 0.8 + k))})`; g.fillRect(u * W, y, 1.4, 1.4); }
      // long low clouds, lit from below
      [[0.12, 0.6, 330], [0.46, 0.7, 420], [0.83, 0.55, 380], [0.66, 0.82, 300], [0.24, 0.84, 260]].forEach(([x, y, w], i) => { const X = ((x * W + S.t * (1.1 + i * 0.3)) % (W + 2 * w)) - w * 0.4, Y = y0 * y; g.save(); g.translate(X, Y); g.scale(1, 0.05); g.fillStyle = R(0, 0, w * z, [0, i > 2 ? 'rgba(178,222,222,.4)' : 'rgba(150,186,198,.24)'], [1, 'rgba(176,186,190,0)']); g.beginPath(); g.arc(0, 0, w * z, 0, 7); g.fill(); g.restore(); });
      const mr = 46 * z * Math.min(1.25, Math.max(0.7, bs)), my = y0 - mr * 0.62; g.fillStyle = R(sun, my, mr * 1.5, [0, '#f1f8f6'], [0.62, '#d9ecea'], [0.665, 'rgba(206,236,233,.42)'], [1, 'rgba(180,224,222,0)']); g.beginPath(); g.arc(sun, my, mr * 1.5, 0, 7); g.fill(); // a low full moon
      g.fillStyle = 'rgba(120,160,168,.2)'; for (const [x, y, q] of [[-0.3, -0.2, 0.24], [0.22, -0.4, 0.15], [0.05, 0.12, 0.3], [0.42, 0.06, 0.13], [-0.5, 0.2, 0.12]]) { g.beginPath(); g.ellipse(sun + x * mr, my + y * mr, q * mr, q * mr * 0.8, 0.3, 0, 7); g.fill(); }
      // hills behind, headland in front with its lighthouse
      const land = (pts, k, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, y0 + 24); pts.forEach(([x, h], i) => { const q = pts[i + 1] || [x, h]; if (!i) g.lineTo(0, y0 - h * k); g.quadraticCurveTo(x * W, y0 - h * k, (x + q[0]) / 2 * W, y0 - (h + q[1]) / 2 * k); }); g.lineTo(pts[pts.length - 1][0] * W, y0 + 24); g.fill(); };
      land([[0, 60], [0.07, 84], [0.15, 58], [0.23, 66], [0.32, 34], [0.42, 16], [0.52, -8], [0.58, -20]], z * 0.9, '#1f5663'); land([[0, 40], [0.05, 46], [0.11, 40], [0.16, 22], [0.21, 15], [0.27, 2], [0.32, -20]], z, '#0c2c3f');
      const lx = Math.max(26, W * 0.055), ly = y0 - 43 * z, on = Math.max(0, Math.sin(S.t * 0.9)) ** 6; g.fillStyle = '#0b2a3b'; g.beginPath(); g.moveTo(lx - 4.5 * z, ly + 6); g.lineTo(lx - 2.6 * z, ly - 30 * z); g.lineTo(lx + 2.6 * z, ly - 30 * z); g.lineTo(lx + 4.5 * z, ly + 6); g.fill(); g.fillRect(lx - 4 * z, ly - 32 * z, 8 * z, 2.4 * z); g.fillRect(lx - 2.3 * z, ly - 38 * z, 4.6 * z, 6 * z); g.fillStyle = R(lx, ly - 35 * z, 26 * z, [0, `rgba(255,236,190,${0.35 + 0.65 * on})`], [0.2, `rgba(255,220,160,${0.12 + 0.35 * on})`], [1, 'rgba(255,220,160,0)']); g.beginPath(); g.arc(lx, ly - 35 * z, 26 * z, 0, 7); g.fill();
      // other boats far out
      [[0.36, 0.8], [0.9, 1], [0.97, 0.65]].forEach(([x, k], i) => { const X = x * W + Math.sin(S.t * 0.05 + i) * 12, Y = y0 + 1, q = k * z; g.fillStyle = '#12404f'; g.beginPath(); g.moveTo(X - 17 * q, Y - 6 * q); g.quadraticCurveTo(X - 11 * q, Y + 3, X, Y + 3); g.quadraticCurveTo(X + 12 * q, Y + 3, X + 16 * q, Y - 5 * q); g.quadraticCurveTo(X, Y - 1, X - 17 * q, Y - 6 * q); g.moveTo(X, Y); g.lineTo(X + 0.5, Y - 27 * q); g.quadraticCurveTo(X + 11 * q, Y - 14 * q, X + 12 * q, Y - 5 * q); g.fill(); });
      // gulls
      g.strokeStyle = 'rgba(8,28,42,.75)'; g.lineWidth = 1.4; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const X = ((sun + 120 + i * 47 + S.t * 9) % (W + 200)) - 60, Y = y0 - (118 + (i * 53) % 60) * z + Math.sin(S.t * 0.7 + i) * 5, w = (5 + i % 3) * z, f = Math.sin(S.t * 5 + i * 1.7) * 2.6 * z; g.beginPath(); g.moveTo(X - w, Y - f); g.quadraticCurveTo(X - w * 0.4, Y - 2.4 * z - f * 0.2, X, Y); g.quadraticCurveTo(X + w * 0.4, Y - 2.4 * z - f * 0.2, X + w, Y - f); g.stroke(); }
      let under;
      SWELL.forEach(([d, , , , top, bottom], i) => {
        const y = y0 + deep * d + 4;
        g.fillStyle = G(y - 12, y + deep * 0.4, [0, top], [1, bottom]); g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W + 10; x += 10) g.lineTo(x, y + wave(i, x)); g.lineTo(W, H); g.fill();
        g.strokeStyle = `rgba(178,224,230,${[0.34, 0.2, 0.11, 0.05, 0][i]})`; g.lineWidth = 1; g.beginPath(); for (let x = 0; x <= W + 10; x += 10) x ? g.lineTo(x, y + wave(i, x)) : g.moveTo(x, y + wave(i, x)); g.stroke();
        if (i < 3) for (let k = 0; k < 26; k++) { const a = Math.sin(k * 91.7 + i * 17.3) * 43758.5, u = a - Math.floor(a), x = ((u * W + S.t * 7 * (i + 1) + k * 37) % (W + 60)) - 30, tw = 0.5 + 0.5 * Math.sin(S.t * 1.7 + k * 2.1); g.fillStyle = `rgba(200,232,236,${tw * [0.22, 0.14, 0.07][i]})`; g.fillRect(x, y + wave(i, x) + 5 + ((k * 13) % 23) * deep * 0.0045, 9 + u * 26, 1.3); }
        if (i === 0) { // sunlight on the water, then the boat, then the water in front of its hull
          for (let k = 0; k < 16; k++) { const w = (22 + k * 11) * z, yy = y + 3 + k * deep * 0.016; g.fillStyle = `rgba(206,240,236,${0.42 - k * 0.025})`; g.fillRect(sun - w / 2 + Math.sin(S.t * 1.1 + k * 1.9) * 9, yy, w * (0.7 + 0.3 * Math.sin(S.t * 1.6 + k * 2.3)), 1.8); }
          const s = bs, by = y + wave(0, bx) * 0.7 + 7 * s, tilt = (wave(0, bx + 90 * s) - wave(0, bx - 90 * s)) / (180 * s);
          under = () => { g.save(); g.translate(bx, by); g.scale(s, s); drawCatch(g, S.t, S.c, S.h); g.restore(); };
          g.save(); g.translate(bx, by); g.rotate(tilt * 0.8); g.scale(s, s); drawBoat(g, S.t, S.c, S.mode !== 'idle', S.caught, '#030d17', '#a9dcd9'); g.restore();
          const L = bx - 150 * s, Q = bx + 142 * s, edge = x => by + 1.5 * s + Math.sin(x / 17 + S.t * 1.8) * 1.3 + Math.sin(x / 41 - S.t) * 1.2;
          g.fillStyle = G(y - 12, y + deep * 0.4, [0, top], [1, bottom]); g.beginPath(); g.moveTo(L, by + 21 * s); for (let x = L; x <= Q; x += 5) g.lineTo(x, edge(x)); g.lineTo(Q, by + 21 * s); g.fill();
          g.strokeStyle = 'rgba(232,244,240,.55)'; g.lineWidth = 1.4; g.beginPath(); for (let x = L + 16 * s; x <= Q - 12 * s; x += 5) x === L + 16 * s ? g.moveTo(x, edge(x)) : g.lineTo(x, edge(x)); g.stroke();
        }
      });
      SCHOOLS.forEach((sc, n) => { const i = n + 1, span = W + 520; g.fillStyle = `rgba(176,206,216,${[0.24, 0.21, 0.17][i - 1]})`; const X = ((((sc.x * span + S.f * sc.v * sc.dir * 1000) % span) + span) % span) - 260, Y = y0 + deep * (sc.y + 0.1) + Math.sin(S.t * 0.5 + i) * 8, k = sc.size * (W < 600 ? 0.72 : 1); sc.fish.forEach(f => fish(g, X + (f.dx - 4) * k * 1.7 * sc.dir, Y + f.dy * k * 1.15 + Math.sin(S.t * 0.8 + f.p) * 3, k * f.k, sc.dir, S.f * 7 + f.p)); });
      under(); // the sunken net, seen through the water
    };
    S.f = S.f || 0; S.c = S.c || 0; S.h = S.h || 0;
    const settle = () => { aim(); now3 = [...to]; };
    const tick = now => {
      raf = requestAnimationFrame(tick);
      const live = S.mode !== 'idle';
      if (now - prev < (live || S.c ? 15 : 31)) return;
      const dt = Math.min(0.06, (now - prev) / 1000 || 0.016); prev = now;
      if (n++ % 6 === 0) aim();
      const want = S.mode === 'listening' ? 0.3 + level() * 1.25 : S.mode === 'speaking' ? 0.5 + 0.35 * Math.abs(Math.sin(now / 190) * Math.sin(now / 430)) : live ? 0.3 : 0.16;
      S.amp += (want - S.amp) * Math.min(1, dt * (want > S.amp ? 7 : 2.5)); S.sp += ((live ? 1.4 + S.amp * 0.6 : 1) - S.sp) * Math.min(1, dt * 2.5);
      S.t += dt * S.sp; S.f += dt * (live ? 2.1 : 1);
      if (live || S.c) { const a = S.c; S.c += dt / ROUND; if (live && a <= HOLD && S.c > HOLD) S.c = HOLD; if (S.c > 0.42 && S.c < 0.8) S.h += dt; else if (S.c < 0.3) S.h = 0; if (S.c >= 1) { S.c = 0; S.caught = true; } } // thrown on talk, kept in the water, hauled in afterwards
      now3 = now3.map((v, i) => v + (to[i] - v) * Math.min(1, dt * 4));
      c.dataset.cast = S.c.toFixed(2); draw();
    };
    const still = () => { S.c = S.mode === 'idle' ? 0 : HOLD; S.h = 9; settle(); draw(); };
    const ro = new ResizeObserver(() => { size(); if (calm) still(); else { if (!now3) settle(); draw(); } }); ro.observe(c);
    S.still = calm ? () => setTimeout(still, 60) : null;
    if (!calm) raf = requestAnimationFrame(t => { size(); settle(); prev = t; tick(t); });
    return () => { ro.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  useEffect(() => { st.current.still?.(); }, [line, spot, mode]);
  return <canvas ref={ref} data-water className="fixed inset-0 -z-10 h-full w-full" aria-hidden="true" />;
}
