import { clamp, type Stage } from '../stage';
import { useSettings } from '../settings';
import { hub } from './hub';
import type { Command, Frame } from './types';

export interface HandSource { frame: Frame; video: HTMLVideoElement | null; subscribe: (fn: (f: Frame) => void) => () => void; stop: () => void }
export interface DriveOptions { floors: number[]; viewport: () => DOMRect | null; source?: HandSource }

/** Turns the live command into stage moves. Values are taken when a command starts, so nothing jumps. */
export function driveStage(stage: Stage, opts: DriveOptions) {
  let last: Command = 'NONE';
  let from = { x: 0, y: 0, yaw: 0, pitch: 0, zoom: 1, spread: 1, explode: 0, cut: 1, t: 0, moved: 0 };
  let acted = false;

  const begin = (f: Frame) => {
    const s = stage.get();
    from = { x: f.anchor.x, y: f.anchor.y, yaw: stage.goal.yaw, pitch: stage.goal.pitch, zoom: stage.goal.zoom, spread: Math.max(0.02, f.spread), explode: s.explode, cut: s.cut, t: f.t, moved: 0 };
    acted = false;
  };
  const source: HandSource = opts.source ?? hub;
  return source.subscribe((f) => {
    if (f.command !== last) {
      // A quick pinch with little movement is a tap: select what is under it.
      if (last === 'ZOOM' && f.t - from.t < 650 && from.moved < 0.03) {
        const r = opts.viewport();
        if (r) stage.pickAt(r.left + from.x * r.width, r.top + from.y * r.height);
      }
      last = f.command;
      if (f.command !== 'NONE') { stage.cancel(); begin(f); }
    }
    if (f.command === 'NONE' || !f.hands.length) return;
    const k = useSettings.getState().sensitivity, dx = f.anchor.x - from.x, dy = f.anchor.y - from.y;
    from.moved = Math.max(from.moved, Math.hypot(dx, dy));
    switch (f.command) {
      case 'ORBIT': stage.aim(from.yaw - dx * 5 * k, from.pitch + dy * 2.6 * k); break;
      case 'ZOOM': stage.zoomTo(from.zoom * Math.exp(-dy * 3.6 * k)); break;
      case 'SPREAD': stage.zoomTo(from.zoom * Math.pow(Math.max(0.02, f.spread) / from.spread, 0.9)); break;
      case 'EXPLODE': stage.set({ explode: clamp(from.explode - dy * 2.8 * k, 0, 1) }); break;
      case 'SLICE': stage.set({ cut: clamp(from.cut - dy * 2.6 * k, 0.04, 1) }); break;
      case 'RESET': if (!acted) { acted = true; stage.home(); } break;
      case 'SCAN': if (!acted) { acted = true; stage.scan(opts.floors); } break;
      case 'EXIT': if (!acted && f.heldMs > 1500) { acted = true; stage.home(); source.stop(); } break;
      default:
        if (f.command.startsWith('FLOOR_') && !acted) {
          acted = true;
          const n = opts.floors[Number(f.command.slice(6)) - 1];
          if (n !== undefined) stage.focus(n);
        }
    }
  });
}
