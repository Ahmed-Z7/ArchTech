import { useEffect, useRef, useState } from 'react';
import { GestureFigure, LiveHands } from '@/components/ui/HandCanvas';
import { ENGINES, EngineSwitch, StartButton } from '@/components/ui/HandControl';
import Shell from '@/components/ui/Shell';
import { DRILLS } from '@/lib/gesture/demo';
import { COMMAND_LABEL, GESTURES } from '@/lib/gesture/guide';
import { hub, useCommand, useHub } from '@/lib/gesture/hub';
import { useSettings } from '@/lib/settings';

const DRILL = GESTURES.filter((g) => !g.two);
export default function Lab() {
  const s = useSettings(), { status, note, fps, engine } = useHub(), { command, raw } = useCommand();
  const pips = useRef<HTMLDivElement>(null), track = useRef<HTMLCanvasElement>(null), [i, setI] = useState(-1), [times, setTimes] = useState<number[]>([]), t0 = useRef(0);

  // The strip shows what the camera thought (top) and what ArchTech acted on (bottom).
  useEffect(() => {
    const hist: [string, string][] = [];
    return hub.subscribe((f) => {
      pips.current?.querySelectorAll('i').forEach((el, n, all) => { (el as HTMLElement).style.opacity = f.raw !== 'NONE' && n < Math.round(f.progress * all.length) ? '1' : '0.18'; });
      hist.push([f.raw, f.command]); if (hist.length > 160) hist.shift();
      const c = track.current; if (!c || !c.clientWidth) return;
      const w = (c.width = c.clientWidth * 2), h = (c.height = c.clientHeight * 2), ctx = c.getContext('2d')!, st = getComputedStyle(c), col = (n: string) => `rgb(${st.getPropertyValue(n)})`, step = w / 160;
      const tone = (k: string) => (k === 'NONE' ? null : k === 'ORBIT' ? col('--holo') : k === 'ZOOM' || k === 'SPREAD' ? col('--trace') : k === 'EXPLODE' ? col('--redline') : k === 'SLICE' ? col('--ok') : col('--muted'));
      hist.forEach(([a, b], x) => { for (const [k, y] of [[a, 0], [b, h * 0.54]] as const) { const t = tone(k); if (t) { ctx.fillStyle = t; ctx.fillRect(x * step, y, step + 0.5, h * 0.46); } } });
    });
  }, []);

  const target = i >= 0 ? DRILL[i] : null;
  useEffect(() => { if (target) hub.setScript(DRILLS[target.pose]); else hub.setScript(null); t0.current = performance.now(); return () => hub.setScript(null); }, [target, engine]);
  useEffect(() => {
    if (!target || command !== target.command) return;
    const at = performance.now() - t0.current, id = setTimeout(() => { setTimes((t) => [...t, at]); setI((n) => (n + 1 < DRILL.length ? n + 1 : -2)); }, 900);
    return () => clearTimeout(id);
  }, [command, target]);

  const slider = (id: 'frames' | 'smoothing' | 'pinch' | 'sensitivity' | 'dwell', label: string, help: string, min: number, max: number, step: number, show: string) => (
    <label className="block border-t py-3"><span className="flex justify-between"><span className="font-medium">{label}</span><span>{show}</span></span><input type="range" min={min} max={max} step={step} value={s[id]} onChange={(e) => s.set({ [id]: +e.target.value })} /><span className="block text-sm text-muted">{help}</span></label>
  );
  return (
    <Shell title="Gesture lab">
      <div className="page">
        <h1 className="text-3xl">Gesture lab</h1><p className="mt-3 max-w-[70ch] text-muted">See exactly what the tracker sees, tune it to your hand, then run the drill.</p>
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="grid content-start gap-4">
            <div className="relative aspect-[4/3] max-h-[62vh] w-full overflow-hidden rounded border bg-sheet"><LiveHands video className="absolute inset-0 h-full w-full" />
              {status !== 'running' && <div className="absolute inset-0 grid place-items-center p-6 text-center text-muted">{status === 'starting' ? 'Loading the hand model' : ENGINES.find((e) => e.id === s.engine)!.note}</div>}</div>
            <div className="grid gap-3 sm:grid-cols-[1.2fr_1fr]"><EngineSwitch /><StartButton /></div>
            {note && <p role="status" className="text-redline">{note}</p>}
            <div className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 rounded border p-4">
              <div><p className="text-sm text-muted">Acting on</p><p className="text-xl font-semibold" role="status">{COMMAND_LABEL[command]}</p></div>
              <div className="text-right"><p className="text-sm text-muted">Matching frames</p><div ref={pips} className="mt-1.5 flex justify-end gap-1" aria-hidden="true">{Array.from({ length: s.frames }, (_, n) => <i key={n} className="h-4 w-2.5 bg-trace" style={{ opacity: 0.18 }} />)}</div></div>
              <div className="col-span-2 grid grid-cols-[5.5rem_1fr] items-center gap-3 text-sm text-muted"><span className="grid h-14 grid-rows-2 items-center"><span>Seen</span><span>Acted on</span></span><canvas ref={track} className="h-14 w-full" aria-label="History of seen and accepted gestures" /></div>
              <p className="col-span-2 text-sm text-muted">Seen now: {COMMAND_LABEL[raw].toLowerCase()}{fps ? `. ${fps} frames a second` : ''}</p>
            </div>
          </div>
          <div className="grid content-start gap-8">
            <section><h2 className="text-xl">Drill</h2>
              {target ? <div className="mt-3 rounded border bg-sheet p-4"><GestureFigure gesture={target} className="h-44 w-full" /><p className="mt-2 text-sm text-muted">{i + 1} of {DRILL.length}</p><p className="wide text-xl font-semibold">{target.name}</p><p className="text-muted">{target.how}</p>{status !== 'running' && <p className="mt-2 text-trace">Start hand control to begin.</p>}<button className="btn btn-sm mt-3" onClick={() => setI(-1)}>Stop the drill</button></div>
                : <div className="mt-3 rounded border bg-sheet p-4">{i === -2 && <p className="mb-3 text-lg text-ok" role="status">All {DRILL.length} done. {(times.reduce((a, c) => a + c, 0) / Math.max(1, times.length) / 1000).toFixed(1)} seconds each on average.</p>}<p className="text-muted">Seven gestures, one after the other. Each is held for about a second.</p><button className="btn btn-main mt-3" onClick={() => { setTimes([]); setI(0); if (status === 'off' || status === 'error') void hub.start(); }}>{i === -2 ? 'Run it again' : 'Start the drill'}</button></div>}
            </section>
            <section><div className="mb-2 flex items-center justify-between"><h2 className="text-xl">Tuning</h2><button className="btn btn-sm" onClick={s.resetTuning}>Defaults</button></div>
              {slider('frames', 'Steadiness', 'How many matching frames before a gesture counts. More is calmer, fewer is quicker.', 2, 12, 1, `${s.frames} frames`)}
              {slider('smoothing', 'Response', 'Lower is smoother. Higher follows your hand more closely.', 0.15, 1, 0.05, `${Math.round(s.smoothing * 100)}%`)}
              {slider('pinch', 'Pinch distance', 'How close thumb and finger must be, as a share of your palm.', 0.15, 0.5, 0.01, `${Math.round(s.pinch * 100)}%`)}
              {slider('sensitivity', 'Sensitivity', 'How far the model moves for the same hand movement.', 0.4, 2, 0.1, `${s.sensitivity.toFixed(1)}×`)}
              {slider('dwell', 'Point and hold', 'How long to stay still before a button is pressed.', 0.5, 2.5, 0.1, `${s.dwell.toFixed(1)} s`)}
            </section>
          </div>
        </div>
      </div>
    </Shell>
  );
}
