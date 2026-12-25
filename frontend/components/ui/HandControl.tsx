import { Hand, Play, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { COMMAND_LABEL } from '@/lib/gesture/guide';
import { hub, useCommand, useHub } from '@/lib/gesture/hub';
import type { EngineKind } from '@/lib/gesture/types';
import { useSettings } from '@/lib/settings';
import { tapAt } from '@/lib/tap';
import { LiveHands } from './HandCanvas';
import { tr } from '@/lib/lang';

export const ENGINES: { id: EngineKind; name: string; note: string }[] = [
  { id: 'browser', name: tr('Camera', 'الكاميرا'), note: tr('Tracks your hands in this browser. The picture never leaves the page.', 'بيتابع إيدك جوه المتصفح، والصورة مش بتخرج من الصفحة.') },
  { id: 'python', name: tr('Python engine', 'محرك Python'), note: tr('Uses the local server in the backend folder.', 'بيشتغل بالسيرفر اللي في فولدر backend على جهازك.') },
  { id: 'demo', name: tr('Demo hand', 'إيد تجريبية'), note: tr('A virtual hand. No camera needed.', 'إيد وهمية، مش محتاجة كاميرا.') },
];

export function EngineSwitch({ compact = false }: { compact?: boolean }) {
  const engine = useSettings((s) => s.engine), set = useSettings((s) => s.set), status = useHub((s) => s.status);
  const choose = (id: EngineKind) => { set({ engine: id }); if (status !== 'off') void hub.start(id); };
  return (
    <div role="group" aria-label={tr("Hand tracking source", "مصدر تتبع الإيد")} className="grid grid-cols-3 gap-1">
      {ENGINES.map((e) => <button key={e.id} className={`btn btn-sm px-1 ${compact ? 'text-xs' : ''}`} aria-pressed={engine === e.id} onClick={() => choose(e.id)}>{e.id === 'python' ? 'Python' : e.name}</button>)}
    </div>
  );
}

export function StartButton({ className = '' }: { className?: string }) {
  const status = useHub((s) => s.status), on = status === 'running' || status === 'starting';
  return (
    <button className={`btn ${on ? '' : 'btn-main'} ${className}`} onClick={() => (on ? hub.stop() : void hub.start())}>
      {on ? <Square size={15} aria-hidden /> : <Play size={15} aria-hidden />}{status === 'starting' ? tr('Starting, press to cancel', 'بيبدأ، دوس عشان تلغي') : on ? tr('Stop hand control', 'وقّف التحكم بالإيد') : tr('Start hand control', 'ابدأ التحكم بالإيد')}
    </button>
  );
}

/** Live view plus controls. Sits in normal flow, so it can never cover anything. */
export function HandPanel({ view = 'aspect-[4/3]' }: { view?: string }) {
  const { status, note, fps } = useHub(), command = useCommand((s) => s.command);
  const engine = useSettings((s) => s.engine);
  return (
    <div className="grid gap-3">
      <div className={`relative overflow-hidden rounded border bg-ground ${view}`}>
        <LiveHands video className="absolute inset-0 h-full w-full" />
        {status !== 'running' && (
          <div className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-muted">
            {status === 'starting' ? tr('Loading the hand model', 'بيحمّل موديل الإيد') : status === 'error' ? tr('Not running', 'مش شغال') : ENGINES.find((e) => e.id === engine)!.note}
          </div>
        )}
      </div>
      {status === 'running' && <div className="flex justify-between text-sm" aria-live="polite"><span>{COMMAND_LABEL[command]}</span><span className="text-muted">{fps ? tr(`${fps} fps`, `${fps} فريم/ث`) : ''}</span></div>}
      {note && <p className="text-sm text-redline" role="status">{note}</p>}
      <EngineSwitch compact />
      <StartButton />
    </div>
  );
}

/** Header button with the same panel in a drop-down, available on every page. */
export function HandMenu() {
  const [open, setOpen] = useState(false), ref = useRef<HTMLDivElement>(null), status = useHub((s) => s.status);
  useEffect(() => {
    if (!open) return;
    const out = (e: Event) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button className="btn btn-sm" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Hand size={17} aria-hidden className={status === 'running' ? 'text-ok' : ''} /><span className="hidden sm:inline">{tr("Hand control", "تحكم بالإيد")}</span>
        <span className="sr-only">{status === 'running' ? tr('(on)', '(شغال)') : tr('(off)', '(مقفول)')}</span>
      </button>
      {open && <div className="absolute end-0 top-[calc(100%+8px)] z-50 w-[300px] rounded border bg-sheet p-3 shadow-2xl"><HandPanel /></div>}
    </div>
  );
}

/** Point and hold: a ring follows the index finger and presses what it rests on. */
export function PointCursor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!, ring = el.querySelector('circle.p') as SVGCircleElement;
    let rest = { x: 0, y: 0, t: 0 }, fired = false;
    return hub.subscribe((f) => {
      const on = f.command === 'POINT';
      el.style.opacity = on ? '1' : '0';
      if (!on) { rest.t = 0; return; }
      const x = f.anchor.x * innerWidth, y = f.anchor.y * innerHeight, dwell = useSettings.getState().dwell * 1000;
      el.style.transform = `translate(${x}px, ${y}px)`;
      if (!rest.t || Math.hypot(x - rest.x, y - rest.y) > 34) { rest = { x, y, t: f.t }; fired = false; }
      const k = fired ? 0 : Math.min(1, (f.t - rest.t) / dwell);
      ring.style.strokeDashoffset = String(100 - k * 100);
      if (k >= 1 && !fired) { fired = true; tapAt(x, y); }
    });
  }, []);
  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-[90] opacity-0 transition-opacity duration-150">
      <svg width="52" height="52" viewBox="0 0 52 52" className="-translate-x-1/2 -translate-y-1/2">
        <circle cx="26" cy="26" r="20" fill="none" stroke="rgb(var(--holo))" strokeOpacity=".45" strokeWidth="2" />
        <circle className="p" cx="26" cy="26" r="20" fill="none" stroke="rgb(var(--trace))" strokeWidth="4" pathLength={100} strokeDasharray="100" strokeDashoffset="100" transform="rotate(-90 26 26)" />
        <circle cx="26" cy="26" r="3.5" fill="rgb(var(--trace))" />
      </svg>
    </div>
  );
}
