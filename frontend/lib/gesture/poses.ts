import type { Pt, Shape } from './types';

// A small hand model. It draws the hand illustrations and drives the demo
// engine, so what people see on screen is what the classifier reads.
type Curl = [number, number, number, number]; // index, middle, ring, little
interface Pose { curl: Curl; thumb: number; pinch: number }
export const POSES: Record<Exclude<Shape, 'NONE' | 'OTHER'>, Pose> = {
  PALM: { curl: [0, 0, 0, 0], thumb: 1, pinch: 0 }, FIST: { curl: [1, 1, 1, 1], thumb: 0, pinch: 0 },
  INDEX: { curl: [0, 1, 1, 1], thumb: 0, pinch: 0 }, TWO: { curl: [0, 0, 1, 1], thumb: 0, pinch: 0 },
  THREE: { curl: [0, 0, 0, 1], thumb: 0, pinch: 0 }, FOUR: { curl: [0, 0, 0, 0], thumb: 0, pinch: 0 },
  PINCH: { curl: [0.42, 0.18, 0.1, 0.05], thumb: 0.5, pinch: 1 },
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export function blend(a: Pose, b: Pose, k: number): Pose {
  return { curl: a.curl.map((c, i) => lerp(c, b.curl[i], k)) as Curl, thumb: lerp(a.thumb, b.thumb, k), pinch: lerp(a.pinch, b.pinch, k) };
}

// Unit space: wrist at 0,0. Middle knuckle at 0,-1. X right, Y down.
const BASE = [[0.33, -0.95, 0.12], [0, -1, 0.0], [-0.27, -0.94, -0.1], [-0.5, -0.8, -0.24]];
const LEN = [[0.46, 0.29, 0.22], [0.52, 0.32, 0.23], [0.48, 0.3, 0.22], [0.36, 0.22, 0.19]];

/** 21 landmarks in MediaPipe order, in unit hand space. */
export function handPoints(p: Pose): Pt[] {
  const pts: Pt[] = [{ x: 0, y: 0, z: 0 }];
  const chains = BASE.map(([bx, by, lean], f) => {
    let x = bx, y = by, z = 0, a = 0;
    const out: Pt[] = [{ x, y, z }];
    [78, 100, 62].forEach((deg, j) => {
      a += (p.curl[f] * deg * Math.PI) / 180;
      const len = LEN[f][j], reach = Math.cos(a) * len;
      x += Math.sin(lean * 1.5) * reach; y -= Math.cos(lean * 1.5) * reach; z -= Math.sin(a) * len;
      out.push({ x, y, z });
    });
    return out;
  });
  const open: Pt[] = [{ x: 0.3, y: -0.22, z: 0 }, { x: 0.58, y: -0.46, z: 0 }, { x: 0.82, y: -0.72, z: 0 }, { x: 0.99, y: -0.95, z: 0 }];
  const shut: Pt[] = [{ x: 0.28, y: -0.22, z: -0.1 }, { x: 0.46, y: -0.48, z: -0.25 }, { x: 0.3, y: -0.68, z: -0.4 }, { x: 0.08, y: -0.72, z: -0.45 }];
  const tip = chains[0][3];
  const grip: Pt[] = [{ x: 0.3, y: -0.22, z: -0.05 }, { x: 0.6, y: -0.5, z: -0.15 }, { x: 0.68, y: -0.86, z: -0.3 }, { x: tip.x + 0.07, y: tip.y + 0.08, z: tip.z }];
  const m = (a: number, b: number, k: number) => lerp(a, b, k);
  const thumb = open.map((o, i) => {
    const s = shut[i], g = grip[i];
    const b = { x: m(s.x, o.x, p.thumb), y: m(s.y, o.y, p.thumb), z: m(s.z, o.z, p.thumb) };
    return { x: m(b.x, g.x, p.pinch), y: m(b.y, g.y, p.pinch), z: m(b.z, g.z, p.pinch) };
  });
  pts.push(...thumb, ...chains.flat());
  return pts;
}

export const BONES = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
] as const;

/** Places a unit hand in camera space (0 to 1) with the middle knuckle at x, y. */
export function placeHand(p: Pose, x: number, y: number, size = 0.17, flip = false): Pt[] {
  return handPoints(p).map((q) => ({ x: x + ((flip ? -q.x : q.x) * size) / (4 / 3), y: y + (q.y + 1) * size, z: q.z * size }));
}
