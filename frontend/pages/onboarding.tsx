import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { Html } from '@react-three/drei';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Ambient from '@/components/Ambient';
import FilmScene from '@/components/FilmScene';
import HandScene from '@/components/HandScene';
import { Logo, Mark } from '@/components/Logo';
import Plan from '@/components/Plan';
import SplitView from '@/components/SplitView';
import Stage3D from '@/components/Stage3D';
import { EngineSwitch, StartButton } from '@/components/ui/HandControl';
import { GestureFigure, LiveHands } from '@/components/ui/HandCanvas';
import Prefs from '@/components/ui/Prefs';
import { drawingLoad, findClashes } from '@/lib/analysis';
import { getBuilding } from '@/lib/building';
import { DRILLS } from '@/lib/gesture/demo';
import { GESTURES } from '@/lib/gesture/guide';
import { hub, useCommand, useHub } from '@/lib/gesture/hub';
import { DIR, RTL, tr } from '@/lib/lang';
import { useSettings } from '@/lib/settings';
import { play } from '@/lib/sound';
import { HOME, Stage } from '@/lib/stage';
import { VILLA } from './index';

const STEPS = ['start', 'read', 'gap', 'cost', 'insight', 'next', 'try', 'role'] as const;
type Step = (typeof STEPS)[number];
const calm = () => !useSettings.getState().motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Runs `fn` with 0 to 1, eased, over `ms`. Jumps to the end when motion is off. */
function glide(ms: number, fn: (k: number) => void, wait = 0) {
  if (calm()) { fn(1); return () => {}; }
  let id = 0; const t0 = performance.now() + wait;
  const loop = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); fn(k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2); if (k < 1) id = requestAnimationFrame(loop); };
  id = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(id);
}

export default function Onboarding() {
  const router = useRouter(), set = useSettings((s) => s.set);
  const q = router.query.step as Step | undefined, step: Step = q && STEPS.includes(q) ? q : 'start', i = STEPS.indexOf(step);
  const go = useCallback((n: number) => { if (n < 0 || n >= STEPS.length) return; play('step'); void router.push({ query: { step: STEPS[n] } }, undefined, { shallow: true, scroll: true }); }, [router]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, select, [role=application]')) return;
      if (e.key === (RTL ? 'ArrowLeft' : 'ArrowRight')) go(i + 1);
      if (e.key === (RTL ? 'ArrowRight' : 'ArrowLeft')) go(i - 1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [go, i]);
  const enter = () => set({ story: true });
  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-x-clip">
      <Head><title>{tr('The story · ArchTech', 'القصة · ArchTech')}</title></Head>
      <Ambient className="fixed inset-0 -z-10 h-full w-full" />
      <header className="relative z-20 flex h-16 shrink-0 items-center justify-between gap-3 px-5 md:px-8">
        <Link href="/" onClick={enter} aria-label={tr('ArchTech home', 'ArchTech، الرئيسية')}><Logo height={27} /></Link>
        <div className="flex items-center gap-1 md:gap-3">{step !== 'start' && <Link href="/" onClick={enter} className="hidden px-2 py-2 text-sm text-muted hover:text-ink sm:block">{tr('Go to the site', 'ادخل الموقع على طول')}</Link>}<Prefs /></div>
      </header>
      <main key={step} className="wipe relative flex min-h-0 flex-1 flex-col">
        {step === 'start' && <Start next={() => go(1)} enter={enter} />}{step === 'read' && <Read />}{step === 'gap' && <Gap />}{step === 'cost' && <Cost />}{step === 'insight' && <Insight />}{step === 'next' && <Next />}{step === 'try' && <Try />}{step === 'role' && <Role />}
      </main>
      <div key={`${step}-line`} aria-hidden="true" className="pointer-events-none fixed inset-0 z-10 overflow-hidden"><i className="scan" /></div>
      {i > 0 && <footer className="sticky bottom-0 z-20 flex h-[68px] shrink-0 items-center gap-4 border-t bg-ground px-5 md:px-8">
        <button className="btn" onClick={() => go(i - 1)}><ArrowRight size={16} className="ltr:-scale-x-100" aria-hidden /><span className="sr-only sm:not-sr-only">{tr('Back', 'رجوع')}</span></button>
        <div className="mx-auto flex w-full max-w-md gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length - 1} aria-valuenow={i} aria-label={tr('Story progress', 'وصلت لفين في القصة')}>{STEPS.slice(1).map((s, n) => <span key={s} className="h-[4px] flex-1 bg-raise"><span className="block h-full bg-trace transition-[width] duration-500 ease-set" style={{ width: n < i ? '100%' : '0%' }} /></span>)}</div>
        {i < STEPS.length - 1 ? <button className="btn btn-main" onClick={() => go(i + 1)}>{tr('Next', 'التالي')}<ArrowLeft size={16} className="ltr:-scale-x-100" aria-hidden /></button> : <span className="hidden w-[88px] sm:block" />}
      </footer>}
    </div>
  );
}

const Rise = ({ text }: { text: string }) => <>{text.split(' ').map((w, n) => <span key={n}><span className="word" style={{ animationDelay: `${0.3 + n * 0.055}s` }}>{w}</span> </span>)}</>;
const Words = ({ title, children }: { title: string; children: React.ReactNode }) => <div><h1 className="text-3xl"><Rise text={title} /></h1><div className="stagger mt-5 grid max-w-[48ch] gap-4">{children}</div></div>;
const Two = ({ words, show, flip = false }: { words: React.ReactNode; show: React.ReactNode; flip?: boolean }) => (
  <div className={`mx-auto grid w-full max-w-[1440px] flex-1 content-start items-center gap-6 px-5 lg:content-normal lg:gap-8 py-6 md:px-8 ${flip ? 'lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)]' : 'lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]'}`}>{flip ? <><div className="min-w-0">{show}</div><div>{words}</div></> : <><div className="order-2 lg:order-1">{words}</div><div className="min-w-0 lg:order-2">{show}</div></>}</div>
);
const VIEW = 'h-[34dvh] min-h-[230px] lg:h-[70dvh]';

/** The building assembles itself from the ground up, then turns toward the pointer. */
function Start({ next, enter }: { next: () => void; enter: () => void }) {
  const [stage] = useState(() => { const s = new Stage({ explode: 1, cut: 0.04 }); s.aim(HOME.yaw - 1.5, 0.12); return s; }), [leaving, setLeaving] = useState(false), out = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    let yaw = HOME.yaw - 1.5, id = 0;
    const stop = glide(3400, (k) => { stage.set({ explode: 1 - k, cut: 0.04 + 0.96 * Math.min(1, k * 1.25) }); yaw = HOME.yaw - 1.5 * (1 - k); }, 500);
    const at = { x: 0, y: 0 }, t0 = performance.now(), still = calm();
    const loop = (t: number) => { stage.aim(yaw + ((t - t0) / 1000) * 0.07 + at.x * 0.7, 0.34 + at.y * 0.3); id = requestAnimationFrame(loop); };
    if (still) stage.aim(HOME.yaw, HOME.pitch); else id = requestAnimationFrame(loop);
    const move = (e: PointerEvent) => { at.x = e.clientX / innerWidth - 0.5; at.y = e.clientY / innerHeight - 0.5; };
    window.addEventListener('pointermove', move);
    return () => { stop(); cancelAnimationFrame(id); window.removeEventListener('pointermove', move); clearTimeout(out.current); };
  }, [stage]);
  const begin = () => {
    if (leaving) return;
    setLeaving(true); play('key'); stage.set({ explode: 1 }); stage.zoomTo(2.1);
    out.current = setTimeout(next, calm() ? 0 : 780);
  };
  return (
    <div className="relative grid flex-1 grid-rows-[1fr_auto] md:grid-rows-1">
      <Stage3D stage={stage} building={getBuilding('nile-terrace')} gestures={false} still offset={[0.44 * DIR, 0]} fill={0.98} label={tr('A building assembling itself out of light', 'مبنى بيتجمع من نور')} className="!absolute inset-0 hidden md:block" />
      <Stage3D stage={stage} building={getBuilding('nile-terrace')} gestures={false} still fill={0.92} label={tr('A building assembling itself out of light', 'مبنى بيتجمع من نور')} className="min-h-[36dvh] md:hidden" />
      <div className={`relative self-end px-5 pb-10 transition-[opacity,transform] duration-500 md:self-center md:px-10 md:pb-16 ${leaving ? 'translate-y-4 opacity-0' : ''}`}>
        <Mark size={76} animate className="mb-6" />
        <h1 className="wide max-w-[11ch] text-4xl"><Rise text={tr('Hold the building in your hands', 'امسك المبنى بإيدك')} /></h1>
        <div className="stagger mt-6">
          <p className="max-w-[36ch] text-lg">{tr('From a flat drawing nobody can read, to a hologram you turn with your bare hands. The story takes two minutes.', 'من رسمة على ورق محدش فاهمها، لهولوجرام بتلفه بإيدك. الحكاية كلها دقيقتين.')}</p>
          <div className="mt-8 flex flex-wrap gap-3"><button className="btn btn-main glow min-h-[52px] px-8 text-lg" onClick={begin}>{tr('Start the story', 'ابدأ الحكاية')}<ArrowLeft size={19} className="ltr:-scale-x-100" aria-hidden /></button><Link href="/" onClick={enter} className="btn min-h-[52px] px-6">{tr('Go to the site', 'ادخل الموقع على طول')}</Link></div>
        </div>
      </div>
    </div>
  );
}

/** The right answer makes the drawing stand up into the floor it describes. */
function Read() {
  const b = getBuilding('nile-terrace'), l = b.levels[1], [hot, setHot] = useState<string | null>(null), [pick, setPick] = useState<string | null>(null), right = !!pick?.endsWith(tr('Bathroom', 'الحمام')), [stood, setStood] = useState(false);
  const [stage] = useState(() => { const s = new Stage({ level: 1, look: 'solid' }); s.aim(0, 1.5); return s; });
  useEffect(() => {
    if (!right) return;
    const bottom = b.center[1] - b.size[1] / 2, cut = (h: number) => (l.y - bottom + h) / b.size[1];
    stage.set({ cut: cut(0.03) });
    const show = setTimeout(() => { setStood(true); play('build'); }, 1300);
    const stop = glide(2600, (k) => { stage.set({ cut: cut(0.03 + k * l.h) }); stage.aim(k * 0.6, 1.5 - k * 0.68); }, 1700);
    return () => { clearTimeout(show); stop(); };
  }, [right, stage, b, l]);
  const press = (id: string) => { if (right) return; setPick(id); play(id.endsWith(tr('Bathroom', 'الحمام')) ? 'win' : 'miss'); };
  return <Two words={
    <Words title={tr("Find the bathroom", "فين الحمام؟")}>
      <p>{tr("This is how a building reaches a first-year student, a junior engineer and a site team: lines, arcs and numbers on a flat sheet.", "المبنى بيوصل كده لطالب سنة أولى، وللمهندس الجديد، ولفريق الموقع: خطوط وأقواس وأرقام على ورقة.")}</p>
      <p>{tr("The room names are hidden. Press the room you think is a bathroom.", "أسامي الأوض مستخبية. دوس على الأوضة اللي فاكرها الحمام.")}</p>
      <p className={`min-h-[5.6rem] text-lg ${right ? 'text-ok' : 'text-trace'}`} role="status">{pick && (stood ? tr('And this is what the drawing was trying to say. One look, no guessing.', 'وهو ده اللي الرسمة كانت عايزة تقوله. نظرة واحدة، من غير تخمين.') : right ? tr('That is it. You guessed from the door and the size. Now watch the drawing stand up.', 'هو ده. خمّنت من الباب والمقاس. دلوقتي بص والرسمة بتقف.') : tr(`That one is the ${pick.split('/').pop()!.toLowerCase().replace(/^living$/, 'living room')}. Try again.`, `دي ${pick.split('/').pop()}. جرّب تاني.`))}</p>
    </Words>} show={
    <div className={`relative ${VIEW}`}>
      <Plan building={b} level={1} names={false} draw hot={pick ?? hot} onHover={setHot} onPick={press} className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${stood ? 'pointer-events-none opacity-0' : ''}`} />
      {right && <div className={`absolute inset-0 transition-opacity duration-700 ${stood ? '' : 'pointer-events-none opacity-0'}`}><Stage3D stage={stage} building={b} hotRoom={pick} gestures={false} wheel={false} label={tr('The same floor in 3D', 'نفس الدور 3D')} className="h-full w-full" /></div>}
    </div>} />;
}
function Gap() {
  return <Two flip words={
    <Words title={tr("Two experts look at it and see different buildings", "خبيرين قدام نفس المبنى، وكل واحد شايف حاجة تانية")}>
      <p><strong className="text-trace">{tr("The architect", "المعماري")}</strong>{tr(" sees space, light and how people move through it.", " شايف المساحات والنور والناس بتتحرك إزاي.")}</p>
      <p><strong className="text-redline">{tr("The civil engineer", "المدني")}</strong>{tr(" sees what holds it up, and how to pour it.", " شايف إيه اللي شايل المبنى، وهيتصب إزاي.")}</p>
      <p>{tr("They send each other drawings, and each one translates the other's in their head. Drag the slider to swap eyes.", "بيبعتوا لبعض رسومات، وكل واحد بيترجم رسمة التاني في دماغه. حرّك المؤشر وشوف بعين كل واحد.")}</p>
    </Words>} show={<SplitView auto building={getBuilding('sahel-villa')} className={VIEW} />} />;
}
const Count = ({ to }: { to: number }) => { const [n, setN] = useState(0); useEffect(() => glide(1900, (k) => setN(Math.round(to * k)), 700), [to]); return <>{n}</>; };
/** Flies from the whole block into one doorway with a column standing in it. */
function Cost() {
  const b = getBuilding('nile-terrace'), l = drawingLoad(b), clash = useMemo(() => findClashes(b).filter((c) => c.severity === 'high'), [b]), [stage] = useState(() => new Stage({ look: 'solid' })), [there, setThere] = useState(false);
  useEffect(() => {
    const go = setTimeout(() => { stage.focus(1, clash[0]?.rooms[0] ?? null); stage.aim(-2.35, 0.8); play('step'); }, 1500), ring = setTimeout(() => { setThere(true); play('miss'); }, 2700);
    return () => { clearTimeout(go); clearTimeout(ring); };
  }, [stage, clash]);
  const Row = ({ n, t }: { n: number; t: string }) => <div className="grid grid-cols-[6.5rem_1fr] items-baseline gap-4 border-t py-3"><span className="wide text-2xl font-semibold text-trace"><Count to={n} /></span><span>{t}</span></div>;
  const rows = useMemo(() => <><Row n={l.sheets} t={tr('sheets, roughly, to describe it', 'لوحة تقريبًا عشان توصفها')} /><Row n={l.dimensions} t={tr('dimensions to read without a slip', 'مقاس لازم يتقري من غير غلطة')} /><Row n={clash.length} t={tr('places where a column cuts into a doorway', 'مكان فيه عمود داخل في فتحة باب')} /></>, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <Two words={
    <Words title={tr("The effort is huge, and mistakes still slip through", "مجهود كبير، والغلط برضه بيعدّي")}>
      <p>{tr("Here is what one small block of four floors asks people to keep in their heads:", "عمارة صغيرة أربع أدوار، وده اللي لازم يفضل في دماغك وإنت بتقراها:")}</p>
      <div>{rows}</div>
      <p>{tr("The last number is real for this model. On paper the wall and the column sit on different sheets. In 3D you see it at once.", "الرقم الأخير متحسوب من الموديل ده فعلًا. على الورق الحيطة في لوحة والعمود في لوحة تانية. في الـ 3D بتشوفها من أول نظرة.")}</p>
    </Words>} show={<Stage3D stage={stage} building={b} gestures={false} label={tr("A column standing in a doorway", "عمود واقف في فتحة باب")} className={`${VIEW} overflow-hidden rounded border bg-ground`}>{there && clash[0] && <Html position={clash[0].at} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}><span className="relative grid h-8 w-8 place-items-center"><i className="ping absolute inset-0 rounded-full border-2 border-redline" /><i className="h-3 w-3 rounded-full bg-redline" /></span></Html>}</Stage3D>} />;
}
function Insight() {
  return <Two flip words={
    <Words title={tr("Then we saw Tony Stark do it by hand", "وبعدين شفنا توني ستارك بيعملها بإيده")}>
      <p>{tr("No mouse and no drawing set. He turns his Malibu house, his tower and his suits in mid-air, pulls them apart and puts them back.", "لا ماوس ولا لوح رسم. بيلف بيته والبرج والبدل بتاعته في الهوا، يفكهم ويرجّعهم.")}</p>
      <p>{tr("Nobody has to teach you that interface. You have used your hands on objects all your life.", "الطريقة دي محدش محتاج يعلمهالك. إنت بتمسك الحاجات بإيدك من يوم ما اتولدت.")}</p>
    </Words>} show={<FilmScene />} />;
}
/** Eyes, light, then concrete: each line lights up as the scene changes to match. */
function Next() {
  const [n, setN] = useState(0);
  useEffect(() => { if (calm()) return; const id = setInterval(() => setN((v) => (v + 1) % 3), 4200); return () => clearInterval(id); }, []);
  const row = (k: number, head: string, text: string) => <button key={k} onClick={() => setN(k)} aria-pressed={n === k} className={`rounded border p-4 text-start transition-colors duration-500 ${n === k ? '!border-trace bg-raise' : 'bg-ground'}`}><strong className={`block text-lg ${n === k ? 'text-trace' : ''}`}>{head}</strong><span className="mt-1 block">{text}</span></button>;
  return <Two words={
    <Words title={tr("This is the next generation, and it runs on a laptop", "ده الجيل الجاي، وشغال على لابتوب")}>
      {row(0, 'Computer Vision', tr('Finds 21 points on each hand through your webcam.', 'بيلقط 21 نقطة على كل إيد من الكاميرا.'))}
      {row(1, tr('Hologram', 'هولوجرام'), tr('Shows the building as light, so you can see through it.', 'بيعرض المبنى كأنه نور، فتشوف اللي جواه.'))}
      {row(2, tr('A true 3D model', 'موديل 3D حقيقي'), tr('Every slice, count and measurement comes from the building itself.', 'كل قطع وعدد ومقاس طالع من المبنى نفسه.'))}
    </Words>} show={<HandScene building={getBuilding('sahel-villa')} script={VILLA} look={n === 2 ? 'solid' : 'hologram'} hand={n === 0 ? 2.3 : 1.5} label={tr('A virtual hand turning, slicing and lifting a villa', 'إيد وهمية بتلف فيلا وتقطعها وتفكها')} className={VIEW} />} />;
}
function Try() {
  const list = useMemo(() => GESTURES.slice(0, 3), []), [done, setDone] = useState<string[]>([]), [stage] = useState(() => new Stage());
  const command = useCommand((s) => s.command), engine = useHub((s) => s.engine), note = useHub((s) => s.note), now = list.find((g) => !done.includes(g.name));
  useEffect(() => { if (now) hub.setScript(DRILLS[now.pose]); return () => hub.setScript(null); }, [now, engine]);
  useEffect(() => {
    if (!now || command !== now.command) return;
    const t = setTimeout(() => { setDone((d) => [...d, now.name]); play('win'); }, 1800);
    return () => clearTimeout(t);
  }, [command, now]);
  return <Two words={
    <div>
      <h1 className="text-3xl"><Rise text={tr("Your turn", "دورك")} /></h1>
      <p className="mt-4 max-w-[48ch]">{tr("Use your camera, or let the demo hand show you. Hold each gesture for about two seconds.", "شغّل الكاميرا، أو سيب الإيد التجريبية توريك. اثبت على كل حركة حوالي ثانيتين.")}</p>
      <ol className="mt-5 grid gap-2">{list.map((g) => { const ok = done.includes(g.name), live = g === now; return (
        <li key={g.name} className={`grid grid-cols-[72px_1fr_24px] items-center gap-3 rounded border p-2 ${live ? 'bg-raise' : ''}`}><GestureFigure gesture={g} className="h-[56px] w-[72px]" /><div><p className="font-medium">{g.does}</p><p className="text-sm text-muted">{g.how}</p></div>{ok && <Check className="text-ok" aria-label={tr("Done", "تمت")} />}</li>); })}</ol>
      <div className="mt-4 grid max-w-sm gap-2"><EngineSwitch /><StartButton />{note && <p role="status" className="text-sm text-redline">{note}</p>}</div>
      <p className="mt-3 min-h-6 text-ok" role="status">{!now && tr('You have the three that matter most.', 'كده معاك أهم تلات حركات.')}</p>
    </div>} show={<div className={`relative ${VIEW}`}><Stage3D stage={stage} building={getBuilding('nile-terrace')} label={tr("Practice model", "موديل للتمرين")} className="h-full w-full" /><LiveHands className="pointer-events-none absolute inset-0 h-full w-full" /></div>} />;
}
function Role() {
  const set = useSettings((s) => s.set), router = useRouter();
  const pick = (role: 'architect' | 'civil' | 'student', to: string) => { set({ role, story: true }); play('key'); void router.push(to); };
  const card = (role: 'architect' | 'civil' | 'student', title: string, text: string, to: string, color: string) => (
    <button key={role} onClick={() => pick(role, to)} className="group grid content-start gap-3 rounded border bg-sheet p-6 text-start transition-[background-color,transform] duration-200 hover:-translate-y-1 hover:bg-raise"><span className={`h-1 w-12 ${color}`} /><span className="wide text-xl font-semibold">{title}</span><span className="text-muted">{text}</span><span className="mt-3 inline-flex items-center gap-2 font-medium">{tr("Start here", "ابدأ من هنا")}<ArrowLeft size={16} aria-hidden className="transition-transform ltr:-scale-x-100 rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1" /></span></button>
  );
  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-1 flex-col justify-center px-5 py-10 md:px-8">
      <Mark size={64} animate /><h1 className="mt-6 text-3xl"><Rise text={tr('Where do you want to start?', 'تحب تبدأ منين؟')} /></h1><p className="mt-3 text-muted">{tr('You can go anywhere later. This only picks the first page.', 'تقدر تروح أي حتة بعدين. ده بيختار أول صفحة بس.')}</p>
      <div className="stagger mt-8 grid gap-4 md:grid-cols-3">
        {card('architect', tr('I design', 'أنا بصمم'), tr('Open the model and work on it with your hands.', 'افتح الموديل واشتغل عليه بإيدك.'), '/workspace', 'bg-trace')}
        {card('civil', tr('I build', 'أنا بنفّذ'), tr('See clashes, notes and sign-offs, floor by floor.', 'شوف التعارضات والملاحظات والاعتمادات دور دور.'), '/collaboration', 'bg-redline')}
        {card('student', tr('I am learning', 'أنا بتعلم'), tr('Short lessons on reading plans and structure.', 'دروس قصيرة في قراية الرسومات والإنشاء.'), '/guide', 'bg-holo')}
      </div>
      <Link href="/" onClick={() => set({ story: true })} className="mt-6 inline-flex min-h-[42px] items-center self-start underline underline-offset-4">{tr('Or open the home page', 'أو افتح الصفحة الرئيسية')}</Link>
    </div>
  );
}
