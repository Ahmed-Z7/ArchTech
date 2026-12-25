import { Check } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Plan from '@/components/Plan';
import Stage3D from '@/components/Stage3D';
import { GestureFigure } from '@/components/ui/HandCanvas';
import Shell from '@/components/ui/Shell';
import { getBuilding } from '@/lib/building';
import { GESTURES } from '@/lib/gesture/guide';
import { useSettings } from '@/lib/settings';
import { Stage, type StageState } from '@/lib/stage';

interface Lesson { id: string; title: string; building: string; view: Partial<StageState>; aim: [number, number]; plan?: boolean; text: string[]; ask: string; options: string[]; answer: number; why: string }
const LESSONS: Lesson[] = [
  { id: 'plan', title: 'A plan is a cut', building: 'sahel-villa', view: { level: 1, look: 'solid', cut: 0.27 }, aim: [0.4, 1.15], plan: true,
    text: ['Imagine a saw passing through the house about a metre above the floor. Lift off everything above it and look straight down.', 'That is a plan. Walls that were cut are drawn thick. Doors show the arc they swing through. Windows are thin lines because the saw went through glass.'],
    ask: 'Why are beams drawn dashed on a plan?', options: ['They are not built yet', 'They are above the cut, over your head', 'They are made of steel'], answer: 1, why: 'The saw passes below them. Dashes mean "this is here, but not at the height of the cut".' },
  { id: 'load', title: 'Follow the load', building: 'nile-terrace', view: { layers: 'civil', explode: 0.55 }, aim: [0.7, 0.3],
    text: ['Everything on a floor pushes down on its slab. The slab hands that weight to the beams, the beams to the columns, and the columns to the pads in the ground.', 'Look at one column and follow it down. It carries every floor above it, so the lowest one works hardest.'],
    ask: 'Which column carries the most load?', options: ['One on the third floor', 'They all carry the same', 'One on the ground floor'], answer: 2, why: 'It holds up its own floor and every floor above. In tall buildings the lower columns are made thicker for this reason.' },
  { id: 'tower', title: 'Why towers have a core', building: 'metropolis-tower', view: { level: 7, look: 'solid' }, aim: [0.6, 0.75],
    text: ['Wind pushes a tower sideways. Slim columns are good at carrying weight down and poor at resisting that push.', 'The concrete box in the middle holds the lifts and stairs, and it also works like a stiff spine from the ground to the roof.'],
    ask: 'What does the core do besides holding the lifts?', options: ['Stiffens the tower against wind', 'Keeps the offices warm', 'Makes the floors lighter'], answer: 0, why: 'A closed concrete box is very hard to bend or twist, so it takes most of the sideways push.' },
  { id: 'bridge', title: 'How a cable-stayed bridge stands', building: 'canal-crossing', view: {}, aim: [0.25, 0.2],
    text: ['The deck wants to fall. Each cable holds a piece of it and pulls on the top of a pylon.', 'Cables run to both sides of each pylon, so the sideways pulls cancel out. What is left pushes straight down through the pylon into the pile cap.'],
    ask: 'What would happen with cables on one side only?', options: ['Nothing, the pylon is strong', 'The pylon would be pulled over to that side', 'The deck would rise'], answer: 1, why: 'The pulls would no longer cancel, so the pylon would bend toward the loaded side.' },
];

function LessonView({ x }: { x: Lesson }) {
  const [stage] = useState(() => { const s = new Stage(x.view); s.aim(...x.aim); return s; }), [pick, setPick] = useState<number | null>(null), { lessons, set } = useSettings(), b = getBuilding(x.building), right = pick === x.answer;
  useEffect(() => { if (right && !lessons.includes(x.id)) set({ lessons: [...lessons, x.id] }); }, [right, lessons, set, x.id]);
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className={`grid gap-4 ${x.plan ? 'sm:grid-cols-2' : ''}`}><div className="h-[48vh] min-h-[320px] rounded border bg-sheet"><Stage3D stage={stage} building={b} wheel={false} label={x.title} className="h-full w-full" /></div>{x.plan && <div className="flex items-center rounded border bg-sheet p-3"><Plan building={b} level={1} dims={false} className="w-full" /></div>}</div>
      <div><h2 className="text-2xl">{x.title}</h2>{x.text.map((t) => <p key={t} className="mt-4 max-w-[60ch]">{t}</p>)}
        <fieldset className="mt-6"><legend className="font-medium">{x.ask}</legend><div className="mt-3 grid gap-2">{x.options.map((o, i) => <button key={o} aria-pressed={pick === i} onClick={() => setPick(i)} className={`flex min-h-[46px] items-center justify-between rounded border px-4 py-2 text-left hover:bg-raise ${pick === i ? (right ? '!border-ok' : '!border-redline') : ''}`}>{o}{pick === i && right && <Check size={18} className="text-ok" aria-hidden />}</button>)}</div></fieldset>
        <p className="mt-3 min-h-[3.2rem]" role="status">{pick !== null && (right ? x.why : 'Not that one. Turn the model and look again.')}</p></div>
    </div>
  );
}
export default function Academy() {
  const [on, setOn] = useState(LESSONS[0].id), done = useSettings((s) => s.lessons), x = LESSONS.find((l) => l.id === on)!;
  return (
    <Shell title="Academy">
      <div className="page">
        <h1 className="text-3xl">Academy</h1><p className="mt-3 max-w-[70ch] text-muted">Four short lessons for students of architecture and civil engineering, then every gesture ArchTech knows.</p>
        <div role="tablist" aria-label="Lessons" className="mt-6 flex flex-wrap gap-2">{LESSONS.map((l) => <button key={l.id} role="tab" aria-selected={on === l.id} onClick={() => setOn(l.id)} className={`btn ${on === l.id ? 'bg-holo text-onaccent hover:!bg-holo' : ''}`}>{l.title}{done.includes(l.id) && <Check size={16} aria-label="Done" />}</button>)}</div>
        <div className="mt-6" role="tabpanel"><LessonView key={x.id} x={x} /></div>
        <div className="mt-20 flex flex-wrap items-end justify-between gap-4"><h2 className="text-3xl">Every gesture</h2><Link href="/gesture-lab" className="btn">Practise them</Link></div>
        <div className="mt-6 grid gap-px overflow-hidden rounded border sm:grid-cols-2 lg:grid-cols-5" style={{ background: 'rgb(var(--line) / .26)' }}>{GESTURES.map((g) => <div key={g.name} className="bg-ground p-4"><GestureFigure gesture={g} className="h-40 w-full" /><h3 className="mt-2 text-lg">{g.name}</h3><p className="font-medium text-trace">{g.does}</p><p className="mt-1 text-sm text-muted">{g.how}</p></div>)}</div>
        <h2 className="mt-14 text-xl">Mouse, touch and keyboard</h2>
        <dl className="mt-3 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-4">{[['Turn', 'Drag, or the arrow keys'], ['Zoom', 'Scroll, pinch, or plus and minus'], ['Details', 'Press any part'], ['Start view', 'Home key, or Reset']].map(([k, v]) => <div key={k} className="border-t py-3"><dt className="font-medium">{k}</dt><dd className="text-sm text-muted">{v}</dd></div>)}</dl>
      </div>
    </Shell>
  );
}
