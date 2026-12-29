import { useEffect, useRef } from 'react';
import { level, samples } from '../lib/voice.js';

// Rings around the microphone. At rest they are three quiet circles. While someone speaks, their outline is the
// live sound wave from the microphone; while the agent speaks they ripple gently.
export default function MicRings({ mode }) {
  const ref = useRef(null), now = useRef(mode); now.current = mode;
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let raf, amp = 0, on = 0, prev = 0;
    const draw = t => {
      const r = Math.min(devicePixelRatio || 1, 2), W = c.clientWidth; if (c.width !== Math.round(W * r)) c.width = c.height = Math.round(W * r);
      const m = now.current, live = m !== 'idle', dt = Math.min(0.06, (t - prev) / 1000); prev = t;
      const want = m === 'listening' ? 0.12 + level() : m === 'speaking' ? 0.35 + 0.25 * Math.sin(t / 170) * Math.sin(t / 410) : live ? 0.12 : 0;
      amp += (want - amp) * Math.min(1, dt * 12); on += ((live ? 1 : 0) - on) * Math.min(1, dt * 5);
      const wave = m === 'listening' ? samples() : null, col = m === 'listening' ? '255,132,120' : '142,226,216';
      g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, W); g.translate(W / 2, W / 2);
      for (let i = 0; i < 3; i++) {
        const base = W * (0.285 + i * 0.065) * (1 + 0.012 * Math.sin(t / 900 - i * 0.9)), k = W * (0.03 + i * 0.012) * amp;
        g.beginPath();
        for (let a = 0; a <= 128; a++) {
          const q = a / 128 * 2 * Math.PI, v = wave ? (wave[Math.floor((a % 128) * wave.length / 128)] - 128) / 128 * 5 * Math.sin((a % 128) / 128 * Math.PI) : 0;
          const R = Math.min(W * 0.495, base + k * (0.6 * Math.sin(q * (5 + i * 2) + t / (260 + i * 90)) + 0.4 * Math.sin(q * (9 + i) - t / 210) + v));
          a ? g.lineTo(Math.cos(q) * R, Math.sin(q) * R) : g.moveTo(R, 0);
        }
        g.closePath(); g.strokeStyle = `rgba(${col},${(0.5 - i * 0.13) * (0.55 + 0.45 * on)})`; g.lineWidth = 2.2 - i * 0.5; g.stroke();
      }
    };
    const tick = t => { draw(t); raf = requestAnimationFrame(tick); };
    if (calm) draw(0); else raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 size-[185%] -translate-x-1/2 -translate-y-1/2" />;
}
