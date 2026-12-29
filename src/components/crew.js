// The fishing boat and its three men, drawn as backlit figures. Own units: bow to the left, waterline at 0.
// c is the place in one fishing round, 0 to 1: at rest, wind up, throw, let it sink, haul in hand over hand, land the catch.
const { sin, cos, PI, hypot, atan2, max, min } = Math;
const mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const SPAN = { left: 290, right: 160, top: 122 }, ROUND = 7.4;
// At HOLD the net is down in the water. The crew wait there while the talk goes on, and haul when it ends.
export const HOLD = 0.5;
const T = { wind: 0.15, throw: 0.21, land: 0.36, sunk: 0.48, up: 0.74 };

// Poses: lean of the back, crouch, both hands from the shoulder, tilt of the head.
const POSES = [[0, 0.02, 0, -11, 19, -15, 15, 0.05], [T.wind, -0.24, 6, 15, 6, 7, -3, -0.12], [T.throw, 0.36, 3, -25, -11, -23, -5, 0.05], [T.land, 0.3, 5, -24, 3, -19, 8, 0.2], [T.sunk, 0.08, 3, -20, 11, -15, 14, 0.2], [T.up, -0.1, 5, -15, 10, -12, 14, 0.15], [0.85, -0.13, 1, -21, 1, -17, 5, 0.12], [0.93, 0.02, 2, -19, 8, -16, 10, 0.2], [1, 0.02, 0, -11, 19, -15, 15, 0.05]];
function pose(c) {
  let i = 1; while (c > POSES[i][0]) i++;
  const a = POSES[i - 1], b = POSES[i], k = ease((c - a[0]) / (b[0] - a[0])), p = a.map((v, n) => mix(v, b[n], k));
  if (c > T.sunk && c < T.up) { // hauling: the hands take turns, the back rocks
    const u = (c - T.sunk) / (T.up - T.sunk), e = ease(u * 6) * ease((1 - u) * 6), q = u * PI * 9;
    p[1] += e * (-0.17 + 0.1 * sin(q)); p[3] += e * 9 * sin(q); p[5] -= e * 9 * sin(q); p[4] -= e * 4 * cos(q); p[6] += e * 4 * cos(q);
  }
  return p;
}
const joint = (a, b, r, s) => { const d = max(0.1, min(hypot(b[0] - a[0], b[1] - a[1]), 2 * r - 0.1)), t = atan2(b[1] - a[1], b[0] - a[0]), h = Math.sqrt(r * r - d * d / 4) * s; return [a[0] + cos(t) * d / 2 - sin(t) * h, a[1] + sin(t) * d / 2 + cos(t) * h]; };
function limb(g, pts, w) {
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], t = atan2(b[1] - a[1], b[0] - a[0]) + PI / 2, p = w[i - 1] / 2, q = w[i] / 2;
    g.beginPath(); g.moveTo(a[0] + cos(t) * p, a[1] + sin(t) * p); g.lineTo(b[0] + cos(t) * q, b[1] + sin(t) * q); g.lineTo(b[0] - cos(t) * q, b[1] - sin(t) * q); g.lineTo(a[0] - cos(t) * p, a[1] - sin(t) * p); g.fill();
    for (const [z, r] of [[a, p], [b, q]]) { g.beginPath(); g.arc(z[0], z[1], r, 0, 7); g.fill(); }
  }
}
// One man. feet: two ankle points, hip: [x, y], hands: offsets from the shoulder. Returns where the hands are.
function man(g, { feet, hip, lean, hands, tilt = 0, knee = 1, turban }) {
  const up = (d, x = 0) => [hip[0] - sin(lean) * d + cos(lean) * x, hip[1] - cos(lean) * d - sin(lean) * x], sh = up(27), neck = up(31), H = up(39, -1.5);
  const legs = feet.map((f, i) => [[hip[0] + (i ? 2.5 : -2.5), hip[1]], joint(hip, f, 19.5, knee), f]);
  legs.forEach(q => { limb(g, q, [9.5, 7, 4]); limb(g, [q[2], [q[2][0] - 6, q[2][1] + 1.6]], [3.8, 2.6]); });
  // lungi folded to the knee
  const [a, b] = [legs[0][1], legs[1][1]].sort((x, y) => x[0] - y[0]), w1 = up(4, -6), w2 = up(4, 6);
  g.beginPath(); g.moveTo(...w1); g.quadraticCurveTo(min(a[0], w1[0]) - 2, (hip[1] + a[1]) / 2, a[0] - 4.5, a[1] + 1); g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 5, b[0] + 4.5, b[1] + 1); g.quadraticCurveTo(max(b[0], w2[0]) + 2, (hip[1] + b[1]) / 2, ...w2); g.fill();
  // back and shoulders
  g.beginPath(); g.moveTo(...up(0, -5.5)); g.quadraticCurveTo(...up(14, -5.5), ...up(25, -8)); g.quadraticCurveTo(...up(31, -3), ...up(30, 0)); g.quadraticCurveTo(...up(31, 5), ...up(24, 8)); g.quadraticCurveTo(...up(13, 7), ...up(0, 6)); g.fill();
  limb(g, [up(27), neck, up(35, -0.5)], [6, 4.6, 4.4]);
  g.save(); g.translate(...H); g.rotate(-tilt - lean * 0.4); g.beginPath(); g.ellipse(0, 0, 4.4, 5.5, 0.12, 0, 7); g.fill(); g.beginPath(); g.moveTo(-4, 0); g.lineTo(-5.6, 1.8); g.lineTo(-3.6, 3); g.fill();
  if (turban) { g.beginPath(); g.ellipse(0.5, -3.2, 5.6, 3.2, -0.14, 0, 7); g.fill(); g.beginPath(); g.ellipse(4.6, -1.6, 2.2, 1.7, 0.5, 0, 7); g.fill(); } // head cloth, knotted behind
  g.restore();
  return hands.map(([x, y], i) => { const s = [sh[0] + (i ? 3 : -4), sh[1] + 2], r = 14.6, d = hypot(x, y), k = min(1, (2 * r - 0.5) / (d || 1)), h = [s[0] + x * k, s[1] + y * k]; limb(g, [s, joint(s, h, r, x < 0 ? -1 : 1), h], [5.6, 4.2, 2.9]); return h; });
}

function crew(g, t, c, busy) {
  const p = pose(c), wait = busy && c === HOLD; if (wait) { p[3] += 3 * sin(t * 1.9); p[5] += 3 * sin(t * 1.9); p[4] += 2 * cos(t * 1.9); p[1] += 0.03 * sin(t * 1.9); }
  const sway = sin(t * 0.9) * 0.012;
  const hands = man(g, { feet: [[-104, -23], [-74, -23]], hip: [-88 + p[1] * -12, -58 + p[2]], lean: p[1] + sway, hands: [[p[3], p[4]], [p[5], p[6]]], tilt: p[7], turban: true });
  // the man amidships pays out and coils the line, working while the net is out
  const w = busy ? sin(t * 5.2) : sin(t * 0.8) * 0.2, coil = man(g, { feet: [[-24, -22], [-12, -21]], hip: [4, -30], lean: 0.12 + w * 0.05, hands: [[-19 - w * 5, 8 + w * 3], [-14 + w * 5, 13 - w * 3]], tilt: 0.12, knee: 1 });
  // the helmsman at the stern leans on a long steering oar
  const o = busy ? sin(t * 2.1) : sin(t * 0.7) * 0.35, hx = 118 + o * 4;
  man(g, { feet: [[88, -21], [106, -23]], hip: [97, -57], lean: -0.05 + o * 0.05, hands: [[hx - 97 + 3, 4], [hx - 97 - 2, 14]], tilt: -0.05, turban: true });
  g.save(); g.lineWidth = 2.5; g.beginPath(); g.moveTo(hx - 7 + o, -104); g.lineTo(150 - o * 7, 20); g.stroke(); g.restore();
  return { hands, coil };
}
function hull(g) {
  g.beginPath(); g.moveTo(-172, -62); g.bezierCurveTo(-151, -37, -122, -27, -78, -23); g.lineTo(72, -21); g.bezierCurveTo(106, -22, 130, -28, 149, -43); g.lineTo(154, -39); g.bezierCurveTo(146, -10, 124, 12, 92, 16); g.lineTo(-84, 16); g.bezierCurveTo(-126, 13, -154, -20, -172, -62); g.fill();
}

const RIM = 34;
function rim(cx, cy, rx, ry, t) { return Array.from({ length: RIM + 1 }, (_, i) => { const a = i / RIM * 2 * PI; return [cx + cos(a) * rx * (1 + 0.03 * sin(a * 5 + t)), cy + sin(a) * ry + sin(a * 3 + t * 1.3) * ry * 0.09 + cos(a) * ry * 0.4]; }); }
function cone(g, apex, pts, a, sag = 10) {
  g.save(); g.lineWidth = 0.65; g.globalAlpha = a * 0.42;
  for (let i = 0; i < RIM; i++) { const [x, y] = pts[i]; g.beginPath(); g.moveTo(...apex); g.quadraticCurveTo((apex[0] + x) / 2 - 4, (apex[1] + y) / 2 - sag, x, y); g.stroke(); }
  for (const k of [0.35, 0.52, 0.68, 0.84]) { g.beginPath(); pts.forEach(([x, y], i) => { const X = mix(apex[0], x, k) - 8 * k * (1 - k), Y = mix(apex[1], y, k) - sag * 2 * k * (1 - k); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); }
  g.globalAlpha = a; g.lineWidth = 1.5; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.stroke();
  for (let i = 0; i < RIM; i++) { g.beginPath(); g.arc(pts[i][0], pts[i][1] + 1, 1.25, 0, 7); g.fill(); }
  g.restore();
}
// The net gathered in the hands, hanging in folds.
function bundle(g, h, ang, len, fat) {
  g.save(); g.translate(...h); g.rotate(ang); g.globalAlpha = 0.93; g.beginPath(); g.moveTo(-2, -2); g.bezierCurveTo(-fat * 0.8, len * 0.3, -fat * 1.2, len * 0.7, -fat * 0.7, len); g.quadraticCurveTo(0, len + 5, fat * 0.8, len - 2); g.bezierCurveTo(fat * 1.2, len * 0.65, fat * 0.6, len * 0.3, 2, -2); g.fill();
  for (let i = -3; i <= 3; i++) { g.beginPath(); g.arc(i * fat * 0.25, len + 2 - Math.abs(i) * 0.7, 1.3, 0, 7); g.fill(); } g.restore();
}
export function fish(g, x, y, k, dir, t) {
  const w = Math.sin(t) * k * 0.13;
  g.save(); g.translate(x, y); g.scale(dir, 1); g.beginPath();
  g.moveTo(k, 0); g.bezierCurveTo(k * 0.62, -k * 0.2, -k * 0.1, -k * 0.24, -k * 0.72, -k * 0.045 + w * 0.6);
  g.quadraticCurveTo(-k * 0.92, -k * 0.09 + w, -k * 1.14, -k * 0.27 + w * 1.5); g.quadraticCurveTo(-k * 0.98, w * 1.2, -k * 1.14, k * 0.25 + w * 1.5);
  g.quadraticCurveTo(-k * 0.92, k * 0.08 + w, -k * 0.72, k * 0.045 + w * 0.6); g.bezierCurveTo(-k * 0.1, k * 0.24, k * 0.62, k * 0.18, k, 0);
  g.moveTo(k * 0.12, -k * 0.19); g.quadraticCurveTo(-k * 0.08, -k * 0.36, -k * 0.26, -k * 0.33); g.lineTo(-k * 0.2, -k * 0.16); g.fill(); g.restore();
}

const SILVER = '#dbe8ea', CATCH = Array.from({ length: 10 }, (_, i) => { const q = sin(i * 12.9 + 4) * 43758.5, u = q - Math.floor(q); return { x: ((i * 0.37) % 1) * 2 - 1, y: ((i * 0.61 + 0.2) % 1), u, k: 7.5 + u * 3, from: i % 2 ? -1 : 1 }; });
// Under water: the net hangs open like a bell, fish swim in, then it closes and comes up towards the boat.
export function drawCatch(g, t, c, held) {
  if (c <= T.land || c >= T.up) return;
  const down = ease((c - T.land) / 0.1), far = clamp((c - T.sunk) / (T.up - T.sunk)), e = ease(far), x = mix(-222, -152, e), w = mix(56, 19, e), d = mix(66, 40, e) * down, sway = sin(t * 0.8) * 4 * (1 - e), P = (u, v) => [x + sway * v + u * w * (0.16 + 0.84 * sin(min(1, v * 1.15) * PI / 2) - (e * 0.5 + 0.1) * v * v), 4 + v * d + (1 - u * u) * 5 * v];
  g.save(); g.lineCap = 'round'; g.strokeStyle = '#d3ecea'; g.lineWidth = 0.8; g.globalAlpha = 0.5 * down;
  for (let i = 0; i <= 12; i++) { g.beginPath(); for (let v = 0; v <= 10; v++) { const q = P(i / 6 - 1, v / 10); v ? g.lineTo(...q) : g.moveTo(...q); } g.stroke(); }
  for (let v = 2; v <= 9; v++) { g.beginPath(); for (let i = 0; i <= 12; i++) { const q = P(i / 6 - 1, v / 10); i ? g.lineTo(...q) : g.moveTo(...q); } g.stroke(); }
  g.globalAlpha = 0.9 * down; g.lineWidth = 1.7; g.beginPath(); for (let i = 0; i <= 12; i++) { const q = P(i / 6 - 1, 1); i ? g.lineTo(...q) : g.moveTo(...q); } g.stroke(); g.fillStyle = '#d3ecea'; for (let i = 0; i <= 12; i++) { g.beginPath(); g.arc(...P(i / 6 - 1, 1), 1.7, 0, 7); g.fill(); }
  g.fillStyle = SILVER;
  CATCH.forEach((f, i) => {
    const k = ease((held + far * 8 - i * 0.42) / 1.5); if (k <= 0) return;
    const [ix, iy] = P(f.x * mix(0.62, 0.3, e) + sin(t * 0.9 + i) * 0.12 * (1 - e), 0.3 + f.y * 0.55), X = mix(ix + f.from * (70 + f.u * 40), ix, k), Y = mix(iy + 14, iy, k) + sin(t * 1.4 + i * 2) * 1.6, dir = k < 1 ? -f.from : cos(t * 0.45 + i * 1.3) > 0 ? 1 : -1;
    g.globalAlpha = min(1, k * 2) * 0.92; fish(g, X, Y, f.k * mix(1, 0.85, e), dir, t * (k < 1 ? 11 : 7) + i);
  });
  g.restore();
}
// The full net out of the water: a heavy bag of mesh with the catch moving inside. full runs from 1 down to 0 as it empties.
function bag(g, top, ang, len, full, t) {
  const w = mix(7, 19, full); g.save(); g.translate(...top); g.rotate(ang);
  const edge = v => w * Math.pow(sin(PI * min(1, 0.06 + v * 0.8)), 0.8);
  g.beginPath(); for (let v = 0; v <= 12; v++) g.lineTo(-edge(v / 12), v / 12 * len); g.quadraticCurveTo(0, len + w * 0.75, edge(1), len); for (let v = 12; v >= 0; v--) g.lineTo(edge(v / 12), v / 12 * len); g.closePath();
  g.save(); g.globalAlpha = 0.42; g.fill(); g.restore(); g.save(); g.clip(); const ink = g.fillStyle; g.fillStyle = SILVER;
  CATCH.forEach((f, i) => { if (i / 10 > full) return; g.save(); g.translate(f.x * w * 0.5, len * (0.42 + f.y * 0.58)); g.rotate(1.2 * f.from + sin(t * 13 + i * 2) * 0.35); fish(g, 0, 0, f.k * 0.95, 1, t * 15 + i); g.restore(); });
  g.fillStyle = ink; g.restore(); g.lineWidth = 1.3; g.stroke(); g.lineWidth = 0.6; g.globalAlpha = 0.75;
  for (let i = -3; i <= 3; i++) { g.beginPath(); for (let v = 0; v <= 12; v++) g.lineTo(edge(v / 12) * i / 3.5, v / 12 * len + (v === 12 ? 4 : 0)); g.stroke(); }
  for (let v = 2; v <= 12; v += 1.5) { const q = edge(v / 12); g.beginPath(); g.moveTo(-q, v / 12 * len); g.quadraticCurveTo(0, v / 12 * len + 5, q, v / 12 * len); g.stroke(); }
  g.restore();
}
const HEAP = [[-134, -35, 0.2], [-124, -31, -0.15], [-114, -29, 0.1], [-129, -39, -0.3], [-119, -36, 0.25], [-123, -43, 0.05], [-110, -33, -0.4], [-137, -40, 0.5]];
function heap(g, t, n, fresh) { g.save(); g.fillStyle = SILVER; HEAP.slice(0, n).forEach(([x, y, a], i) => { g.save(); g.translate(x, y); g.rotate(a + (fresh ? sin(t * 14 + i * 2) * 0.3 : i === 5 ? max(0, sin(t * 1.7)) ** 8 * sin(t * 20) * 0.25 : 0)); fish(g, 0, 0, 9.5, i % 2 ? 1 : -1, 0); g.restore(); }); g.restore(); }

export function drawBoat(g, t, c, busy, caught, ink, light) {
  g.lineCap = g.lineJoin = 'round';
  // a thin edge of low sun behind every figure
  g.save(); g.translate(1.1, -0.9); g.fillStyle = g.strokeStyle = light; g.globalAlpha = 0.75; crew(g, t, c, busy); hull(g); g.restore();
  const lift = clamp((c - T.up) / (1 - T.up)); // the last part of a round: the full net comes aboard
  if (caught || lift > 0.62) heap(g, t, lift > 0.62 && !caught ? Math.ceil(clamp((lift - 0.62) / 0.2) * 8) : 8, lift > 0.62); // fish on the deck, behind the gunwale
  g.fillStyle = g.strokeStyle = ink;
  const { hands: [a, b], coil } = crew(g, t, c, busy), h = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const drops = (x, k, n, high, wide) => { if (k <= 0 || k >= 1) return; g.save(); g.fillStyle = 'rgba(232,247,247,.85)'; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, v = 0.6 + 0.4 * sin(i * 7.3); g.globalAlpha = 1 - k; g.beginPath(); g.arc(x + u * wide * (0.8 + k * 0.35), 2 - high * v * 4 * k * (1 - k), 1.5, 0, 7); g.fill(); } g.restore(); };
  const land = [-226, 0], far = clamp((c - T.sunk) / (T.up - T.sunk));
  g.save(); g.lineWidth = 0.9; g.beginPath(); g.moveTo(...coil[0]); g.quadraticCurveTo(-52, -26, ...b); g.stroke(); // the hand line
  if (c < T.throw) { const k = ease(c / T.wind); bundle(g, h, mix(0.06 + sin(t * 1.1) * 0.03, -0.85, k) + ease((c - T.wind) / (T.throw - T.wind)) * 1.9, 33, 8.5); }
  else if (c < T.land) { // in the air, opening as it goes
    const k = (c - T.throw) / (T.land - T.throw), o = ease(k * 1.25), cx = mix(h[0] - 14, land[0], ease(k * 0.55 + 0.25 * k) / ease(0.8)), cy = mix(-70, land[1], k * k) - 26 * sin(k * PI);
    cone(g, [mix(h[0], cx + 24, k * 0.55), mix(h[1], cy - 34, k * 0.55)], rim(cx, cy, mix(9, 60, o), mix(5, 17, o), t), 0.95, 9);
    g.beginPath(); g.moveTo(...h); g.lineTo(mix(h[0], cx + 24, k * 0.55), mix(h[1], cy - 34, k * 0.55)); g.stroke();
  } else if (c < T.sunk) { const k = (c - T.land) / (T.sunk - T.land); cone(g, [mix(-186, -200, k), mix(-34, 2, ease(k * 1.4))], rim(land[0], land[1] + k * 5, 60 * (1 - k * 0.12), 13 * (1 - k * 0.4), t), 0.95 * (1 - k * 0.92), 4); g.beginPath(); g.moveTo(...h); g.quadraticCurveTo(-150, mix(-52, -22, k), mix(-186, -200, k), mix(-34, 2, ease(k * 1.4))); g.stroke(); }
  else if (c < T.up) { // hauled: the neck of the net rises from the water, heavier as it comes
    const x = mix(-216, -146, ease(far)), wide = mix(3, 15, far); g.save(); g.beginPath(); g.rect(-320, -130, 400, 132); g.clip();
    cone(g, h, rim(x, 9, wide * 1.5, 6, t * 2), 0.9, -mix(16, 3, far)); g.restore();
  } else if (lift < 0.86) { // lifted over the side, full, and emptied on the deck
    const e = ease(lift / 0.42), full = 1 - ease((lift - 0.56) / 0.26), L = mix(46, 3, e), ang = mix(0.62, 0.3, e) + sin(t * 3.4) * 0.05, top = [h[0] - sin(ang) * L, h[1] + cos(ang) * L];
    g.beginPath(); g.moveTo(...h); g.lineTo(...top); g.lineWidth = 1.6; g.stroke(); bag(g, top, ang, mix(34, 42, full), full, t);
    if (full < 1 && full > 0) { g.save(); g.fillStyle = SILVER; for (let i = 0; i < 5; i++) { const q = clamp((lift - 0.56) / 0.26 * 1.7 - i * 0.16); if (q > 0 && q < 1) { g.save(); g.translate(mix(top[0] - 13, HEAP[i][0], q), mix(top[1] + 38, HEAP[i][1], q)); g.rotate(q * 3 + i); fish(g, 0, 0, 8.5, 1, t * 12); g.restore(); } } g.restore(); }
    drops(top[0] - sin(ang) * 44, clamp(lift / 0.5), 9, -14, 12);
  } else { const e = (lift - 0.86) / 0.14; bundle(g, h, mix(0.3, 0.06, e), 33, 8.5); }
  g.restore();
  hull(g);
  g.strokeStyle = light; g.globalAlpha = 0.8; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-171, -62); g.bezierCurveTo(-150, -38, -122, -28, -78, -24); g.lineTo(72, -22); g.bezierCurveTo(106, -23, 130, -29, 149, -44); g.stroke();
  g.globalAlpha = 0.22; g.beginPath(); g.moveTo(-149, -30); g.bezierCurveTo(-126, -14, -100, -10, -74, -9); g.lineTo(74, -8); g.bezierCurveTo(106, -9, 126, -15, 145, -27); g.stroke(); g.globalAlpha = 1;
  // splash rings: where the net falls, and where the haul leaves the water
  const ring = (x, k, r) => { if (k <= 0 || k >= 1) return; g.save(); g.strokeStyle = 'rgba(226,244,244,1)'; g.lineWidth = 1.3; for (const d of [0, 0.22]) { const z = k - d; if (z > 0) { g.globalAlpha = 0.6 * (1 - z); g.beginPath(); g.ellipse(x, 3, r * (0.55 + z * 0.75), r * 0.2 * (0.55 + z * 0.75), 0, 0, 7); g.stroke(); } } g.restore(); };
  ring(land[0], (c - T.land) / 0.17, 62); drops(land[0], (c - T.land) / 0.08, 20, 17, 60);
  if (c === HOLD) for (const o of [0, 0.5]) ring(-214, (t * 0.24 + o) % 1, 66);
  if (c > T.sunk && c < T.up) ring(mix(-216, -146, ease(far)), (far * 7) % 1, 24);
  drops(-150, (c - T.up + 0.01) / 0.09, 12, 15, 20);
}
