import { useEffect, useRef } from 'react';
import { DRILLS, demoHands, type DemoStep } from '@/lib/gesture/demo';
import { drawHand, inkOf } from '@/lib/gesture/draw';
import type { HandSource } from '@/lib/gesture/drive';
import type { GestureInfo } from '@/lib/gesture/guide';
import { hub } from '@/lib/gesture/hub';
import { useSettings } from '@/lib/settings';

function fit(c: HTMLCanvasElement) {
  const r = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
  const ctx = c.getContext('2d')!;
  ctx.setTransform(r, 0, 0, r, 0, 0); ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

/** The live hands from whichever engine is running. `video` also shows the camera picture behind them. */
export function LiveHands({ className = '', video = false, alpha = 0.22, source = hub, size = 1.4 }: { className?: string; video?: boolean; alpha?: number; source?: HandSource; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    return source.subscribe((f) => {
      if (!c.clientWidth) return;
      const { ctx, w, h } = fit(c), v = source.video;
      if (video && v) { ctx.save(); ctx.globalAlpha = 0.55; ctx.translate(w, 0); ctx.scale(-1, 1); const s = Math.max(w / v.videoWidth, h / v.videoHeight); ctx.drawImage(v, (w - v.videoWidth * s) / 2, (h - v.videoHeight * s) / 2, v.videoWidth * s, v.videoHeight * s); ctx.restore(); }
      const ink = inkOf(c);
      // Hands arrive in 4:3 camera space. Keep their shape, map only where they are.
      f.hands.forEach((hand) => {
        const s = video ? Math.max(w / 4, h / 3) : Math.min(w / 4, h / 3) * size, cx = hand.palm.x * w, cy = hand.palm.y * h;
        const pts = video
          ? hand.landmarks.map((p) => ({ x: ((p.x - 0.5) * 4 * s + w / 2) / w, y: ((p.y - 0.5) * 3 * s + h / 2) / h, z: p.z }))
          : hand.landmarks.map((p) => ({ x: (cx + (p.x - hand.palm.x) * 4 * s) / w, y: (cy + (p.y - hand.palm.y) * 3 * s) / h, z: p.z }));
        drawHand(ctx, pts, w, h, ink, alpha);
      });
    });
  }, [video, alpha, source, size]);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}

const script = (g: GestureInfo): DemoStep[] => {
  if (!g.two) return DRILLS[g.pose];
  const a = g.pose, b = g.two, mk = (x: number, y: number): DemoStep => ({ ms: 1100, hands: [{ pose: a, x: 0.5 - x, y }, { pose: b, x: 0.5 + x, y }] });
  return g.command === 'SPREAD' ? [mk(0.12, 0.56), mk(0.3, 0.56)] : [mk(0.24, 0.56), mk(0.24, 0.55)];
};
/** An animated drawing of one gesture. Runs only while visible. */
export function GestureFigure({ gesture, className = '' }: { gesture: GestureInfo; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null), motion = useSettings((s) => s.motion), theme = useSettings((s) => s.theme);
  useEffect(() => {
    const c = ref.current!, steps = script(gesture), still = !motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
    let id = 0, on = false, t0 = 0;
    const paint = (t: number) => {
      if (!c.clientWidth) return;
      const { ctx, w, h } = fit(c), ink = inkOf(c), s = Math.min(w / 4, h / 3) * (gesture.two ? 1.25 : 1.75);
      demoHands(steps, t).forEach((hand) => {
        // Keep the hand large and shorten its travel, so it always stays in the frame.
        const k = hand.landmarks[9], roam = gesture.two ? 0.8 : 0.42, cx = 0.5 + (k.x - 0.5) * roam, cy = 0.44 + (k.y - 0.5) * roam;
        drawHand(ctx, hand.landmarks.map((p) => ({ x: ((cx - 0.5 + p.x - k.x) * 4 * s + w / 2) / w, y: ((cy - 0.5 + p.y - k.y) * 3 * s + h / 2) / h, z: 0 })), w, h, ink, 0.26);
      });
    };
    const loop = (t: number) => { t0 ||= t; paint(t - t0); id = requestAnimationFrame(loop); };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === on) return;
      on = e.isIntersecting;
      cancelAnimationFrame(id);
      if (on) { if (still) paint(900); else id = requestAnimationFrame(loop); }
    });
    io.observe(c);
    return () => { io.disconnect(); cancelAnimationFrame(id); };
  }, [gesture, motion, theme]);
  return <canvas ref={ref} className={className} role="img" aria-label={`${gesture.name}: ${gesture.how}`} />;
}
