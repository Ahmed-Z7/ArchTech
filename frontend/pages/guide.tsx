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
import { play } from '@/lib/sound';
import { tr } from '@/lib/lang';

interface Lesson { id: string; title: string; building: string; view: Partial<StageState>; aim: [number, number]; plan?: boolean; text: string[]; ask: string; options: string[]; answer: number; why: string }
const LESSONS: Lesson[] = [
  { id: 'plan', title: tr('A plan is a cut', 'المسقط ده قطع'), building: 'sahel-villa', view: { level: 1, look: 'solid', cut: 0.27 }, aim: [0.4, 1.15], plan: true,
    text: [tr('Imagine a saw passing through the house about a metre above the floor. Lift off everything above it and look straight down.', 'تخيّل منشار بيعدّي في البيت على ارتفاع متر تقريبًا. شيل كل اللي فوقه وبص لتحت.'), tr('That is a plan. Walls that were cut are drawn thick. Doors show the arc they swing through. Windows are thin lines because the saw went through glass.', 'هو ده المسقط الأفقي. الحيطة اللي اتقطعت بتترسم تخينة. الباب بيترسم بالقوس اللي بيفتح فيه. والشباك خطوط رفيعة لأن المنشار عدّى في الإزاز.')],
    ask: tr('Why are beams drawn dashed on a plan?', 'ليه الكمرات بتترسم متقطعة في المسقط؟'), options: [tr('They are not built yet', 'لسه ما اتبنتش'), tr('They are above the cut, over your head', 'فوق مستوى القطع، فوق دماغك'), tr('They are made of steel', 'معمولة من حديد')], answer: 1, why: tr('The saw passes below them. Dashes mean "this is here, but not at the height of the cut".', 'المنشار بيعدّي من تحتها. الخط المتقطع معناه: الحاجة دي موجودة، بس مش على ارتفاع القطع.') },
  { id: 'load', title: tr('Follow the load', 'امشي ورا الحمل'), building: 'nile-terrace', view: { layers: 'civil', explode: 0.55 }, aim: [0.7, 0.3],
    text: [tr('Everything on a floor pushes down on its slab. The slab hands that weight to the beams, the beams to the columns, and the columns to the pads in the ground.', 'كل حاجة في الدور بتضغط على البلاطة. البلاطة بتسلّم الوزن للكمرات، والكمرات للأعمدة، والأعمدة للقواعد اللي في الأرض.'), tr('Look at one column and follow it down. It carries every floor above it, so the lowest one works hardest.', 'بص على عمود وانزل معاه. ده شايل كل الأدوار اللي فوقه، فاللي تحت خالص شغال أكتر واحد.')],
    ask: tr('Which column carries the most load?', 'أنهي عمود شايل أكتر؟'), options: [tr('One on the third floor', 'عمود في الدور التالت'), tr('They all carry the same', 'كلهم زي بعض'), tr('One on the ground floor', 'عمود في الدور الأرضي')], answer: 2, why: tr('It holds up its own floor and every floor above. In tall buildings the lower columns are made thicker for this reason.', 'شايل دوره وكل الأدوار اللي فوقه. عشان كده في الأبراج الأعمدة اللي تحت بتبقى أتخن.') },
  { id: 'tower', title: tr('Why towers have a core', 'البرج ليه له قلب'), building: 'metropolis-tower', view: { level: 7, look: 'solid' }, aim: [0.6, 0.75],
    text: [tr('Wind pushes a tower sideways. Slim columns are good at carrying weight down and poor at resisting that push.', 'الهوا بيزق البرج من الجنب. الأعمدة الرفيعة شاطرة تنزّل الوزن، بس ضعيفة قدام الزقة دي.'), tr('The concrete box in the middle holds the lifts and stairs, and it also works like a stiff spine from the ground to the roof.', 'الصندوق الخرسانة اللي في النص فيه الأسانسيرات والسلم، وكمان شغال عمود فقري ناشف من الأرض للسطح.')],
    ask: tr('What does the core do besides holding the lifts?', 'القلب بيعمل إيه غير إنه شايل الأسانسيرات؟'), options: [tr('Stiffens the tower against wind', 'بيثبّت البرج قدام الهوا'), tr('Keeps the offices warm', 'بيدفّي المكاتب'), tr('Makes the floors lighter', 'بيخفف الأدوار')], answer: 0, why: tr('A closed concrete box is very hard to bend or twist, so it takes most of the sideways push.', 'الصندوق الخرسانة المقفول صعب جدًا يتني أو يتلوي، فبياخد معظم الزقة الجانبية.') },
  { id: 'bridge', title: tr('How a cable-stayed bridge stands', 'الكوبري المعلق بكابلات واقف إزاي'), building: 'canal-crossing', view: {}, aim: [0.25, 0.2],
    text: [tr('The deck wants to fall. Each cable holds a piece of it and pulls on the top of a pylon.', 'سطح الكوبري عايز يقع. كل كابل ماسك حتة منه وبيشد في راس البرج.'), tr('Cables run to both sides of each pylon, so the sideways pulls cancel out. What is left pushes straight down through the pylon into the pile cap.', 'الكابلات رايحة على ناحيتين البرج، فالشد من هنا بيلغي الشد من هنا. واللي بيفضل بينزل لتحت في البرج لحد هامة الخوازيق.')],
    ask: tr('What would happen with cables on one side only?', 'لو الكابلات على ناحية واحدة بس، يحصل إيه؟'), options: [tr('Nothing, the pylon is strong', 'ولا حاجة، البرج جامد'), tr('The pylon would be pulled over to that side', 'البرج هيتشد للناحية دي'), tr('The deck would rise', 'سطح الكوبري هيترفع')], answer: 1, why: tr('The pulls would no longer cancel, so the pylon would bend toward the loaded side.', 'الشد مش هيلغي بعضه، فالبرج هيتني ناحية الكابلات.') },
];

function LessonView({ x }: { x: Lesson }) {
  const [stage] = useState(() => { const s = new Stage(x.view); s.aim(...x.aim); return s; }), [pick, setPick] = useState<number | null>(null), { lessons, set } = useSettings(), b = getBuilding(x.building), right = pick === x.answer;
  useEffect(() => { if (right && !lessons.includes(x.id)) set({ lessons: [...lessons, x.id] }); }, [right, lessons, set, x.id]);
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className={`grid gap-4 ${x.plan ? 'sm:grid-cols-2' : ''}`}><div className="h-[48vh] min-h-[320px] rounded border bg-sheet"><Stage3D stage={stage} building={b} wheel={false} label={x.title} className="h-full w-full" /></div>{x.plan && <div className="flex items-center rounded border bg-sheet p-3"><Plan building={b} level={1} dims={false} className="w-full" /></div>}</div>
      <div><h2 className="text-2xl">{x.title}</h2>{x.text.map((t) => <p key={t} className="mt-4 max-w-[60ch]">{t}</p>)}
        <fieldset className="mt-6"><legend className="font-medium">{x.ask}</legend><div className="mt-3 grid gap-2">{x.options.map((o, i) => <button key={o} aria-pressed={pick === i} onClick={() => { setPick(i); play(i === x.answer ? 'win' : 'miss'); }} className={`flex min-h-[46px] items-center justify-between rounded border px-4 py-2 text-start hover:bg-raise ${pick === i ? (right ? '!border-ok' : '!border-redline') : ''}`}>{o}{pick === i && right && <Check size={18} className="text-ok" aria-hidden />}</button>)}</div></fieldset>
        <p className="mt-3 min-h-[3.2rem]" role="status">{pick !== null && (right ? x.why : tr('Not that one. Turn the model and look again.', 'مش دي. لف الموديل وبص تاني.'))}</p></div>
    </div>
  );
}
export default function Academy() {
  const [on, setOn] = useState(LESSONS[0].id), done = useSettings((s) => s.lessons), x = LESSONS.find((l) => l.id === on)!;
  return (
    <Shell title={tr("Academy", "الأكاديمية")}>
      <div className="page">
        <h1 className="text-3xl">{tr("Academy", "الأكاديمية")}</h1><p className="mt-3 max-w-[70ch] text-muted">{tr("Four short lessons for students of architecture and civil engineering, then every gesture ArchTech knows.", "أربع دروس قصيرة لطلبة عمارة ومدني، وبعدهم كل الحركات اللي ArchTech بيفهمها.")}</p>
        <div role="tablist" aria-label={tr("Lessons", "الدروس")} className="mt-6 flex flex-wrap gap-2">{LESSONS.map((l) => <button key={l.id} role="tab" aria-selected={on === l.id} onClick={() => setOn(l.id)} className={`btn ${on === l.id ? 'bg-holo text-onaccent hover:!bg-holo' : ''}`}>{l.title}{done.includes(l.id) && <Check size={16} aria-label={tr("Done", "خلص")} />}</button>)}</div>
        <div className="mt-6" role="tabpanel"><LessonView key={x.id} x={x} /></div>
        <div className="mt-20 flex flex-wrap items-end justify-between gap-4"><h2 className="text-3xl">{tr("Every gesture", "كل الحركات")}</h2><Link href="/gesture-lab" className="btn">{tr("Practise them", "اتمرن عليهم")}</Link></div>
        <div className="mt-6 grid gap-px overflow-hidden rounded border sm:grid-cols-2 lg:grid-cols-5" style={{ background: 'rgb(var(--line) / .26)' }}>{GESTURES.map((g) => <div key={g.name} className="bg-ground p-4"><GestureFigure gesture={g} className="h-40 w-full" /><h3 className="mt-2 text-lg">{g.name}</h3><p className="font-medium text-trace">{g.does}</p><p className="mt-1 text-sm text-muted">{g.how}</p></div>)}</div>
        <h2 className="mt-14 text-xl">{tr("Mouse, touch and keyboard", "الماوس واللمس والكيبورد")}</h2>
        <dl className="mt-3 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-4">{[[tr('Turn', 'لف'), tr('Drag, or the arrow keys', 'اسحب، أو استخدم الأسهم')], [tr('Zoom', 'زووم'), tr('Scroll, pinch, or plus and minus', 'سكرول، أو قرصة، أو زائد وناقص')], [tr('Details', 'التفاصيل'), tr('Press any part', 'دوس على أي جزء')], [tr('Start view', 'أول منظر'), tr('Home key, or Reset', 'زرار Home، أو رجّع')]].map(([k, v]) => <div key={k} className="border-t py-3"><dt className="font-medium">{k}</dt><dd className="text-sm text-muted">{v}</dd></div>)}</dl>
      </div>
    </Shell>
  );
}
