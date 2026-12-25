import { Ruler } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Plan from '@/components/Plan';
import Stage3D from '@/components/Stage3D';
import ProjectPicker from '@/components/ui/ProjectPicker';
import Shell from '@/components/ui/Shell';
import { getBuilding, hasRooms } from '@/lib/building';
import { useProjects } from '@/lib/projects';
import { metres, useSettings } from '@/lib/settings';
import { Stage, useStage, type Layers } from '@/lib/stage';
import { tr } from '@/lib/lang';

export default function Blueprints() {
  const current = useProjects((s) => s.current), pick = getBuilding(current), b = hasRooms(pick) ? pick : getBuilding('nile-terrace');
  const units = useSettings((s) => s.units), [stage] = useState(() => new Stage({ look: 'solid' })), { layers, level, cut, picked } = useStage(stage, (s) => s);
  const [hot, setHot] = useState<string | null>(null), [tape, setTape] = useState(false), [pts, setPts] = useState<[number, number][]>([]), wrap = useRef<HTMLDivElement>(null);
  const lv = level ?? 1, l = b.levels.find((q) => q.index === lv)!, room = l.rooms.find((r) => r.id === hot);
  useEffect(() => { stage.focus(1); stage.aim(0.5, 0.95); setPts([]); setHot(null); }, [stage, b.id]);
  // The height slider cuts this floor only: 0 is the flat plan, 1 is the full storey.
  const bottom = b.center[1] - b.size[1] / 2, frac = (h: number) => (l.y - bottom + h) / b.size[1], rise = Math.min(1, Math.max(0, (cut * b.size[1] + bottom - l.y) / l.h));
  const setRise = (k: number) => stage.set({ cut: frac(Math.max(0.03, k * l.h)) });
  useEffect(() => { stage.set({ cut: frac(l.h) }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [lv, b.id]);
  useEffect(() => {
    if (!picked) return;
    const [x, , z] = picked.at;
    setHot(l.rooms.find((r) => x >= r.x && x <= r.x + r.w && z >= r.z && z <= r.z + r.d)?.id ?? null);
  }, [picked, l]);
  const mark = (e: React.MouseEvent) => {
    if (!tape) return;
    const svg = wrap.current!.querySelector('svg')!, p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
    // Snap to the nearest wall face line within 20 cm, as a careful reader would.
    const snap = (v: number, axis: 'x' | 'z') => { const c = l.walls.filter((w) => w.axis === axis).map((w) => w.at).sort((m, n) => Math.abs(m - v) - Math.abs(n - v))[0]; return c !== undefined && Math.abs(c - v) < 0.2 ? c : v; };
    const q: [number, number] = [snap(p.x, 'z'), snap(p.y, 'x')];
    setPts((o) => (o.length >= 2 ? [q] : [...o, q]));
  };
  const u = b.size[0] / 100;
  return (
    <Shell title={tr("2D and 3D", "2D و 3D")}>
      <div className="page">
        <h1 className="text-3xl">{tr("The same floor, flat and standing", "نفس الدور، نايم وواقف")}</h1>
        <p className="mt-3 max-w-[70ch] text-muted">{tr("Point at a room on the plan, or press it on the model, and it lights up on both. Lower the height to turn the model back into the plan.", "قف على أوضة في المسقط، أو دوس عليها في الموديل، وهتنوّر في الاتنين. نزّل الارتفاع والموديل يرجع مسقط.")}</p>
        <div className="mt-6 flex flex-wrap items-end gap-4">
          <ProjectPicker needRooms className="w-52" />
          <label className="w-40"><span className="mb-1 block text-sm text-muted">{tr("Floor", "الدور")}</span><select className="field" value={lv} onChange={(e) => { stage.focus(+e.target.value); setPts([]); setHot(null); }}>{b.levels.filter((q) => q.rooms.length).map((q) => <option key={q.index} value={q.index}>{q.name}</option>)}</select></label>
          <div role="group" aria-label={tr("Discipline", "التخصص")} className="flex gap-1">{([['all', tr('Both', 'الاتنين')], ['architect', tr('Architect', 'معماري')], ['civil', tr('Civil engineer', 'مدني')]] as [Layers, string][]).map(([k, t]) => <button key={k} className="btn" aria-pressed={layers === k} onClick={() => stage.set({ layers: k })}>{t}</button>)}</div>
          <button className="btn" aria-pressed={tape} onClick={() => { setTape(!tape); setPts([]); }}><Ruler size={16} aria-hidden />{tr("Measure on plan", "قيس على المسقط")}</button>
          <label className="min-w-[200px] flex-1"><span className="flex justify-between text-sm"><span className="text-muted">{tr("Height shown", "الارتفاع الظاهر")}</span><span>{metres(rise * l.h, units)}</span></span><input type="range" min={0} max={100} value={Math.round(rise * 100)} onChange={(e) => setRise(+e.target.value / 100)} /></label>
        </div>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <div ref={wrap} onClick={mark} className={`flex h-[62vh] min-h-[340px] items-center rounded border bg-sheet p-3 ${tape ? 'cursor-crosshair' : ''}`}>
            <Plan building={b} level={lv} layers={layers} hot={hot} onHover={(id) => !tape && setHot(id)} onPick={(id) => !tape && setHot(id)} className="h-full w-full">
              {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={0.8 * u} fill="rgb(var(--trace))" pointerEvents="none" />)}
              {pts.length === 2 && <g pointerEvents="none"><line x1={pts[0][0]} y1={pts[0][1]} x2={pts[1][0]} y2={pts[1][1]} stroke="rgb(var(--trace))" strokeWidth={0.4 * u} /><text x={(pts[0][0] + pts[1][0]) / 2} y={(pts[0][1] + pts[1][1]) / 2 - 1.2 * u} fontSize={2.6 * u} fontWeight={650} textAnchor="middle" fill="rgb(var(--trace))" stroke="rgb(var(--sheet))" strokeWidth={0.9 * u} style={{ paintOrder: 'stroke' }}>{metres(Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]), units)}</text></g>}
            </Plan>
          </div>
          <div className="h-[62vh] min-h-[340px] rounded border bg-sheet"><Stage3D stage={stage} building={b} hotRoom={hot} wheel={false} label={tr(`${l.name} of ${b.name} in 3D`, `${l.name} في ${b.name}، 3D`)} className="h-full w-full" /></div>
        </div>
        <p className="mt-4 min-h-7 text-lg" role="status">{tape ? (pts.length === 2 ? tr(`${metres(Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]), units)} between the two points.`, `${metres(Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]), units)} بين النقطتين.`) : tr('Press two points on the plan.', 'دوس على نقطتين في المسقط.')) : room ? tr(`${room.name}: ${metres(room.w, units)} by ${metres(room.d, units)}, ${(room.w * room.d).toFixed(1)} m², ${metres(l.h - 0.2, units)} clear height.`, `${room.name}: ${metres(room.w, units)} في ${metres(room.d, units)}، المساحة ${(room.w * room.d).toFixed(1)} م²، والارتفاع الصافي ${metres(l.h - 0.2, units)}.`) : ''}</p>
        <h2 className="mt-10 text-xl">{tr("What the marks mean", "العلامات دي معناها إيه")}</h2>
        <dl className="mt-4 grid gap-x-10 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          {[[tr('Thick white line', 'خط تخين'), tr('A wall, cut about a metre above the floor.', 'حيطة مقطوعة على ارتفاع متر تقريبًا.')], [tr('Quarter circle', 'ربع دايرة'), tr('The path a door takes when it opens.', 'مشوار الباب وهو بيفتح.')], [tr('Thin triple line', 'تلات خطوط رفيعة'), tr('A window in an outside wall.', 'شباك في حيطة خارجية.')], [tr('Red square', 'مربع أحمر'), tr('A column. It carries load straight down.', 'عمود، بينزّل الحمل لتحت على طول.')], [tr('Red dashes', 'خط أحمر متقطع'), tr('Beams overhead. You cannot see them from the room.', 'كمرات السقف. في الرسمة متقطعة لأنها فوق مستوى القطع.')], [tr('Numbered circle', 'دايرة فيها رقم'), tr('A grid line. Column B3 is where line B meets line 3.', 'محور. العمود B3 مكان ما محور B يقابل محور 3.')], [tr('Line with slashes', 'خط بشرطتين'), tr('A dimension, in metres, between two grid lines.', 'مقاس بين محورين، بالمتر.')], [tr('Row of thin boxes', 'مستطيلات رفيعة ورا بعض'), tr('Stair treads.', 'درج السلم.')]].map(([k, v]) => <div key={k} className="border-t pt-3"><dt className="font-medium">{k}</dt><dd className="text-sm text-muted">{v}</dd></div>)}
        </dl>
      </div>
    </Shell>
  );
}
