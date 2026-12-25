import { useMemo } from 'react';
import { useSettings } from '@/lib/settings';

export interface Palette { bg: string; line: string; fill: string; arch: string; civil: string; glass: string; hot: string; grid: string; concrete: string; wall: string; film: boolean }
const CYAN: Palette = { bg: '#0b194a', line: '#a9ceff', fill: '#5d93ea', arch: '#ffd652', civil: '#ff7a5c', glass: '#9fd4ff', hot: '#ffd652', grid: '#5f7fce', concrete: '#aab8dc', wall: '#e8edfb', film: false };
const FILM: Palette = { bg: '#e8edf5', line: '#1d3f9e', fill: '#6f93dd', arch: '#a87400', civil: '#c7361a', glass: '#4f8fe0', hot: '#c98a00', grid: '#8ea3d6', concrete: '#b4bfd8', wall: '#ffffff', film: true };
export function usePalette(): Palette {
  const theme = useSettings((s) => s.theme);
  return useMemo(() => (theme === 'film' ? FILM : CYAN), [theme]);
}
