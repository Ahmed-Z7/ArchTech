import type { Command, Pt, Shape } from './types';

const ASPECT = 4 / 3;
/** Distance in image space, corrected for a 4:3 camera frame. */
export const dist = (a: Pt, b: Pt) => Math.hypot((a.x - b.x) * ASPECT, a.y - b.y);

/** Wrist to middle knuckle. Everything is measured against it, so distance from the camera does not matter. */
export const handScale = (lm: Pt[]) => Math.max(1e-4, dist(lm[0], lm[9]));

/** Extended fingers, thumb first. Uses distance from the wrist, so a tilted hand still reads correctly. */
export function fingers(lm: Pt[]): boolean[] {
  const thumb = dist(lm[4], lm[17]) > dist(lm[3], lm[17]) * 1.06 && dist(lm[4], lm[5]) > handScale(lm) * 0.42;
  return [thumb, ...[8, 12, 16, 20].map((tip) => dist(lm[tip], lm[0]) > dist(lm[tip - 2], lm[0]) * 1.12)];
}

export function classify(lm: Pt[], pinchAt = 0.3): Shape {
  if (!lm || lm.length < 21) return 'NONE';
  const s = handScale(lm);
  const [thumb, i, m, r, p] = fingers(lm);
  // A fist also brings thumb and index together, so a pinch needs the index tip clear of the palm.
  const indexOut = dist(lm[8], lm[0]) > dist(lm[5], lm[0]) * 1.08;
  if (dist(lm[4], lm[8]) / s < pinchAt && indexOut) return 'PINCH';
  const n = [i, m, r, p].filter(Boolean).length;
  if (n === 4) return thumb ? 'PALM' : 'FOUR';
  if (n === 0) return thumb ? 'OTHER' : 'FIST';
  if (n === 1 && i) return 'INDEX';
  if (n === 2 && i && m) return 'TWO';
  if (n === 3 && i && m && r) return 'THREE';
  return 'OTHER';
}

const ONE: Partial<Record<Shape, Command>> = {
  PALM: 'ORBIT', PINCH: 'ZOOM', FIST: 'EXPLODE', INDEX: 'POINT', TWO: 'SLICE', THREE: 'RESET', FOUR: 'SCAN',
};
const COUNT: Partial<Record<Shape, Command>> = { INDEX: 'FLOOR_1', TWO: 'FLOOR_2', THREE: 'FLOOR_3', FOUR: 'FLOOR_4' };

export function toCommand(shapes: Shape[]): Command {
  if (!shapes.length) return 'NONE';
  if (shapes.length === 1) return ONE[shapes[0]] ?? 'NONE';
  const [a, b] = shapes;
  if (a === 'PALM' && b === 'PALM') return 'EXIT';
  if (a === 'PINCH' && b === 'PINCH') return 'SPREAD';
  if (a === 'PALM' && COUNT[b]) return COUNT[b]!;
  if (b === 'PALM' && COUNT[a]) return COUNT[a]!;
  // A second hand at rest should not cancel what the first is doing.
  return ONE[a] ?? ONE[b] ?? 'NONE';
}
