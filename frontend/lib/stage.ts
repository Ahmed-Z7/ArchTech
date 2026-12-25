import { createStore, useStore, type StoreApi } from 'zustand';
import type { V3 } from './building';

export type Look = 'hologram' | 'solid';
export type Layers = 'all' | 'architect' | 'civil';
export interface Picked { id: string; label: string; kind: string; level: number; size: V3 | null; rooms: string[]; at: V3 }
export interface StageState {
  explode: number; cut: number; level: number | null; room: string | null; look: Look; layers: Layers;
  measure: boolean; points: V3[]; picked: Picked | null; spin: boolean;
}
const START: StageState = { explode: 0, cut: 1, level: null, room: null, look: 'hologram', layers: 'all', measure: false, points: [], picked: null, spin: false };
export const HOME = { yaw: 0.72, pitch: 0.42, zoom: 1 };
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * One stage: the view state plus the camera rig. Mouse, touch, keyboard and
 * gestures all write to the same `goal`, and the camera only ever eases
 * toward it. That is why zoom and orbit cannot fight each other.
 */
export class Stage {
  readonly store: StoreApi<StageState>;
  readonly goal = { ...HOME };
  readonly cur = { ...HOME, zoom: 0.8 };
  /** Set by the canvas. */
  wake: () => void = () => {};
  pickAt: (clientX: number, clientY: number) => void = () => {};
  private timers: ReturnType<typeof setTimeout>[] = [];

  constructor(init: Partial<StageState> = {}) {
    this.store = createStore<StageState>(() => ({ ...START, ...init }));
    this.store.subscribe(() => this.wake());
  }
  set(s: Partial<StageState>) { this.store.setState(s); }
  get() { return this.store.getState(); }
  orbit(dYaw: number, dPitch: number) { this.aim(this.goal.yaw + dYaw, this.goal.pitch + dPitch); }
  aim(yaw: number, pitch: number) { this.goal.yaw = yaw; this.goal.pitch = clamp(pitch, -0.15, 1.5); this.wake(); }
  zoomBy(f: number) { this.zoomTo(this.goal.zoom * f); }
  zoomTo(z: number) { this.goal.zoom = clamp(z, 0.35, 6); this.wake(); }
  focus(level: number | null, room: string | null = null) {
    this.goal.zoom = 1;
    if (level !== null) this.goal.pitch = room ? 0.85 : 0.72;
    this.set({ level, room, explode: 0, cut: 1, picked: null });
  }
  home() {
    this.cancel();
    // Unwind to the nearest full turn instead of spinning back.
    this.cur.yaw = HOME.yaw + ((((this.cur.yaw - HOME.yaw + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
    Object.assign(this.goal, HOME);
    this.set({ explode: 0, cut: 1, level: null, room: null, points: [], picked: null });
  }
  /** Walks through the floors one by one, then goes home. */
  scan(floors: number[], ms = 1500) {
    this.cancel();
    const list = floors.length > 8 ? floors.filter((_, i) => i % Math.ceil(floors.length / 8) === 0) : floors;
    list.forEach((f, i) => this.timers.push(setTimeout(() => this.focus(f), i * ms)));
    this.timers.push(setTimeout(() => this.home(), list.length * ms));
  }
  cancel() { this.timers.forEach(clearTimeout); this.timers = []; }
}
export function useStage<T>(stage: Stage, pick: (s: StageState) => T): T { return useStore(stage.store, pick); }
