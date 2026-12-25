import { ArrowRight } from 'lucide-react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect } from 'react';
import HandScene from '@/components/HandScene';
import { Logo, Mark } from '@/components/Logo';
import Plan from '@/components/Plan';
import SplitView from '@/components/SplitView';
import Prefs from '@/components/ui/Prefs';
import { GestureFigure } from '@/components/ui/HandCanvas';
import { drawingLoad } from '@/lib/analysis';
import { getBuilding } from '@/lib/building';
import type { DemoStep } from '@/lib/gesture/demo';
import { GESTURES } from '@/lib/gesture/guide';
import { useSettings } from '@/lib/settings';
import { DIR, RTL, tr } from '@/lib/lang';

const at = (pose: 'PALM' | 'FIST' | 'PINCH' | 'TWO', x: number, y: number, ms: number): DemoStep => ({ ms, hands: [{ pose, x, y }] });
const HERO: DemoStep[] = [
  at('PALM', 0.76, 0.6, 700), at('PALM', 0.9, 0.56, 1700), at('PALM', 0.76, 0.62, 1500), at('FIST', 0.76, 0.74, 700), at('FIST', 0.76, 0.42, 1900), at('FIST', 0.76, 0.42, 1100),
  at('FIST', 0.76, 0.76, 1700), at('PALM', 0.76, 0.6, 900),
].map((s) => (RTL ? { ...s, hands: s.hands.map((q) => ({ ...q, x: 1 - q.x })) as DemoStep['hands'] } : s));
export const VILLA: DemoStep[] = [
  at('PALM', 0.62, 0.6, 700), at('PALM', 0.8, 0.55, 1500), at('PALM', 0.6, 0.62, 1500), at('TWO', 0.62, 0.42, 800), at('TWO', 0.62, 0.62, 1700), at('TWO', 0.62, 0.4, 1500), at('FIST', 0.62, 0.72, 700), at('FIST', 0.62, 0.45, 1500), at('FIST', 0.62, 0.75, 1500),
];

export default function Landing() {
  const b = getBuilding('nile-terrace'), load = drawingLoad(b), seen = useSettings((s) => s.story), router = useRouter();
  // The story comes before the site. A first visit starts there; finishing or skipping it opens this page.
  useEffect(() => { if (!seen) void router.replace('/onboarding'); }, [seen, router]);
  if (!seen) return <div className="grid min-h-dvh place-items-center" role="status" aria-label={tr("Opening the story", "القصة بتفتح")}><Mark size={72} /></div>;
  return (
    <>
      <Head><title>{tr("ArchTech · Hold the building in your hands", "ArchTech · امسك المبنى بإيدك")}</title></Head>
      <header className="absolute inset-x-0 top-0 z-10 flex h-16 items-center justify-between px-5 md:px-10">
        <Logo height={32} />
        <div className="flex items-center gap-3"><Prefs /><nav aria-label={tr("Main", "القايمة الرئيسية")} className="flex items-center gap-1 text-sm md:gap-3"><Link href="/projects" className="hidden px-3 py-2 hover:text-trace sm:block">{tr("Projects", "المشاريع")}</Link><Link href="/guide" className="hidden px-3 py-2 hover:text-trace sm:block">{tr("Academy", "الأكاديمية")}</Link><Link href="/workspace" className="btn btn-sm hidden sm:inline-flex">{tr("Open workspace", "افتح مساحة الشغل")}</Link></nav></div>
      </header>
      <main>
        <section className="relative grid min-h-[100dvh] grid-rows-[1fr_auto] overflow-hidden md:min-h-[700px] md:grid-rows-1">
          <HandScene building={b} script={HERO} offset={[0.42 * DIR, -0.02]} fill={0.98} label={tr("A virtual hand turning a four-floor building and pulling its floors apart", "إيد وهمية بتلف عمارة أربع أدوار وتفك أدوارها")} className="!absolute inset-0 hidden md:block" />
          <HandScene building={b} script={HERO} fill={0.9} offset={[0, -0.1]} label={tr("A virtual hand pulling a building apart", "إيد وهمية بتفك مبنى")} className="mt-16 min-h-[42dvh] md:hidden" />
          <div className="relative self-end px-5 pb-12 md:self-center md:px-10 md:pb-0">
            <h1 className="wide max-w-[10ch] text-4xl">{tr("Hold the building in your hands", "امسك المبنى بإيدك")}</h1>
            <p className="mt-6 max-w-[38ch] text-lg">{tr("ArchTech turns flat drawings into a 3D hologram. Architects and civil engineers turn it, slice it and pull it apart with bare hands and an ordinary webcam.", "ArchTech بيحوّل الرسومات لهولوجرام 3D. المعماري والمدني يلفوه ويقطعوه ويفكوه بإيديهم، وبكاميرا لابتوب عادية.")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/onboarding" className="btn btn-main px-6">{tr("Replay the story", "شوف القصة تاني")}<ArrowRight size={17} className="rtl:-scale-x-100" aria-hidden /></Link>
              <Link href="/workspace" className="btn px-6">{tr("Go straight to the model", "ادخل على الموديل على طول")}</Link>
            </div>
          </div>
        </section>

        <section className="border-t bg-sheet px-5 py-20 md:px-10 md:py-28">
          <div className="mx-auto grid max-w-[1320px] items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
            <div>
              <h2 className="text-3xl">{tr("A plan is a code you learn to read", "المسقط الأفقي شفرة لازم تتعلمها")}</h2>
              <p className="mt-6 max-w-[48ch]">{tr("Arcs are doors. Dashed lines are beams overhead. Heights live on a different sheet. Students and junior engineers have to rebuild all of it in their heads before they can ask a useful question.", "القوس باب. الخط المتقطع كمرة فوق دماغك. والارتفاعات في لوحة تانية خالص. الطالب والمهندس الجديد لازم يركّب ده كله في دماغه قبل ما يعرف يسأل سؤال مفيد.")}</p>
              <p className="mt-6 max-w-[48ch] text-lg">{tr("Describing this small block on paper takes about ", "عشان توصف العمارة الصغيرة دي على ورق محتاج حوالي ")}<strong className="text-trace">{load.sheets}{tr(" sheets", " لوحة")}</strong>{tr(" and ", " و")}<strong className="text-trace">{load.dimensions}{tr(" dimensions", " مقاس")}</strong>.</p>
              <Link href="/blueprints-2d-3d" className="btn mt-8">{tr("See this plan stand up in 3D", "شوف المسقط ده وهو بيقف 3D")}<ArrowRight size={16} className="rtl:-scale-x-100" aria-hidden /></Link>
            </div>
            <Plan building={b} level={1} className="w-full" />
          </div>
        </section>

        <section className="border-t px-5 py-20 md:px-10 md:py-28">
          <div className="mx-auto max-w-[1320px]">
            <h2 className="max-w-[20ch] text-3xl">{tr("Two people, one building, two pictures of it", "اتنين، ومبنى واحد، وكل واحد شايفه بشكل")}</h2>
            <p className="mt-6 max-w-[60ch]">{tr("The architect sees rooms, light and walls. The civil engineer sees columns, beams and load. Most site mistakes start in the space between those two pictures. Drag the slider to cross it.", "المعماري شايف أوض ونور وحوائط. المدني شايف أعمدة وكمرات وأحمال. وغلطات كتير في الموقع بتبدأ من الفرق بين الصورتين. حرّك المؤشر وعدّي من واحدة للتانية.")}</p>
            <SplitView building={getBuilding('sahel-villa')} className="mt-10 h-[56vh] min-h-[380px] rounded border bg-ground" />
          </div>
        </section>

        <section className="relative overflow-hidden border-t bg-sheet">
          <div className="mx-auto grid max-w-[1400px] items-center lg:grid-cols-2">
            <HandScene building={getBuilding('sahel-villa')} script={VILLA} start={{ look: 'solid' }} fill={1} label={tr("A virtual hand slicing a villa open", "إيد وهمية بتقطع فيلا")} className="h-[60vh] min-h-[380px]" />
            <div className="px-5 pb-20 md:px-10 lg:py-28">
              <h2 className="text-3xl">{tr("Tony Stark never opened a drawing set", "توني ستارك عمره ما فتح لوحة رسم")}</h2>
              <p className="mt-6 max-w-[48ch]">{tr("He walked into the workshop, picked his house up off the table as light, turned it, threw away what he did not need and kept building. It looked like fiction because of the hardware.", "دخل الورشة، شال بيته من على الترابيزة كأنه نور، لفّه، رمى اللي مش عايزه وكمّل بنا. كان شكله خيال علمي بسبب الأجهزة بس.")}</p>
              <p className="mt-4 max-w-[48ch]">{tr("Today a webcam can find 21 points on each hand, in the browser. That is enough.", "النهارده كاميرا عادية بتلقط 21 نقطة على كل إيد، من جوه المتصفح. وده كفاية.")}</p>
              <Link href="/onboarding?step=insight" className="btn mt-8">{tr("Watch the scene that started it", "اتفرج على المشهد اللي بدأت منه الفكرة")}<ArrowRight size={16} className="rtl:-scale-x-100" aria-hidden /></Link>
            </div>
          </div>
        </section>

        <section className="border-t px-5 py-20 md:px-10 md:py-28">
          <div className="mx-auto max-w-[1320px]">
            <h2 className="text-3xl">{tr("Four gestures cover most of it", "أربع حركات بيعملوا معظم الشغل")}</h2>
            <div className="mt-10 grid gap-px overflow-hidden rounded border sm:grid-cols-2 lg:grid-cols-4" style={{ background: 'rgb(var(--line) / .26)' }}>
              {GESTURES.slice(0, 4).map((g) => <div key={g.name} className="bg-ground p-5"><GestureFigure gesture={g} className="h-52 w-full" /><h3 className="mt-3 text-lg">{g.does}</h3><p className="mt-1 text-sm text-muted">{g.how}</p></div>)}
            </div>
            <div className="mt-10 flex flex-wrap gap-3"><Link href="/workspace" className="btn btn-main px-6">{tr("Open the workspace", "افتح مساحة الشغل")}</Link><Link href="/gesture-lab" className="btn px-6">{tr("Practise in the gesture lab", "اتمرن في معمل الحركات")}</Link></div>
          </div>
        </section>
      </main>
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t px-5 py-8 text-sm text-muted md:px-10">
        <Logo height={24} className="text-ink" /><p>{tr("A project by Malak Mohamed", "مشروع ملك محمد")}</p>
        <nav aria-label={tr("Footer", "روابط آخر الصفحة")} className="flex gap-5"><Link href="/brand" className="hover:text-ink">{tr("Brand", "الهوية")}</Link><Link href="/settings#credits" className="hover:text-ink">{tr("Credits", "المصادر")}</Link></nav>
      </footer>
    </>
  );
}
