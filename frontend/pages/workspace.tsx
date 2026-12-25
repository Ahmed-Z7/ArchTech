import { Box, Layers3, Ruler, RotateCcw, Hand } from 'lucide-react';
import { useEffect, useState } from 'react';
import Stage3D from '@/components/Stage3D';
import { useModel } from '@/components/useModel';
import Dropzone from '@/components/ui/Dropzone';
import { HandPanel } from '@/components/ui/HandControl';
import { LiveHands } from '@/components/ui/HandCanvas';
import ProjectPicker from '@/components/ui/ProjectPicker';
import Shell from '@/components/ui/Shell';
import { COMMAND_LABEL } from '@/lib/gesture/guide';
import { useCommand, useHub } from '@/lib/gesture/hub';
import { useProjects } from '@/lib/projects';
import { metres, num, useSettings } from '@/lib/settings';
import { Stage, useStage, type Layers } from '@/lib/stage';

export default function Workspace() {
  const [stage] = useState(() => new Stage()), current = useProjects((s) => s.current), m = useModel(current);
  const [hands, setHands] = useState(true);
  useEffect(() => { stage.home(); }, [stage, m.id]);
  return (
    <Shell title="Workspace" full>
      <h1 className="sr-only">3D workspace</h1>
      {/* The stage fills the screen; panels sit in grid cells on top, so none can ever share space. */}
      <div className="relative h-[58dvh] min-h-[340px] shrink-0 lg:absolute lg:inset-0 lg:h-auto">
        <Stage3D stage={stage} building={m.building} model={m.model} label={`3D model of ${m.name}`} className="h-full w-full" fill={0.86} offset={[0, 0.13]} />
        {hands && <LiveHands className="pointer-events-none absolute inset-0 h-full w-full" alpha={0.16} />}
        {(m.loading || m.error) && <div className="pointer-events-none absolute inset-0 grid place-items-center p-8 text-center" role="status"><p className="max-w-sm rounded bg-sheet p-4">{m.error ?? `Loading ${m.name}`}</p></div>}
      </div>
      <div className="relative grid flex-1 gap-3 p-3 lg:pointer-events-none lg:min-h-0 lg:grid-cols-[256px_minmax(0,1fr)_276px] lg:grid-rows-[minmax(0,1fr)_auto]">
        <aside aria-label="Model" className="panel flex min-h-0 flex-col gap-4 p-3 lg:pointer-events-auto lg:row-span-2 lg:max-h-full lg:self-start lg:overflow-y-auto">
          <ProjectPicker /><Floors stage={stage} m={m} /><Dropzone slim />
        </aside>
        <Caption />
        <aside aria-label="Hands and selection" className="flex min-h-0 flex-col gap-3 lg:pointer-events-auto lg:row-span-2 lg:max-h-full lg:self-start lg:overflow-y-auto">
          <div className="panel p-3"><HandPanel view="aspect-[16/10]" />
            <label className="mt-3 flex min-h-[28px] items-center gap-2 text-sm"><input type="checkbox" checked={hands} onChange={(e) => setHands(e.target.checked)} />Show hands over the model</label></div>
          <Selection stage={stage} m={m} />
        </aside>
        <Tools stage={stage} />
      </div>
    </Shell>
  );
}

type M = ReturnType<typeof useModel>;
function Floors({ stage, m }: { stage: Stage; m: M }) {
  const level = useStage(stage, (s) => s.level);
  const rows = m.building ? m.building.levels.filter((l) => m.building!.floors.includes(l.index)).map((l) => ({ i: l.index, name: l.name })) : [5, 4, 3, 2, 1].map((i) => ({ i, name: `Section ${i}` })).reverse();
  return (
    <div className="flex min-h-0 flex-col">
      <h2 className="mb-1 text-sm font-medium text-muted">{m.building && m.building.levels.some((l) => l.rooms.length) ? 'Floors' : 'Parts'}</h2>
      <div className="flex max-h-[38dvh] flex-col-reverse gap-px overflow-y-auto lg:max-h-[42dvh]">
        {rows.map((r) => <button key={r.i} aria-pressed={level === r.i} onClick={() => stage.focus(level === r.i ? null : r.i)} className={`flex min-h-[36px] shrink-0 items-center rounded px-2 text-left text-sm ${level === r.i ? 'bg-holo text-onaccent' : 'hover:bg-raise'}`}>{r.name}</button>)}
      </div>
    </div>
  );
}

function Caption() {
  const command = useCommand((s) => s.command), on = useHub((s) => s.status === 'running');
  return <div className="hidden justify-center self-start lg:flex" aria-hidden="true">{on && <p className="panel flex items-center gap-2 px-4 py-2 text-lg font-medium"><Hand size={18} className="text-trace" />{COMMAND_LABEL[command]}</p>}</div>;
}

function Selection({ stage, m }: { stage: Stage; m: M }) {
  const { picked, measure, points } = useStage(stage, (s) => s), units = useSettings((s) => s.units);
  const row = (k: string, v: string) => <div key={k} className="flex justify-between gap-3 border-t py-1.5 text-sm"><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></div>;
  let body;
  if (measure) body = <p className="text-sm text-muted">{points.length === 1 ? 'Now press the second point.' : 'Press two points on the model to measure between them.'}{m.model ? ' Uploaded models use the units saved in their file.' : ''}</p>;
  else if (picked) body = (
    <><h2 className="text-lg">{picked.kind}</h2><dl className="mt-2">
      {row('Detail', picked.label)}
      {picked.size && row('Size', picked.size.map((s) => metres(s, units)).join(' × '))}
      {picked.size && row('Volume', `${num(picked.size[0] * picked.size[1] * picked.size[2], 2)} m³`)}
      {row('Level', m.building?.levels.find((l) => l.index === picked.level)?.name ?? String(picked.level))}
      {picked.rooms.length > 0 && row('Next to', picked.rooms.map((r) => r.split('/').pop()).join(', '))}
    </dl></>);
  else if (m.building) body = (
    <><h2 className="text-lg">{m.building.name}</h2><p className="mt-1 text-sm text-muted">{m.building.summary}</p><dl className="mt-2">
      {row('Height', metres(m.building.size[1], units, 1))}{row('Footprint', `${metres(m.building.size[0], units, 1)} × ${metres(m.building.size[2], units, 1)}`)}{row('Elements', num(m.building.elements.length))}
    </dl><p className="mt-2 text-sm text-muted">Press any part to see its details.</p></>);
  else if (m.model) body = <><h2 className="text-lg">{m.name}</h2><dl className="mt-2">{row('Triangles', num(m.model.triangles))}</dl></>;
  else body = <p className="text-sm text-muted">Nothing selected.</p>;
  return <div className="panel p-3" aria-live="polite">{body}</div>;
}

function Tools({ stage }: { stage: Stage }) {
  const { explode, cut, look, layers, measure } = useStage(stage, (s) => s);
  const slider = (id: string, label: string, v: number, on: (n: number) => void) => (
    <label htmlFor={id} className="min-w-[110px] flex-1"><span className="flex justify-between text-sm"><span>{label}</span><span className="text-muted">{Math.round(v * 100)}%</span></span>
      <input id={id} type="range" min={0} max={100} value={Math.round(v * 100)} onChange={(e) => { stage.cancel(); on(+e.target.value / 100); }} /></label>
  );
  return (
    <div role="toolbar" aria-label="View tools" className="panel flex flex-wrap items-end gap-x-4 gap-y-3 p-3 lg:pointer-events-auto lg:col-start-2 lg:row-start-2 lg:mx-auto lg:w-full lg:max-w-[820px]">
      {slider('explode', 'Pull apart', explode, (v) => stage.set({ explode: v, level: null, room: null }))}
      {slider('cut', 'Slice', 1 - cut, (v) => stage.set({ cut: Math.max(0.04, 1 - v) }))}
      <label className="min-w-[120px]"><span className="mb-1 flex items-center gap-1.5 text-sm"><Layers3 size={14} aria-hidden />Discipline</span>
        <select className="field" style={{ minHeight: 38 }} value={layers} onChange={(e) => stage.set({ layers: e.target.value as Layers })}><option value="all">Everything</option><option value="architect">Architect</option><option value="civil">Civil engineer</option></select></label>
      <div className="flex gap-2">
        <button className="btn btn-sm" aria-pressed={look === 'solid'} onClick={() => stage.set({ look: look === 'solid' ? 'hologram' : 'solid' })}><Box size={16} aria-hidden />Solid</button>
        <button className="btn btn-sm" aria-pressed={measure} onClick={() => stage.set({ measure: !measure, points: [], picked: null })}><Ruler size={16} aria-hidden />Measure</button>
        <button className="btn btn-sm" onClick={() => stage.home()}><RotateCcw size={16} aria-hidden />Reset</button>
      </div>
    </div>
  );
}
