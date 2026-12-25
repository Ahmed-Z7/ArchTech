import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { EngineKind } from './gesture/types';
import { tr } from '@/lib/lang';

export interface Settings {
  engine: EngineKind; theme: 'cyanotype' | 'film'; motion: boolean; units: 'm' | 'ft'; dpr: 1 | 1.5 | 2;
  frames: number; smoothing: number; pinch: number; sensitivity: number; dwell: number; wsUrl: string;
  role: 'architect' | 'civil' | 'student' | null; story: boolean; sound: boolean; lessons: string[];
  set: (s: Partial<Settings>) => void; resetTuning: () => void;
}
export const TUNING = { frames: 6, smoothing: 0.45, pinch: 0.3, sensitivity: 1, dwell: 1 };
export const useSettings = create<Settings>()(persist((set) => ({
  engine: 'browser', theme: 'cyanotype', motion: true, units: 'm', dpr: 1.5, ...TUNING, wsUrl: 'ws://localhost:8000/ws',
  role: null, story: false, sound: true, lessons: [], set: (s) => set(s), resetTuning: () => set(TUNING),
}), { name: 'archtech-settings', skipHydration: true }));

export const metres = (m: number, units: 'm' | 'ft' = 'm', digits = 2) => {
  if (units === 'm') return tr(`${m.toFixed(digits)} m`, `${m.toFixed(digits)} م`);
  const inches = Math.round(m * 39.3701);
  return `${Math.floor(inches / 12)}′ ${inches % 12}″`;
};
export const num = (n: number, d = 0) => n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
