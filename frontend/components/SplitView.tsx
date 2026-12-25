import { useEffect, useState } from 'react';
import type { Building } from '@/lib/building';
import { Stage } from '@/lib/stage';
import Stage3D from './Stage3D';

/** The same building twice: the architect's layer on the left, the engineer's on the right. */
export default function SplitView({ building, className = '', start = 50 }: { building: Building; className?: string; start?: number }) {
  const [at, setAt] = useState(start);
  const [a] = useState(() => new Stage({ layers: 'architect' })), [b] = useState(() => new Stage({ layers: 'civil' }));
  useEffect(() => {
    // Both cameras share one goal, so the halves always line up.
    const link = (x: Stage, y: Stage) => { const aim = x.aim.bind(x); x.aim = (yaw, pitch) => { aim(yaw, pitch); y.goal.yaw = x.goal.yaw; y.goal.pitch = x.goal.pitch; y.wake(); }; };
    link(a, b); link(b, a);
  }, [a, b]);
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }}><Stage3D stage={a} building={building} gestures={false} wheel={false} label="Architect's view" className="h-full w-full" /></div>
      <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${at}%)` }}><Stage3D stage={b} building={building} gestures={false} wheel={false} label="Civil engineer's view" className="h-full w-full" /></div>
      <div className="pointer-events-none absolute inset-y-0 w-px bg-ink" style={{ left: `${at}%` }} />
      <label className="absolute inset-x-4 bottom-3 grid gap-1 text-sm sm:inset-x-10">
        <span className="flex justify-between font-medium"><span className="text-trace">Architect</span><span className="text-redline">Civil engineer</span></span>
        <input type="range" min={0} max={100} value={at} onChange={(e) => setAt(+e.target.value)} aria-label="Move between the architect's view and the engineer's view" />
      </label>
    </div>
  );
}
