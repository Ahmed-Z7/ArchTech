import { POSES, blend, placeHand } from './poses';
import type { RawHand } from './types';

type PoseName = keyof typeof POSES;
export interface DemoHand { pose: PoseName; x: number; y: number }
export interface DemoStep { ms: number; hands: [DemoHand] | [DemoHand, DemoHand] | [] }

const one = (pose: PoseName, path: [number, number][], ms: number): DemoStep[] => path.map(([x, y]) => ({ ms, hands: [{ pose, x, y }] }));
/** A full tour of the controls. Loops until the engine is stopped. */
export const TOUR: DemoStep[] = [
  ...one('PALM', [[0.55, 0.5], [0.55, 0.5], [0.78, 0.44], [0.3, 0.52], [0.52, 0.5]], 1100),
  ...one('PINCH', [[0.55, 0.62], [0.55, 0.62], [0.55, 0.36], [0.55, 0.52]], 1000),
  ...one('FIST', [[0.55, 0.68], [0.55, 0.68], [0.55, 0.3], [0.55, 0.3], [0.55, 0.7]], 1100),
  ...one('TWO', [[0.55, 0.4], [0.55, 0.4], [0.55, 0.72], [0.55, 0.36]], 1200),
  { ms: 700, hands: [{ pose: 'PALM', x: 0.3, y: 0.5 }, { pose: 'TWO', x: 0.72, y: 0.5 }] },
  { ms: 2200, hands: [{ pose: 'PALM', x: 0.3, y: 0.5 }, { pose: 'TWO', x: 0.72, y: 0.5 }] },
  { ms: 700, hands: [{ pose: 'PINCH', x: 0.42, y: 0.5 }, { pose: 'PINCH', x: 0.58, y: 0.5 }] },
  { ms: 1500, hands: [{ pose: 'PINCH', x: 0.26, y: 0.5 }, { pose: 'PINCH', x: 0.76, y: 0.5 }] },
  ...one('THREE', [[0.55, 0.5], [0.55, 0.5]], 800),
];
export const DRILLS: Record<PoseName, DemoStep[]> = {
  PALM: one('PALM', [[0.5, 0.5], [0.76, 0.44], [0.26, 0.54], [0.5, 0.5]], 1000),
  PINCH: one('PINCH', [[0.5, 0.56], [0.5, 0.42], [0.5, 0.56]], 1000),
  FIST: one('FIST', [[0.5, 0.68], [0.5, 0.32], [0.5, 0.32], [0.5, 0.68]], 1000),
  INDEX: one('INDEX', [[0.36, 0.6], [0.62, 0.48], [0.62, 0.48], [0.5, 0.6]], 1000),
  TWO: one('TWO', [[0.5, 0.38], [0.5, 0.68], [0.5, 0.38]], 1100),
  THREE: one('THREE', [[0.5, 0.5], [0.5, 0.5]], 1000),
  FOUR: one('FOUR', [[0.5, 0.5], [0.5, 0.5]], 1000),
};

const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
/** Virtual hands at time `ms` of a looping script. */
export function demoHands(steps: DemoStep[], ms: number): RawHand[] {
  const total = steps.reduce((t, s) => t + s.ms, 0);
  let t = ms % total, i = 0;
  while (t >= steps[i].ms) { t -= steps[i].ms; i++; }
  const now = steps[i], was = steps[(i - 1 + steps.length) % steps.length];
  const k = ease(t / now.ms), kp = Math.min(1, t / 320);
  const sway = Math.sin(ms / 420) * 0.004;
  return now.hands.map((h, n) => {
    const p = was.hands[n] ?? h;
    // The second hand is the left hand of the same person, so it mirrors the first.
    const flip = now.hands.length === 2 ? n === 0 : false;
    return {
      label: flip ? 'Left' : 'Right',
      landmarks: placeHand(blend(POSES[p.pose], POSES[h.pose], ease(kp)), p.x + (h.x - p.x) * k + sway, p.y + (h.y - p.y) * k + sway, 0.17, flip),
    };
  });
}
