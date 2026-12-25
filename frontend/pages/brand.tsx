import { Logo, Mark } from '@/components/Logo';
import { MARK } from '@/components/logoPaths';
import Shell from '@/components/ui/Shell';

const INKS = [['Prussian', '#0B194A', 'ground', 'The page. The blue of a cyanotype print.'], ['Sheet', '#11235F', 'sheet', 'Panels and drawings.'], ['Chalk', '#F0F4FF', 'ink', 'Text and cut walls.'], ['Hologram', '#9EC8FF', 'holo', 'The model, the hand, what is selected.'], ['Trace yellow', '#FFD652', 'trace', "The architect's trace paper. The main action."], ['Redline', '#FF7A5C', 'redline', "The engineer's markup pen. Structure and warnings."]];
const FILES = [['Logo, on dark', 'archtech-logo-on-dark.svg'], ['Logo, on light', 'archtech-logo-on-light.svg'], ['Logo, white', 'archtech-logo-mono-white.svg'], ['Logo, ink', 'archtech-logo-mono-ink.svg'], ['Mark, on dark', 'archtech-mark-on-dark.svg'], ['Mark, on light', 'archtech-mark-on-light.svg']];
export default function Brand() {
  return (
    <Shell title="Brand">
      <div className="page">
        <h1 className="sr-only">ArchTech brand</h1>
        <div className="grid min-h-[46vh] place-items-center rounded border bg-sheet p-8"><Logo height={110} className="h-auto w-full max-w-[560px]" /></div>
        <section className="mt-16 grid items-center gap-10 lg:grid-cols-2">
          <svg viewBox="-6 -4 76 72" className="mx-auto w-full max-w-[420px]" role="img" aria-label="How the mark is built">
            <g stroke="rgb(var(--line))" strokeOpacity=".5" strokeWidth=".18" fill="none"><circle cx="32" cy="33" r="24" /><circle cx="32" cy="33" r="12.5" /><path d="M-4 33H68M32 -2V64M-4 58H68M8 -2V64M56 -2V64" strokeDasharray="1.6 .8" /></g>
            <path d={MARK.left} fill="currentColor" /><path d={MARK.right} fill="currentColor" /><path d={MARK.key} fill="rgb(var(--trace))" />
          </svg>
          <div className="max-w-[52ch]"><h2 className="text-3xl">An arch, held by two fingers</h2><p className="mt-5">Read it as architecture: two limbs and a keystone. The keystone is the last stone placed, and the one that lets the arch stand.</p><p className="mt-4">Read it as a hand: a thumb and a finger closing on a point of light. That pinch is how you hold a building in ArchTech.</p><p className="mt-4">The two limbs are the architect and the engineer. Neither side stands without the piece between them.</p></div>
        </section>
        <section className="mt-20"><h2 className="text-3xl">Colour comes from the drawing office</h2><div className="mt-6 grid gap-px overflow-hidden rounded border sm:grid-cols-2 lg:grid-cols-3" style={{ background: 'rgb(var(--line) / .26)' }}>{INKS.map(([n, hex, , t]) => <div key={n} className="bg-ground"><div className="h-28" style={{ background: hex }} /><div className="p-4"><p className="flex justify-between font-medium"><span>{n}</span><span className="text-muted">{hex}</span></p><p className="mt-1 text-sm text-muted">{t}</p></div></div>)}</div></section>
        <section className="mt-20 grid gap-10 lg:grid-cols-2"><div><h2 className="text-3xl">One typeface, two widths</h2><p className="mt-5 max-w-[52ch] text-muted">Archivo has a width axis, so headings can span like a beam while tables stay compact. Numbers always align in columns.</p></div><div className="grid gap-4"><p className="wide text-4xl font-semibold">Aa 3.20</p><p className="text-lg">Regular width for reading. Slabs, spans and sections, 0123456789.</p></div></section>
        <section className="mt-20"><h2 className="text-3xl">Surfaces, spacing and motion</h2><dl className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">{[['Surface', 'Sheet blue at 82% over a 14 px blur, with a hairline edge. It only floats over the 3D model.'], ['Corners', '2 px. Drawings have square corners.'], ['Spacing', 'Steps of 4 px. Panels use 12, sections use 80.'], ['Motion', 'Quick start, soft landing: cubic-bezier(.2, .8, .2, 1). The camera eases toward its goal and then rests.']].map(([k, v]) => <div key={k} className="border-t pt-3"><dt className="font-medium">{k}</dt><dd className="mt-1 text-sm text-muted">{v}</dd></div>)}</dl></section>
        <section className="mt-20"><h2 className="text-3xl">Files</h2><ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{FILES.map(([n, f]) => <li key={f}><a className="btn w-full justify-between" href={`/brand/${f}`} download>{n}<span className="text-muted">SVG</span></a></li>)}</ul><p className="mt-6 max-w-[60ch] text-sm text-muted">Keep clear space around the logo equal to the width of one limb. Do not recolour the keystone on its own, or use the mark below 16 px.</p><div className="mt-6 flex items-end gap-6"><Mark size={96} /><Mark size={48} /><Mark size={24} /><Mark size={16} /></div></section>
      </div>
    </Shell>
  );
}
