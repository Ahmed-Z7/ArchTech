import { classify, dist, handScale, toCommand } from './classify';
import type { Command, Frame, Hand, Pt, RawHand } from './types';

/** A command goes live only after `n` identical frames in a row. */
export class Stabilizer {
  current: Command = 'NONE';
  private pending: Command = 'NONE';
  private count = 0;
  constructor(public n = 6) {}
  push(c: Command): Command {
    if (c === this.pending) this.count++;
    else { this.pending = c; this.count = 1; }
    if (this.count >= this.n) this.current = this.pending;
    return this.current;
  }
  get progress() { return Math.min(1, this.count / this.n); }
  reset() { this.current = this.pending = 'NONE'; this.count = 0; }
}

export interface Tuning { frames: number; smoothing: number; pinch: number }
const mix = (a: Pt, b: Pt, k: number): Pt => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });

/** Landmarks in, one stable command out. All three engines feed this same path. */
export class Processor {
  readonly stab = new Stabilizer(6);
  private prev: Hand[] = [];
  private since = 0;
  private last: Command = 'NONE';
  tuning: Tuning = { frames: 6, smoothing: 0.45, pinch: 0.3 };

  push(raw: RawHand[], t: number): Frame {
    this.stab.n = this.tuning.frames;
    const k = this.tuning.smoothing;
    const free = [...this.prev];
    const hands = raw.filter((h) => h.landmarks?.length >= 21).slice(0, 2).map((h) => {
      // Match each hand to its nearest previous position; labels can flip between frames.
      let best = -1, bd = 0.35;
      free.forEach((p, i) => { const d = dist(p.landmarks[9], h.landmarks[9]); if (d < bd) { bd = d; best = i; } });
      const was = best >= 0 ? free.splice(best, 1)[0] : null;
      const lm = was ? h.landmarks.map((p, i) => mix(was.landmarks[i], p, k)) : h.landmarks;
      const hand: Hand = {
        label: h.label, landmarks: lm, shape: classify(h.landmarks, was?.shape === 'PINCH' ? this.tuning.pinch * 1.35 : this.tuning.pinch),
        palm: lm[9], index: lm[8], pinch: mix(lm[4], lm[8], 0.5), scale: handScale(lm),
      };
      return hand;
    });
    this.prev = hands;
    const rawCmd = toCommand(hands.map((h) => h.shape));
    const command = this.stab.push(rawCmd);
    if (command !== this.last) { this.last = command; this.since = t; }
    const lead = hands.find((h) => h.shape !== 'OTHER') ?? hands[0];
    const a = !lead ? { x: 0.5, y: 0.5 } : command === 'POINT' ? lead.index : command === 'ZOOM' ? lead.pinch : lead.palm;
    return {
      hands, raw: rawCmd, command, progress: this.stab.progress, heldMs: command === 'NONE' ? 0 : t - this.since, t,
      anchor: { x: a.x, y: a.y }, spread: hands.length === 2 ? dist(hands[0].pinch, hands[1].pinch) : 0,
    };
  }
  reset() { this.stab.reset(); this.prev = []; this.last = 'NONE'; this.since = 0; }
}
