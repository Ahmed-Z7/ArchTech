import { useEffect, useRef, useState } from 'react';
import type { Building } from '@/lib/building';
import type { DemoStep } from '@/lib/gesture/demo';
import { LocalHand } from '@/lib/gesture/local';
import { useSettings } from '@/lib/settings';
import { Stage, type Look, type StageState } from '@/lib/stage';
import Stage3D from './Stage3D';
import { LiveHands } from './ui/HandCanvas';

/** A model worked by a virtual hand. Pauses off-screen and when motion is off. */
export default function HandScene({ building, script, className = '', start, offset, fill, label, aim, look, hand: size = 1.5 }: { building: Building; script: DemoStep[]; className?: string; start?: Partial<StageState>; offset?: [number, number]; fill?: number; label: string; aim?: [number, number]; look?: Look; /** Size of the drawn hand. */ hand?: number }) {
  const [stage] = useState(() => { const s = new Stage(start); if (aim) s.aim(...aim); return s; }), [hand] = useState(() => new LocalHand(script));
  const ref = useRef<HTMLDivElement>(null), motion = useSettings((s) => s.motion);
  useEffect(() => {
    if (!motion || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? hand.start() : hand.stop()), { threshold: 0.15 });
    io.observe(ref.current!);
    return () => { io.disconnect(); hand.stop(); };
  }, [hand, motion]);
  useEffect(() => { if (look) stage.set({ look }); }, [stage, look]);
  return (
    <div ref={ref} className={`relative ${className}`}>
      <Stage3D stage={stage} building={building} source={hand} label={label} still offset={offset} fill={fill} className="pointer-events-none h-full w-full" />
      <LiveHands source={hand} className="pointer-events-none absolute inset-0 h-full w-full" alpha={0.24} size={size} />
    </div>
  );
}
