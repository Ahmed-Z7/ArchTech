import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import FilmClips from '@/components/FilmClip';
import HandScene from '@/components/HandScene';
import { Logo, Mark } from '@/components/Logo';
import Plan from '@/components/Plan';
import SplitView from '@/components/SplitView';
import Stage3D from '@/components/Stage3D';
import { EngineSwitch, StartButton } from '@/components/ui/HandControl';
import { GestureFigure, LiveHands } from '@/components/ui/HandCanvas';
import { drawingLoad, findClashes } from '@/lib/analysis';
import { getBuilding } from '@/lib/building';
import { DRILLS } from '@/lib/gesture/demo';
import { GESTURES } from '@/lib/gesture/guide';
import { hub, useCommand, useHub } from '@/lib/gesture/hub';
import { useSettings } from '@/lib/settings';
import { Stage } from '@/lib/stage';
import { VILLA } from './index';

const STEPS = ['read', 'gap', 'cost', 'insight', 'next', 'try', 'role'] as const;
type Step = (typeof STEPS)[number];

export default function Onboarding() {
  const router = useRouter(), set = useSettings((s) => s.set);
  const q = router.query.step as Step | undefined, step: Step = q && STEPS.includes(q) ? q : 'read', i = STEPS.indexOf(step);
  const go = useCallback((n: number) => { if (n >= 0 && n < STEPS.length) void router.push({ query: { step: STEPS[n] } }, undefined, { shallow: true, scroll: true }); }, [router]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, select, [role=application]')) return;
      if (e.key === 'ArrowRight') go(i + 1);
      if (e.key === 'ArrowLeft') go(i - 1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [go, i]);
  return (
    <div className="flex min-h-dvh flex-col">
      <Head><title>The story · ArchTech</title></Head>
      <header className="flex h-14 shrink-0 items-center justify-between px-5 md:px-8">
        <Link href="/" aria-label="ArchTech home"><Logo height={27} /></Link>
        <Link href="/workspace" onClick={() => set({ onboarded: true })} className="px-2 py-2 text-sm text-muted hover:text-ink">Skip to the workspace</Link>
      </header>
      <main key={step} className="rise flex min-h-0 flex-1 flex-col">
        {step === 'read' && <Read />}{step === 'gap' && <Gap />}{step === 'cost' && <Cost />}{step === 'insight' && <Insight />}{step === 'next' && <Next />}{step === 'try' && <Try />}{step === 'role' && <Role />}
      </main>
      <footer className="sticky bottom-0 z-20 flex h-[68px] shrink-0 items-center gap-4 border-t bg-ground px-5 md:px-8">
        <button className="btn" onClick={() => go(i - 1)} disabled={i === 0}><ArrowLeft size={16} aria-hidden /><span className="hidden sm:inline">Back</span><span className="sr-only sm:hidden">Back</span></button>
        <div className="relative mx-auto h-[3px] w-full max-w-md bg-raise" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={i + 1} aria-label="Story progress"><div className="h-full bg-trace transition-[width] duration-500 ease-set" style={{ width: `${((i + 1) / STEPS.length) * 100}%` }} /></div>
        {i < STEPS.length - 1 ? <button className="btn btn-main" onClick={() => go(i + 1)}>Next<ArrowRight size={16} aria-hidden /></button> : <span className="hidden w-[88px] sm:block" />}
      </footer>
    </div>
  );
}

const Words = ({ title, children }: { title: string; children: React.ReactNode }) => <div><h1 className="text-3xl">{title}</h1><div className="mt-5 grid max-w-[48ch] gap-4">{children}</div></div>;
const Two = ({ words, show, flip = false }: { words: React.ReactNode; show: React.ReactNode; flip?: boolean }) => (
  <div className={`mx-auto grid w-full max-w-[1440px] flex-1 items-center gap-8 px-5 py-6 md:px-8 ${flip ? 'lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)]' : 'lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]'}`}>{flip ? <><div className="order-2 min-w-0 lg:order-1">{show}</div><div className="order-1 lg:order-2">{words}</div></> : <><div>{words}</div><div className="min-w-0">{show}</div></>}</div>
);

function Read() {
  const b = getBuilding('nile-terrace'), [hot, setHot] = useState<string | null>(null), [pick, setPick] = useState<string | null>(null), right = pick?.endsWith('Bathroom');
  return <Two words={
    <Words title="Find the bathroom">
      <p>This is how a building reaches a first-year student, a junior engineer and a site team: lines, arcs and numbers on a flat sheet.</p>
      <p>The room names are hidden. Press the room you think is a bathroom.</p>
      <p className={`min-h-[3.4rem] text-lg ${right ? 'text-ok' : 'text-trace'}`} role="status">{pick && (right ? 'That is it. You read the door swings and guessed from the size. Now do that for every room on every floor.' : `That one is the ${pick.split('/').pop()!.toLowerCase().replace(/^living$/, 'living room')}. Try again.`)}</p>
    </Words>} show={<Plan building={b} level={1} names={false} draw hot={pick ?? hot} onHover={setHot} onPick={setPick} className="max-h-[70dvh] w-full" />} />;
}
function Gap() {
  return <Two flip words={
    <Words title="Two experts look at it and see different buildings">
      <p><strong className="text-trace">The architect</strong> sees space, light and how people move through it.</p>
      <p><strong className="text-redline">The civil engineer</strong> sees what holds it up, and how to pour it.</p>
      <p>They send each other drawings, and each one translates the other's in their head. Drag the slider to swap eyes.</p>
    </Words>} show={<SplitView building={getBuilding('sahel-villa')} className="h-[44dvh] min-h-[320px] lg:h-[70dvh]" />} />;
}
function Cost() {
  const b = getBuilding('nile-terrace'), l = drawingLoad(b), clash = findClashes(b).filter((c) => c.severity === 'high'), [stage] = useState(() => { const s = new Stage({ level: 1, look: 'solid', room: clash[0]?.rooms[0] ?? null }); s.aim(-2.35, 0.8); return s; });
  const Row = ({ n, t }: { n: number; t: string }) => <div className="grid grid-cols-[6.5rem_1fr] items-baseline gap-4 border-t py-3"><span className="wide text-2xl font-semibold text-trace">{n}</span><span>{t}</span></div>;
  return <Two words={
    <Words title="The effort is huge, and mistakes still slip through">
      <p>Here is what one small block of four floors asks people to keep in their heads:</p>
      <div className="mt-2"><Row n={l.sheets} t="sheets, roughly, to describe it" /><Row n={l.dimensions} t="dimensions to read without a slip" /><Row n={clash.length} t="places where a column cuts into a doorway" /></div>
      <p>The last number is real for this model. On paper the wall and the column sit on different sheets. In 3D you see it at once.</p>
    </Words>} show={<Stage3D stage={stage} building={b} gestures={false} label="A column standing in a doorway" className="h-[44dvh] min-h-[320px] lg:h-[70dvh]" />} />;
}
function Insight() {
  return <Two flip words={
    <Words title="Then we saw Tony Stark do it by hand">
      <p>No mouse and no drawing set. He turns his Malibu house, his tower and his suits in mid-air, pulls them apart and puts them back.</p>
      <p>Nobody has to teach you that interface. You have used your hands on objects all your life.</p>
    </Words>} show={<FilmClips />} />;
}
function Next() {
  return <Two words={
    <Words title="This is the next generation, and it runs on a laptop">
      <p><strong>Computer vision</strong> finds 21 points on each hand through your webcam.</p>
      <p><strong>A hologram</strong> shows the building as light, so you can see through it.</p>
      <p><strong>A true 3D model</strong> sits behind it, so every slice, count and measurement is real.</p>
    </Words>} show={<HandScene building={getBuilding('sahel-villa')} script={VILLA} label="A virtual hand turning, slicing and lifting a villa" className="h-[44dvh] min-h-[320px] lg:h-[70dvh]" />} />;
}
function Try() {
  const list = useMemo(() => GESTURES.slice(0, 3), []), [done, setDone] = useState<string[]>([]), [stage] = useState(() => new Stage());
  const command = useCommand((s) => s.command), engine = useHub((s) => s.engine), note = useHub((s) => s.note), now = list.find((g) => !done.includes(g.name));
  useEffect(() => { if (now) hub.setScript(DRILLS[now.pose]); return () => hub.setScript(null); }, [now, engine]);
  useEffect(() => {
    if (!now || command !== now.command) return;
    const t = setTimeout(() => setDone((d) => [...d, now.name]), 1800);
    return () => clearTimeout(t);
  }, [command, now]);
  return <Two words={
    <div>
      <h1 className="text-3xl">Your turn</h1>
      <p className="mt-4 max-w-[48ch]">Use your camera, or let the demo hand show you. Hold each gesture for about two seconds.</p>
      <ol className="mt-5 grid gap-2">{list.map((g) => { const ok = done.includes(g.name), live = g === now; return (
        <li key={g.name} className={`grid grid-cols-[72px_1fr_24px] items-center gap-3 rounded border p-2 ${live ? 'bg-raise' : ''}`}><GestureFigure gesture={g} className="h-[56px] w-[72px]" /><div><p className="font-medium">{g.does}</p><p className="text-sm text-muted">{g.how}</p></div>{ok && <Check className="text-ok" aria-label="Done" />}</li>); })}</ol>
      <div className="mt-4 grid max-w-sm gap-2"><EngineSwitch /><StartButton />{note && <p role="status" className="text-sm text-redline">{note}</p>}</div>
      <p className="mt-3 min-h-6 text-ok" role="status">{!now && 'You have the three that matter most.'}</p>
    </div>} show={<div className="relative h-[44dvh] min-h-[320px] lg:h-[70dvh]"><Stage3D stage={stage} building={getBuilding('nile-terrace')} label="Practice model" className="h-full w-full" /><LiveHands className="pointer-events-none absolute inset-0 h-full w-full" /></div>} />;
}
function Role() {
  const set = useSettings((s) => s.set), router = useRouter();
  const pick = (role: 'architect' | 'civil' | 'student', to: string) => { set({ role, onboarded: true }); void router.push(to); };
  const card = (role: 'architect' | 'civil' | 'student', title: string, text: string, to: string, color: string) => (
    <button key={role} onClick={() => pick(role, to)} className="group grid content-start gap-3 rounded border bg-sheet p-6 text-left transition-colors hover:bg-raise"><span className={`h-1 w-12 ${color}`} /><span className="wide text-xl font-semibold">{title}</span><span className="text-muted">{text}</span><span className="mt-3 inline-flex items-center gap-2 font-medium">Start here<ArrowRight size={16} aria-hidden className="transition-transform group-hover:translate-x-1" /></span></button>
  );
  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-1 flex-col justify-center px-5 py-10 md:px-8">
      <Mark size={64} animate /><h1 className="mt-6 text-3xl">Where do you want to start?</h1><p className="mt-3 text-muted">You can go anywhere later. This only picks the first page.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {card('architect', 'I design', 'Open the model and work on it with your hands.', '/workspace', 'bg-trace')}
        {card('civil', 'I build', 'See clashes, notes and sign-offs, floor by floor.', '/collaboration', 'bg-redline')}
        {card('student', 'I am learning', 'Short lessons on reading plans and structure.', '/guide', 'bg-holo')}
      </div>
    </div>
  );
}
