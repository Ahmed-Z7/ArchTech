import { ExternalLink, Play } from 'lucide-react';
import { useState } from 'react';
import { getBuilding } from '@/lib/building';
import { TOUR } from '@/lib/gesture/demo';
import HandScene from './HandScene';

export interface Clip { title: string; year: string; line: string; embed: string; link: string; site: string; model: string }
/** Played from the site that hosts them. Nothing is copied into this project, and nothing loads until Play is pressed. */
export const CLIPS: Clip[] = [
  { title: 'Iron Man 2', year: '2010', line: 'Tony Stark lifts an old scale model off the table as light, throws away the parts he does not need, and finds a new element inside it.', embed: 'https://www.youtube-nocookie.com/embed/gYjyDTXdQEY', link: 'https://www.youtube.com/watch?v=gYjyDTXdQEY', site: 'YouTube', model: 'metropolis-tower' },
  { title: 'Iron Man 3', year: '2013', line: 'He rebuilds a whole crime scene as a hologram and walks around inside it.', embed: 'https://www.youtube-nocookie.com/embed/zBGjH9bXErY', link: 'https://www.youtube.com/watch?v=zBGjH9bXErY', site: 'YouTube', model: 'sahel-villa' },
  { title: 'Minority Report', year: '2002', line: 'Two gloved hands sort through hours of footage in the air.', embed: 'https://www.youtube-nocookie.com/embed/NwVBzx0LMNQ', link: 'https://www.youtube.com/watch?v=NwVBzx0LMNQ', site: 'YouTube', model: 'engineering-faculty' },
  { title: 'The real one', year: 'TED 2010', line: 'John Underkoffler, who designed the Minority Report interface, shows a working version on stage.', embed: 'https://embed.ted.com/talks/john_underkoffler_pointing_to_the_future_of_ui', link: 'https://www.ted.com/talks/john_underkoffler_pointing_to_the_future_of_ui', site: 'TED', model: 'canal-crossing' },
];

export default function FilmClips({ className = '' }: { className?: string }) {
  const [i, setI] = useState(0), [on, setOn] = useState(false), c = CLIPS[i];
  return (
    <div className={`grid gap-3 ${className}`}>
      <div className="relative aspect-video overflow-hidden rounded border bg-sheet">
        {on ? <iframe src={`${c.embed}${c.site === 'YouTube' ? '?autoplay=1&rel=0' : ''}`} title={`${c.title} scene`} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen className="absolute inset-0 h-full w-full border-0" />
          : (<>
            <HandScene key={c.model} building={getBuilding(c.model)} script={TOUR} fill={0.9} offset={[0.36, 0]} label="An ArchTech model moved by a virtual hand" className="!absolute inset-0" />
            <button onClick={() => setOn(true)} className="group absolute inset-0 grid content-end gap-2 p-5 text-left md:p-7">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-trace text-onaccent transition-transform group-hover:scale-105"><Play size={22} fill="currentColor" aria-hidden /></span>
              <span className="wide text-2xl font-semibold">{c.title} <span className="font-normal text-muted">{c.year}</span></span>
              <span className="max-w-[32ch] text-sm md:text-base">{c.line}</span>
              <span className="text-sm text-muted">Plays from {c.site}</span>
            </button></>
          )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {CLIPS.map((q, n) => <button key={q.title} className="btn btn-sm" aria-pressed={n === i} onClick={() => { setI(n); setOn(false); }}>{q.title}</button>)}
        <a href={c.link} target="_blank" rel="noreferrer" className="ml-auto inline-flex min-h-[36px] items-center gap-1.5 text-sm text-muted underline underline-offset-4 hover:text-ink">Open on {c.site}<ExternalLink size={14} aria-hidden /></a>
      </div>
    </div>
  );
}
