import { useEffect, useRef } from 'react';
import { useSettings } from '@/lib/settings';

/** Living blueprint: light runs along the grid, and the grid wakes up around the pointer. */
export default function Ambient({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null), motion = useSettings((s) => s.motion), theme = useSettings((s) => s.theme);
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext('2d')!, st = getComputedStyle(c), ink = (n: string, a: number) => `rgb(${st.getPropertyValue(n)} / ${a})`;
    const still = !motion || matchMedia('(prefers-reduced-motion: reduce)').matches, G = 56;
    let id = 0, w = 0, h = 0, last = 0;
    const at = { x: -999, y: -999, tx: -999, ty: -999 };
    const runs = Array.from({ length: 12 }, () => ({ across: true, line: 0, p: 0, v: 0, warm: false }));
    const fresh = (r: (typeof runs)[number], any = false) => { r.across = Math.random() < 0.5; r.line = Math.round((Math.random() * (r.across ? h : w)) / G) * G; r.v = (90 + Math.random() * 170) * (Math.random() < 0.5 ? -1 : 1); const len = r.across ? w : h; r.p = any ? Math.random() * len : r.v > 0 ? -160 : len + 160; r.warm = Math.random() < 0.22; };
    const size = () => { const d = Math.min(1.5, devicePixelRatio || 1); w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); runs.forEach((r) => fresh(r, true)); if (still) paint(0); };
    const paint = (dt: number) => {
      if (!c.isConnected) return;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = ink('--line', 0.07); ctx.lineWidth = 1; ctx.beginPath();
      for (let x = 0; x <= w; x += G) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); }
      for (let y = 0; y <= h; y += G) { ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); }
      ctx.stroke();
      if (still) return;
      at.x += (at.tx - at.x) * 0.14; at.y += (at.ty - at.y) * 0.14;
      const R = 210, x0 = Math.ceil((at.x - R) / G) * G, y0 = Math.ceil((at.y - R) / G) * G;
      for (let x = x0; x < at.x + R; x += G) for (let y = y0; y < at.y + R; y += G) {
        const k = 1 - Math.hypot(x - at.x, y - at.y) / R; if (k <= 0) continue;
        ctx.strokeStyle = ink('--holo', k * 0.9); const s = 3 + k * 5;
        ctx.beginPath(); ctx.moveTo(x - s, y + 0.5); ctx.lineTo(x + s, y + 0.5); ctx.moveTo(x + 0.5, y - s); ctx.lineTo(x + 0.5, y + s); ctx.stroke();
      }
      ctx.lineWidth = 1.5;
      for (const r of runs) {
        r.p += r.v * dt; const len = r.across ? w : h; if (r.p < -170 || r.p > len + 170) fresh(r);
        const tail = r.p - Math.sign(r.v) * 130, n = r.warm ? '--trace' : '--holo', g = r.across ? ctx.createLinearGradient(tail, 0, r.p, 0) : ctx.createLinearGradient(0, tail, 0, r.p);
        g.addColorStop(0, ink(n, 0)); g.addColorStop(1, ink(n, 0.7)); ctx.strokeStyle = g; ctx.beginPath();
        if (r.across) { ctx.moveTo(tail, r.line + 0.5); ctx.lineTo(r.p, r.line + 0.5); } else { ctx.moveTo(r.line + 0.5, tail); ctx.lineTo(r.line + 0.5, r.p); }
        ctx.stroke();
      }
    };
    const loop = (t: number) => { id = requestAnimationFrame(loop); paint(Math.min(0.05, (t - last) / 1000)); last = t; };
    const move = (e: PointerEvent) => { const b = c.getBoundingClientRect(); at.tx = e.clientX - b.left; at.ty = e.clientY - b.top; if (at.x < -900) { at.x = at.tx; at.y = at.ty; } };
    const ro = new ResizeObserver(size); ro.observe(c); size();
    if (!still) { id = requestAnimationFrame(loop); window.addEventListener('pointermove', move); }
    return () => { cancelAnimationFrame(id); ro.disconnect(); window.removeEventListener('pointermove', move); };
  }, [motion, theme]);
  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none ${className}`} />;
}
