import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import ProjectPicker from '@/components/ui/ProjectPicker';
import Shell from '@/components/ui/Shell';
import { STEEL_RATIO, cuttingPlan, programme, takeoff } from '@/lib/analysis';
import { KIND_LABEL, getBuilding, type Kind } from '@/lib/building';
import { useProjects } from '@/lib/projects';
import { num } from '@/lib/settings';

export default function Quantities() {
  const { current, progress, setProgress } = useProjects(), b = getBuilding(current), [ratio, setRatio] = useState<Partial<Record<Kind, number>>>({}), [waste, setWaste] = useState(5);
  const q = useMemo(() => takeoff(b, { ratio }), [b, ratio]), cut = useMemo(() => cuttingPlan(b), [b]), prog = useMemo(() => programme(b), [b]);
  const per = useMemo(() => b.levels.map((l) => ({ l, q: takeoff(b, { level: l.index, ratio }) })), [b, ratio]);
  const pct = (i: number) => progress[`${b.id}:${i}`] ?? 0, poured = per.reduce((t, x) => t + (x.q.concrete * pct(x.l.index)) / 100, 0), top = Math.max(...per.map((x) => x.q.concrete));
  const order = q.concrete * (1 + waste / 100);
  const csv = () => {
    const rows = [['Element', 'Count', 'Concrete m3', 'Steel t', 'Formwork m2'], ...q.rows.map((r) => [KIND_LABEL[r.kind], r.count, r.concrete.toFixed(2), r.steel.toFixed(2), r.formwork.toFixed(1)])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' })); a.download = `${b.id}-quantities.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <Shell title="Quantities">
      <div className="page">
        <div className="flex flex-wrap items-end justify-between gap-4"><h1 className="text-3xl">Quantities and progress</h1><div className="flex items-end gap-3"><ProjectPicker buildingsOnly className="w-56" /><button className="btn" onClick={csv}><Download size={16} aria-hidden />CSV</button></div></div>
        <p className="mt-3 max-w-[70ch] text-muted">Every number is measured from the model. {num(b.elements.length)} elements were counted for {b.name}.</p>

        <dl className="mt-8 grid grid-cols-2 border-y md:grid-cols-4">
          {[['Concrete', num(q.concrete), 'm³'], ['Reinforcement', num(q.steel, 1), 't'], ['Formwork', num(q.formwork), 'm²'], ['Concrete in place', num(q.concrete ? (poured / q.concrete) * 100 : 0), '%']].map(([k, v, un], i) => <div key={k} className={`py-5 pr-4 ${i % 2 ? 'border-l pl-4' : ''} ${i > 1 ? 'border-t md:border-t-0' : ''} ${i === 2 ? 'md:border-l md:pl-4' : ''}`}><dt className="text-sm text-muted">{k}</dt><dd className="wide mt-1 text-2xl font-semibold">{v} <span className="text-lg font-normal text-muted">{un}</span></dd></div>)}
        </dl>

        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <section>
            <h2 className="text-xl">Take-off by element</h2>
            <div className="overflow-x-auto"><table className="data mt-3 min-w-[520px]"><thead><tr><th>Element</th><th className="n">Count</th><th className="n">Concrete, m³</th><th className="n">Steel, kg/m³</th><th className="n">Steel, t</th></tr></thead>
              <tbody>{q.rows.map((r) => <tr key={r.kind}><td>{KIND_LABEL[r.kind]}</td><td className="n">{num(r.count)}</td><td className="n">{num(r.concrete, 1)}</td><td className="n"><input type="number" min={0} max={400} aria-label={`Steel ratio for ${KIND_LABEL[r.kind]}`} className="w-20 rounded border bg-transparent px-2 py-1 text-right" value={ratio[r.kind] ?? STEEL_RATIO[r.kind] ?? 0} onChange={(e) => setRatio({ ...ratio, [r.kind]: Math.max(0, +e.target.value) })} /></td><td className="n">{num(r.steel, 1)}</td></tr>)}</tbody></table></div>
            <p className="mt-3 text-sm text-muted">Steel ratios are typical planning values. Replace them with your engineer's.</p>
            <label className="mt-6 block max-w-md"><span className="flex justify-between"><span>Allowance for spillage</span><span>{waste}%</span></span><input type="range" min={0} max={15} value={waste} onChange={(e) => setWaste(+e.target.value)} /></label>
            <p className="mt-1">Order <strong>{num(order)} m³</strong>, about {num(Math.ceil(order / 8))} mixer trucks of 8 m³.</p>
          </section>
          <section>
            <h2 className="text-xl">Progress by level</h2>
            <p className="mt-1 text-sm text-muted">Bar length is the concrete on that level. Drag to record what is poured.</p>
            <ul className="mt-4 grid max-h-[520px] gap-1 overflow-y-auto pr-2">{[...per].reverse().map(({ l, q: x }) => (
              <li key={l.index} className="grid grid-cols-[7.5rem_1fr_3rem] items-center gap-3 text-sm"><span className="truncate">{l.name}</span>
                <div className="grid min-h-[40px] items-center"><div className="relative h-3" style={{ width: `${Math.max(6, (x.concrete / top) * 100)}%`, background: 'rgb(var(--raise))' }}><div className="h-full bg-holo" style={{ width: `${pct(l.index)}%` }} /></div><input type="range" min={0} max={100} step={5} value={pct(l.index)} aria-label={`${l.name}, percent poured`} onChange={(e) => setProgress(b.id, l.index, +e.target.value)} /></div><span className="text-right">{pct(l.index)}%</span></li>))}</ul>
          </section>
        </div>

        <section className="mt-14">
          <h2 className="text-xl">Programme: {num(prog.days)} working days</h2>
          <p className="mt-1 max-w-[70ch] text-sm text-muted">Worked out from the quantities at 90 m² of formwork and 60 m³ of concrete a day, 45 m² of wall a day, and 7 days before walls start on a new slab.</p>
          <div className="mt-4 max-h-[460px] overflow-y-auto">{b.levels.map((l) => (
            <div key={l.index} className="grid grid-cols-[7.5rem_1fr] items-center gap-3 border-t py-1.5 text-sm"><span className="truncate">{l.name}</span><div className="relative h-9">{prog.activities.filter((a) => a.level === l.index).map((a, i) => <div key={a.name} title={`${a.name}: day ${a.start + 1} to ${a.start + a.days}`} className={`absolute h-[15px] ${a.name === 'Structure' ? 'bg-redline' : 'bg-trace'}`} style={{ left: `${(a.start / prog.days) * 100}%`, width: `${Math.max(0.6, (a.days / prog.days) * 100)}%`, top: i * 18 + 1 }} />)}</div></div>))}
            <div className="grid grid-cols-[7.5rem_1fr] gap-3 border-t pt-2 text-sm text-muted"><span>Day</span><div className="flex justify-between"><span>1</span><span>{Math.round(prog.days / 2)}</span><span>{prog.days}</span></div></div></div>
          <div className="mt-3 flex gap-6 text-sm"><span className="flex items-center gap-2"><i className="h-3 w-5 bg-redline" />Structure</span><span className="flex items-center gap-2"><i className="h-3 w-5 bg-trace" />Walls and glazing</span></div>
        </section>

        {cut && <section className="mt-14 border-t pt-8">
          <h2 className="text-xl">Steel offcuts: {num(cut.saved)} fewer bars if you cut lengths together</h2>
          <p className="mt-2 max-w-[70ch] text-muted">Columns and beams need {num(cut.cuts)} main bars in {cut.lengths} lengths, all cut from 12 m stock. Assumes 8 bars a column and 6 a beam.</p>
          <div className="mt-5 grid max-w-3xl gap-4">{([['One length at a time', cut.separate], ['Lengths mixed on each bar', cut.mixed]] as const).map(([t, v]) => <div key={t}><div className="flex justify-between text-sm"><span>{t}</span><span>{num(v.bars)} bars, {num(v.waste * 100, 1)}% offcut</span></div><div className="mt-1 h-4 bg-raise"><div className="ml-auto h-full bg-redline" style={{ width: `${v.waste * 100}%` }} /></div></div>)}</div>
        </section>}
      </div>
    </Shell>
  );
}
