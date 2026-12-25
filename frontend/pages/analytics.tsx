import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import ProjectPicker from '@/components/ui/ProjectPicker';
import Shell from '@/components/ui/Shell';
import { STEEL_RATIO, cuttingPlan, programme, takeoff } from '@/lib/analysis';
import { KIND_LABEL, getBuilding, type Kind } from '@/lib/building';
import { useProjects } from '@/lib/projects';
import { num } from '@/lib/settings';
import { tr } from '@/lib/lang';

export default function Quantities() {
  const { current, progress, setProgress } = useProjects(), b = getBuilding(current), [ratio, setRatio] = useState<Partial<Record<Kind, number>>>({}), [waste, setWaste] = useState(5);
  const q = useMemo(() => takeoff(b, { ratio }), [b, ratio]), cut = useMemo(() => cuttingPlan(b), [b]), prog = useMemo(() => programme(b), [b]);
  const per = useMemo(() => b.levels.map((l) => ({ l, q: takeoff(b, { level: l.index, ratio }) })), [b, ratio]);
  const pct = (i: number) => progress[`${b.id}:${i}`] ?? 0, poured = per.reduce((t, x) => t + (x.q.concrete * pct(x.l.index)) / 100, 0), top = Math.max(...per.map((x) => x.q.concrete));
  const order = q.concrete * (1 + waste / 100);
  const csv = () => {
    const rows = [[tr('Element', 'العنصر'), tr('Count', 'العدد'), tr('Concrete m3', 'خرسانة م3'), tr('Steel t', 'حديد طن'), tr('Formwork m2', 'شدة م2')], ...q.rows.map((r) => [KIND_LABEL[r.kind], r.count, r.concrete.toFixed(2), r.steel.toFixed(2), r.formwork.toFixed(1)])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' })); a.download = `${b.id}-quantities.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <Shell title={tr("Quantities", "الكميات")}>
      <div className="page">
        <div className="flex flex-wrap items-end justify-between gap-4"><h1 className="text-3xl">{tr("Quantities and progress", "الكميات والتقدم")}</h1><div className="flex items-end gap-3"><ProjectPicker buildingsOnly className="w-56" /><button className="btn" onClick={csv}><Download size={16} aria-hidden />CSV</button></div></div>
        <p className="mt-3 max-w-[70ch] text-muted">{tr("Every number is measured from the model. ", "كل رقم متقاس من الموديل نفسه. ")}{tr(`${num(b.elements.length)} elements were counted for ${b.name}.`, `${b.name} اتعد فيها ${num(b.elements.length)} عنصر.`)}</p>

        <dl className="mt-8 grid grid-cols-2 border-y md:grid-cols-4">
          {[[tr('Concrete', 'الخرسانة'), num(q.concrete), tr('m³', 'م³')], [tr('Reinforcement', 'حديد التسليح'), num(q.steel, 1), tr('t', 'طن')], [tr('Formwork', 'الشدة'), num(q.formwork), tr('m²', 'م²')], [tr('Concrete in place', 'اتصب لحد دلوقتي'), num(q.concrete ? (poured / q.concrete) * 100 : 0), '%']].map(([k, v, un], i) => <div key={k} className={`py-5 pe-4 ${i % 2 ? 'border-s ps-4' : ''} ${i > 1 ? 'border-t md:border-t-0' : ''} ${i === 2 ? 'md:border-s md:ps-4' : ''}`}><dt className="text-sm text-muted">{k}</dt><dd className="wide mt-1 text-2xl font-semibold">{v} <span className="text-lg font-normal text-muted">{un}</span></dd></div>)}
        </dl>

        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <section>
            <h2 className="text-xl">{tr("Take-off by element", "الحصر حسب العنصر")}</h2>
            <div className="overflow-x-auto"><table className="data mt-3 min-w-[520px]"><thead><tr><th>{tr("Element", "العنصر")}</th><th className="n">{tr("Count", "العدد")}</th><th className="n">{tr("Concrete, m³", "خرسانة، م³")}</th><th className="n">{tr("Steel, kg/m³", "حديد، كجم/م³")}</th><th className="n">{tr("Steel, t", "حديد، طن")}</th></tr></thead>
              <tbody>{q.rows.map((r) => <tr key={r.kind}><td>{KIND_LABEL[r.kind]}</td><td className="n">{num(r.count)}</td><td className="n">{num(r.concrete, 1)}</td><td className="n"><input type="number" min={0} max={400} aria-label={tr(`Steel ratio for ${KIND_LABEL[r.kind]}`, `نسبة الحديد: ${KIND_LABEL[r.kind]}`)} className="w-20 rounded border bg-transparent px-2 py-1 text-end" value={ratio[r.kind] ?? STEEL_RATIO[r.kind] ?? 0} onChange={(e) => setRatio({ ...ratio, [r.kind]: Math.max(0, +e.target.value) })} /></td><td className="n">{num(r.steel, 1)}</td></tr>)}</tbody></table></div>
            <p className="mt-3 text-sm text-muted">{tr("Steel ratios are typical planning values. Replace them with your engineer's.", "نسب الحديد أرقام تقديرية معتادة. حط مكانها أرقام المهندس بتاعك.")}</p>
            <label className="mt-6 block max-w-md"><span className="flex justify-between"><span>{tr("Allowance for spillage", "نسبة الهالك")}</span><span>{waste}%</span></span><input type="range" min={0} max={15} value={waste} onChange={(e) => setWaste(+e.target.value)} /></label>
            <p className="mt-1">{tr("Order ", "اطلب ")}<strong>{num(order)}{tr(" m³", " م³")}</strong>{tr(", about ", "، يعني حوالي ")}{num(Math.ceil(order / 8))}{tr(" mixer trucks of 8 m³.", " عربية خلاطة سعة 8 م³.")}</p>
          </section>
          <section>
            <h2 className="text-xl">{tr("Progress by level", "التقدم في كل دور")}</h2>
            <p className="mt-1 text-sm text-muted">{tr("Bar length is the concrete on that level. Drag to record what is poured.", "طول الشريط هو كمية الخرسانة في الدور. اسحب عشان تسجّل اللي اتصب.")}</p>
            <ul className="mt-4 grid max-h-[520px] gap-1 overflow-y-auto pe-2">{[...per].reverse().map(({ l, q: x }) => (
              <li key={l.index} className="grid grid-cols-[7.5rem_1fr_3rem] items-center gap-3 text-sm"><span className="truncate">{l.name}</span>
                <div className="grid min-h-[40px] items-center"><div className="relative h-3" style={{ width: `${Math.max(6, (x.concrete / top) * 100)}%`, background: 'rgb(var(--raise))' }}><div className="h-full bg-holo" style={{ width: `${pct(l.index)}%` }} /></div><input type="range" min={0} max={100} step={5} value={pct(l.index)} aria-label={tr(`${l.name}, percent poured`, `${l.name}، نسبة اللي اتصب`)} onChange={(e) => setProgress(b.id, l.index, +e.target.value)} /></div><span className="text-end">{pct(l.index)}%</span></li>))}</ul>
          </section>
        </div>

        <section className="mt-14">
          <h2 className="text-xl">{tr("Programme: ", "البرنامج الزمني: ")}{num(prog.days)}{tr(" working days", " يوم شغل")}</h2>
          <p className="mt-1 max-w-[70ch] text-sm text-muted">{tr("Worked out from the quantities at 90 m² of formwork and 60 m³ of concrete a day, 45 m² of wall a day, and 7 days before walls start on a new slab.", "محسوب من الكميات على أساس 90 م² شدة و60 م³ خرسانة و45 م² حوائط في اليوم، و7 أيام قبل ما الحوائط تبدأ على بلاطة جديدة.")}</p>
          <div className="mt-4 max-h-[460px] overflow-y-auto">{b.levels.map((l) => (
            <div key={l.index} className="grid grid-cols-[7.5rem_1fr] items-center gap-3 border-t py-1.5 text-sm"><span className="truncate">{l.name}</span><div className="relative h-9">{prog.activities.filter((a) => a.level === l.index).map((a, i) => <div key={a.name} title={tr(`${a.name}: day ${a.start + 1} to ${a.start + a.days}`, `${a.name}: من يوم ${a.start + 1} ليوم ${a.start + a.days}`)} className={`absolute h-[15px] ${a.name === 'الخرسانة' ? 'bg-redline' : 'bg-trace'}`} style={{ insetInlineStart: `${(a.start / prog.days) * 100}%`, width: `${Math.max(0.6, (a.days / prog.days) * 100)}%`, top: i * 18 + 1 }} />)}</div></div>))}
            <div className="grid grid-cols-[7.5rem_1fr] gap-3 border-t pt-2 text-sm text-muted"><span>{tr("Day", "اليوم")}</span><div className="flex justify-between"><span>1</span><span>{Math.round(prog.days / 2)}</span><span>{prog.days}</span></div></div></div>
          <div className="mt-3 flex gap-6 text-sm"><span className="flex items-center gap-2"><i className="h-3 w-5 bg-redline" />{tr("Structure", "الخرسانة")}</span><span className="flex items-center gap-2"><i className="h-3 w-5 bg-trace" />{tr("Walls and glazing", "الحوائط والإزاز")}</span></div>
        </section>

        {cut && <section className="mt-14 border-t pt-8">
          <h2 className="text-xl">{tr("Steel offcuts: ", "هالك الحديد: توفّر ")}{num(cut.saved)}{tr(" fewer bars if you cut lengths together", " سيخ لو قصيت الأطوال مع بعض")}</h2>
          <p className="mt-2 max-w-[70ch] text-muted">{tr("Columns and beams need ", "الأعمدة والكمرات محتاجة ")}{num(cut.cuts)}{tr(" main bars in ", " سيخ رئيسي بعدد أطوال ")}{cut.lengths}{tr(" lengths, all cut from 12 m stock. Assumes 8 bars a column and 6 a beam.", "، كلهم من أسياخ 12 م. محسوبة على 8 أسياخ للعمود و6 للكمرة.")}</p>
          <div className="mt-5 grid max-w-3xl gap-4">{([[tr('One length at a time', 'كل طول لوحده'), cut.separate], [tr('Lengths mixed on each bar', 'أطوال مختلفة من نفس السيخ'), cut.mixed]] as const).map(([t, v]) => <div key={t}><div className="flex justify-between text-sm"><span>{t}</span><span>{num(v.bars)}{tr(" bars, ", " سيخ، ")}{num(v.waste * 100, 1)}{tr("% offcut", "% هالك")}</span></div><div className="mt-1 h-4 bg-raise"><div className="ms-auto h-full bg-redline" style={{ width: `${v.waste * 100}%` }} /></div></div>)}</div>
        </section>}
      </div>
    </Shell>
  );
}
