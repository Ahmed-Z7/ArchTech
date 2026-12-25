import { demoHands, type DemoStep } from './demo';
import type { HandSource } from './drive';
import { Processor } from './processor';
import { EMPTY, type Frame } from './types';

/** A private virtual hand for one scene. It runs the same recogniser as the camera. */
export class LocalHand implements HandSource {
  frame: Frame = EMPTY;
  video = null;
  private fns = new Set<(f: Frame) => void>();
  private proc = new Processor();
  private id = 0;
  constructor(private script: DemoStep[]) {}
  subscribe = (fn: (f: Frame) => void) => { this.fns.add(fn); return () => { this.fns.delete(fn); }; };
  private emit(f: Frame) { this.frame = f; this.fns.forEach((fn) => fn(f)); }
  start() {
    cancelAnimationFrame(this.id);
    let last = 0, t0 = 0;
    const loop = (t: number) => {
      this.id = requestAnimationFrame(loop);
      t0 ||= t;
      if (t - last < 30) return;
      last = t;
      this.emit(this.proc.push(demoHands(this.script, t - t0), t));
    };
    this.id = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.id); this.proc.reset(); this.emit(EMPTY); }
}
