import type { Pt } from './types';
import { BONES } from './poses';

const TUBES = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
let pad: HTMLCanvasElement | null = null;

/** Draws a translucent hand with its 21 tracked points. Points are 0 to 1 across the canvas. */
export function drawHand(ctx: CanvasRenderingContext2D, lm: Pt[], w: number, h: number, c: { body: string; line: string; tip: string; edge: string }, alpha = 0.2) {
  const P = lm.map((p) => [p.x * w, p.y * h] as const);
  const u = Math.hypot(P[9][0] - P[0][0], P[9][1] - P[0][1]);
  if (!Number.isFinite(u) || u < 4) return;
  // The body is drawn solid off-screen, then laid down once, so overlaps stay even.
  pad ??= document.createElement('canvas');
  if (pad.width !== ctx.canvas.width || pad.height !== ctx.canvas.height) { pad.width = ctx.canvas.width; pad.height = ctx.canvas.height; }
  const b = pad.getContext('2d')!;
  b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, pad.width, pad.height); b.setTransform(ctx.getTransform());
  b.strokeStyle = b.fillStyle = c.body; b.lineCap = b.lineJoin = 'round';
  b.beginPath(); [0, 1, 5, 9, 13, 17].forEach((i, n) => (n ? b.lineTo(P[i][0], P[i][1]) : b.moveTo(P[i][0], P[i][1]))); b.closePath();
  b.lineWidth = u * 0.3; b.stroke(); b.fill();
  TUBES.forEach((t, k) => { b.lineWidth = u * (k === 0 ? 0.25 : k === 4 ? 0.19 : 0.22); b.beginPath(); t.forEach((i, n) => (n ? b.lineTo(P[i][0], P[i][1]) : b.moveTo(P[i][0], P[i][1]))); b.stroke(); });
  ctx.save(); ctx.globalAlpha = alpha; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(pad, 0, 0); ctx.restore();
  ctx.save(); ctx.strokeStyle = c.line; ctx.lineWidth = Math.max(1.2, u * 0.018); ctx.lineCap = 'round';
  ctx.beginPath(); for (const [i, j] of BONES) { ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(P[j][0], P[j][1]); }
  // A dark edge first, so the hand stays readable over pale models.
  const lw = ctx.lineWidth; ctx.strokeStyle = c.edge; ctx.globalAlpha = 0.55; ctx.lineWidth = lw * 3.2; ctx.stroke(); ctx.strokeStyle = c.line; ctx.globalAlpha = 1; ctx.lineWidth = lw; ctx.stroke();
  P.forEach(([x, y], i) => { const tip = i % 4 === 0 && i > 0; ctx.fillStyle = tip ? c.tip : c.line; ctx.beginPath(); ctx.arc(x, y, Math.max(1.6, u * (tip ? 0.05 : 0.03)), 0, 7); ctx.fill(); });
  ctx.restore();
}
export function inkOf(el: Element) {
  const s = getComputedStyle(el), v = (n: string) => `rgb(${s.getPropertyValue(n).trim()})`;
  return { body: v('--holo'), line: v('--holo'), tip: v('--trace'), edge: v('--ground') };
}
